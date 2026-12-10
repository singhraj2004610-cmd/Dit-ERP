using System.Security.Claims;
using backendApi.Data;
using backendApi.DTOs;
using backendApi.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Teacher,Student")]
public class CourseAssessmentSchemesController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public CourseAssessmentSchemesController(CollegeERPDbContext context)
    {
        _context = context;
    }

    private bool IsAdmin => User.IsInRole("Admin");

    private bool TryGetTeacherId(out int teacherId)
    {
        return int.TryParse(
            User.FindFirstValue("TeacherId"),
            out teacherId);
    }

   private async Task<bool> CanAccessCourseAndTermAsync(
    int courseId,
    int academicTermId)
{
    if (IsAdmin)
        return true;

    if (User.IsInRole("Teacher"))
    {
        if (!TryGetTeacherId(out var teacherId))
            return false;

        return await _context.ClassAssignments.AnyAsync(a =>
            a.TeacherId == teacherId &&
            a.CourseId == courseId &&
            a.AcademicTermId == academicTermId);
    }

    if (User.IsInRole("Student"))
    {
        var studentIdClaim = User.FindFirstValue("StudentId");

        if (!int.TryParse(studentIdClaim, out var studentId))
            return false;

        return await _context.StudentCourseEnrollments.AnyAsync(e =>
            e.StudentId == studentId &&
            e.Status != "Withdrawn" &&
            e.Student.Status == "Active" &&
            e.ClassAssignment.CourseId == courseId &&
            e.ClassAssignment.AcademicTermId == academicTermId);
    }

    return false;
}

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CourseAssessmentSchemeResponseDto>>> GetAll()
    {
        var query = GetSchemeQuery();

        if (!IsAdmin)
        {
            if (!TryGetTeacherId(out var teacherId))
                return Unauthorized();

            query = query.Where(s =>
                _context.ClassAssignments.Any(a =>
                    a.TeacherId == teacherId &&
                    a.CourseId == s.CourseId &&
                    a.AcademicTermId == s.AcademicTermId));
        }

        var schemes = await query
            .OrderBy(s => s.Course.Code)
            .ThenBy(s => s.AcademicTerm.Name)
            .ToListAsync();

        return Ok(schemes.Select(MapToResponse));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CourseAssessmentSchemeResponseDto>> GetById(int id)
    {
        var scheme = await GetSchemeQuery()
            .FirstOrDefaultAsync(s => s.Id == id);

        if (scheme == null)
            return NotFound(new { message = "Assessment scheme not found." });

        if (!await CanAccessCourseAndTermAsync(
            scheme.CourseId,
            scheme.AcademicTermId))
            return Forbid();

        return Ok(MapToResponse(scheme));
    }

    [HttpGet("course/{courseId:int}/term/{academicTermId:int}")]
    public async Task<ActionResult<CourseAssessmentSchemeResponseDto>> GetByCourseAndTerm(
        int courseId,
        int academicTermId)
    {
        var scheme = await GetSchemeQuery()
            .FirstOrDefaultAsync(s =>
                s.CourseId == courseId &&
                s.AcademicTermId == academicTermId);

        if (scheme == null)
            return NotFound(new
            {
                message = "No assessment scheme exists for this course and academic term."
            });

        if (!await CanAccessCourseAndTermAsync(courseId, academicTermId))
            return Forbid();

        return Ok(MapToResponse(scheme));
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<CourseAssessmentSchemeResponseDto>> Create(
        CourseAssessmentSchemeRequestDto request)
    {
        var validationError = ValidateScheme(request);

        if (validationError != null)
            return BadRequest(new { message = validationError });

        var courseExists = await _context.Courses
            .AnyAsync(c => c.Id == request.CourseId);

        if (!courseExists)
            return BadRequest(new { message = "Selected course does not exist." });

        var termExists = await _context.AcademicTerms
            .AnyAsync(t => t.Id == request.AcademicTermId);

        if (!termExists)
            return BadRequest(new { message = "Selected academic term does not exist." });

        var alreadyExists = await _context.CourseAssessmentSchemes
            .AnyAsync(s =>
                s.CourseId == request.CourseId &&
                s.AcademicTermId == request.AcademicTermId);

        if (alreadyExists)
            return Conflict(new
            {
                message = "An assessment scheme already exists for this course and academic term."
            });

        var scheme = new CourseAssessmentScheme
        {
            CourseId = request.CourseId,
            AcademicTermId = request.AcademicTermId,
            IsActive = true,
            IsResultsPublished = false,
            Components = request.Components.Select(c => new CourseAssessmentComponent
            {
                Name = c.Name.Trim(),
                ConductedMarks = c.ConductedMarks,
                Weightage = c.Weightage,
                DisplayOrder = c.DisplayOrder
            }).ToList(),
            GradeCutoffs = request.GradeCutoffs.Select(g => new GradeCutoff
            {
                MinimumPercentage = g.MinimumPercentage,
                MaximumPercentage = g.MaximumPercentage,
                Grade = g.Grade.Trim(),
                GradePoint = g.GradePoint
            }).ToList()
        };

        _context.CourseAssessmentSchemes.Add(scheme);
        await _context.SaveChangesAsync();

        var created = await GetSchemeQuery()
            .FirstAsync(s => s.Id == scheme.Id);

        return CreatedAtAction(
            nameof(GetById),
            new { id = scheme.Id },
            MapToResponse(created));
    }

    // PATCH: api/CourseAssessmentSchemes/1/publish
    [HttpPatch("{id:int}/publish")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> PublishResults(int id)
    {
        var scheme = await _context.CourseAssessmentSchemes
            .Include(s => s.Components)
            .Include(s => s.GradeCutoffs)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (scheme == null)
            return NotFound(new { message = "Assessment scheme not found." });

        if (!scheme.IsActive)
            return Conflict(new { message = "An inactive assessment scheme cannot be published." });

        if (scheme.IsResultsPublished)
            return Conflict(new { message = "Results have already been published." });

        if (scheme.Components.Count == 0 || scheme.GradeCutoffs.Count == 0)
            return Conflict(new { message = "The scheme must contain assessment components and grade cutoffs." });

        var assignments = await _context.ClassAssignments
            .Where(a =>
                a.CourseId == scheme.CourseId &&
                a.AcademicTermId == scheme.AcademicTermId)
            .Select(a => new { a.Id })
            .ToListAsync();

        if (assignments.Count == 0)
            return Conflict(new { message = "No class assignments exist for this course and academic term." });

        var assignmentIds = assignments.Select(a => a.Id).ToList();

        foreach (var component in scheme.Components)
        {
            var componentAssessments = await _context.Assessments
                .Where(a =>
                    a.CourseAssessmentComponentId == component.Id &&
                    assignmentIds.Contains(a.ClassAssignmentId))
                .Select(a => new
                {
                    a.Id,
                    a.ClassAssignmentId,
                    a.Name
                })
                .ToListAsync();

            if (componentAssessments.Count == 0)
            {
                return Conflict(new
                {
                    message = $"No assessment has been created for the '{component.Name}' component."
                });
            }

            foreach (var assignmentId in assignmentIds)
            {
                var activeStudentIds = await _context.StudentCourseEnrollments
                    .Where(e =>
                        e.ClassAssignmentId == assignmentId &&
                        e.Status != "Withdrawn" &&
                        e.Student.Status == "Active")
                    .Select(e => e.StudentId)
                    .Distinct()
                    .ToListAsync();

                if (activeStudentIds.Count == 0)
                    continue;

                var assignmentAssessments = componentAssessments
                    .Where(a => a.ClassAssignmentId == assignmentId)
                    .ToList();

                if (assignmentAssessments.Count == 0)
                {
                    return Conflict(new
                    {
                        message = $"The '{component.Name}' component has no assessment for class assignment {assignmentId}, which has active enrolled students."
                    });
                }

                foreach (var assessment in assignmentAssessments)
                {
                    var markedStudentIds = await _context.Marks
                        .Where(m =>
                            m.AssessmentId == assessment.Id &&
                            activeStudentIds.Contains(m.StudentId))
                        .Select(m => m.StudentId)
                        .Distinct()
                        .ToListAsync();

                    var missingStudentIds = activeStudentIds
                        .Except(markedStudentIds)
                        .ToList();

                    if (missingStudentIds.Count > 0)
                    {
                        return Conflict(new
                        {
                            message = $"Marks are missing for assessment '{assessment.Name}' in component '{component.Name}'.",
                            assessmentId = assessment.Id,
                            assessmentName = assessment.Name,
                            missingStudentIds
                        });
                    }
                }
            }
        }

        scheme.IsResultsPublished = true;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Course results published successfully.",
            schemeId = scheme.Id,
            scheme.IsResultsPublished
        });
    }

    private IQueryable<CourseAssessmentScheme> GetSchemeQuery()
    {
        return _context.CourseAssessmentSchemes
            .AsNoTracking()
            .Include(s => s.Course)
            .Include(s => s.AcademicTerm)
                .ThenInclude(t => t.AcademicYear)
            .Include(s => s.Components)
            .Include(s => s.GradeCutoffs);
    }

    private static string? ValidateScheme(CourseAssessmentSchemeRequestDto request)
    {
        if (request.Components == null || request.Components.Count == 0)
            return "At least one assessment component is required.";

        if (request.GradeCutoffs == null || request.GradeCutoffs.Count == 0)
            return "At least one grade cutoff is required.";

        if (request.Components.Any(c =>
            string.IsNullOrWhiteSpace(c.Name) ||
            c.ConductedMarks <= 0 ||
            c.Weightage <= 0 ||
            c.Weightage > 100))
        {
            return "Every component must have a name, positive conducted marks, and weightage between 0 and 100.";
        }

        var totalWeightage = request.Components.Sum(c => c.Weightage);

        if (totalWeightage != 100m)
            return $"Component weightages must total exactly 100%. Current total: {totalWeightage}%.";

        if (request.Components
            .GroupBy(c => c.Name.Trim(), StringComparer.OrdinalIgnoreCase)
            .Any(g => g.Count() > 1))
        {
            return "Assessment component names must be unique within a scheme.";
        }

        if (request.GradeCutoffs.Any(g =>
            string.IsNullOrWhiteSpace(g.Grade) ||
            g.MinimumPercentage < 0 ||
            g.MaximumPercentage > 100 ||
            g.MinimumPercentage > g.MaximumPercentage ||
            g.GradePoint < 0 ||
            g.GradePoint > 10))
        {
            return "Grade cutoffs must have valid percentage ranges and grade points between 0 and 10.";
        }

        var cutoffs = request.GradeCutoffs
            .OrderBy(g => g.MinimumPercentage)
            .ToList();

        if (cutoffs[0].MinimumPercentage != 0m ||
            cutoffs[^1].MaximumPercentage != 100m)
        {
            return "Grade cutoffs must cover the complete range from 0 to 100.";
        }

        for (var i = 1; i < cutoffs.Count; i++)
        {
            if (cutoffs[i].MinimumPercentage != cutoffs[i - 1].MaximumPercentage)
                return "Grade cutoff ranges must be continuous, with no gaps or overlaps.";
        }

        return null;
    }

    private static CourseAssessmentSchemeResponseDto MapToResponse(
        CourseAssessmentScheme scheme)
    {
        return new CourseAssessmentSchemeResponseDto
        {
            Id = scheme.Id,
            CourseId = scheme.CourseId,
            CourseCode = scheme.Course.Code,
            CourseName = scheme.Course.Name,
            AcademicTermId = scheme.AcademicTermId,
            AcademicTermName = scheme.AcademicTerm.Name,
            AcademicYearName = scheme.AcademicTerm.AcademicYear.Name,
            IsActive = scheme.IsActive,
            IsResultsPublished = scheme.IsResultsPublished,
            TotalWeightage = scheme.Components.Sum(c => c.Weightage),
            Components = scheme.Components
                .OrderBy(c => c.DisplayOrder)
                .Select(c => new CourseAssessmentComponentResponseDto
                {
                    Id = c.Id,
                    Name = c.Name,
                    ConductedMarks = c.ConductedMarks,
                    Weightage = c.Weightage,
                    DisplayOrder = c.DisplayOrder
                }).ToList(),
            GradeCutoffs = scheme.GradeCutoffs
                .OrderBy(g => g.MinimumPercentage)
                .Select(g => new GradeCutoffResponseDto
                {
                    Id = g.Id,
                    MinimumPercentage = g.MinimumPercentage,
                    MaximumPercentage = g.MaximumPercentage,
                    Grade = g.Grade,
                    GradePoint = g.GradePoint
                }).ToList()
        };
    }
}
