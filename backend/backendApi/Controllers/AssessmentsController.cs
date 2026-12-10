using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin,Teacher")]
public class AssessmentsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AssessmentsController(CollegeERPDbContext context)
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

    private async Task<bool> CanAccessAssignmentAsync(int assignmentId)
    {
        if (IsAdmin)
            return true;

        if (!TryGetTeacherId(out var teacherId))
            return false;

        return await _context.ClassAssignments.AnyAsync(a =>
            a.Id == assignmentId &&
            a.TeacherId == teacherId);
    }

    private async Task<bool> CanAccessAssessmentAsync(int assessmentId)
    {
        if (IsAdmin)
            return true;

        if (!TryGetTeacherId(out var teacherId))
            return false;

        return await _context.Assessments.AnyAsync(a =>
            a.Id == assessmentId &&
            a.ClassAssignment.TeacherId == teacherId);
    }

    private IQueryable<AssessmentResponseDto> AssessmentQuery()
    {
        return _context.Assessments
            .AsNoTracking()
            .Select(a => new AssessmentResponseDto
            {
                Id = a.Id,
                ClassAssignmentId = a.ClassAssignmentId,
                CourseCode = a.ClassAssignment.Course.Code,
                CourseName = a.ClassAssignment.Course.Name,
                SectionId = a.ClassAssignment.SectionId,
                SectionCode = a.ClassAssignment.Section.Code,
                TeacherName = a.ClassAssignment.Teacher.FullName,
                Name = a.Name,
                MaximumMarks = a.MaximumMarks,
                CourseAssessmentComponentId = a.CourseAssessmentComponentId,
                CourseAssessmentComponentName =
                    a.CourseAssessmentComponent == null
                        ? null
                        : a.CourseAssessmentComponent.Name,
                TotalStudents = _context.StudentCourseEnrollments.Count(e =>
                    e.ClassAssignmentId == a.ClassAssignmentId &&
                    e.Student.Status == "Active"),
                MarksEntered = a.Marks.Count
            });
    }

    [HttpGet]
    public async Task<ActionResult<IEnumerable<AssessmentResponseDto>>> GetAll()
    {
        var query = AssessmentQuery();

        if (!IsAdmin)
        {
            if (!TryGetTeacherId(out var teacherId))
                return Unauthorized();

            query = query.Where(a =>
                _context.ClassAssignments.Any(c =>
                    c.Id == a.ClassAssignmentId &&
                    c.TeacherId == teacherId));
        }

        return Ok(await query.OrderBy(a => a.Name).ToListAsync());
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AssessmentResponseDto>> GetById(int id)
    {
        var assessment = await AssessmentQuery()
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (!await CanAccessAssessmentAsync(id))
            return Forbid();

        return Ok(assessment);
    }

    [HttpGet("assignment/{assignmentId:int}")]
    public async Task<ActionResult<IEnumerable<AssessmentResponseDto>>>
        GetByAssignment(int assignmentId)
    {
        var exists = await _context.ClassAssignments
            .AnyAsync(a => a.Id == assignmentId);

        if (!exists)
            return NotFound(new { message = "Class assignment not found." });

        if (!await CanAccessAssignmentAsync(assignmentId))
            return Forbid();

        var assessments = await AssessmentQuery()
            .Where(a => a.ClassAssignmentId == assignmentId)
            .OrderBy(a => a.Name)
            .ToListAsync();

        return Ok(assessments);
    }

    [HttpPost]
    public async Task<ActionResult<AssessmentResponseDto>> Create(
        AssessmentRequestDto request)
    {
        if (!await CanAccessAssignmentAsync(request.ClassAssignmentId))
            return Forbid();

        var assignment = await _context.ClassAssignments
            .Include(a => a.Teacher)
            .Include(a => a.Course)
            .Include(a => a.Section)
            .FirstOrDefaultAsync(a => a.Id == request.ClassAssignmentId);

        if (assignment == null)
            return NotFound(new { message = "Class assignment not found." });

        if (!assignment.Teacher.IsActive)
            return BadRequest(new { message = "The assigned teacher is inactive." });

        if (!assignment.Section.IsActive)
            return BadRequest(new { message = "The assigned section is inactive." });

        var name = request.Name.Trim();

        if (string.IsNullOrWhiteSpace(name))
            return BadRequest(new { message = "Assessment name is required." });

        var duplicate = await _context.Assessments.AnyAsync(a =>
            a.ClassAssignmentId == request.ClassAssignmentId &&
            a.Name == name);

        if (duplicate)
            return Conflict(new
            {
                message = "An assessment with this name already exists for this class assignment."
            });

        var componentResult = await ValidateComponentAsync(
            assignment,
            request.CourseAssessmentComponentId,
            request.MaximumMarks);

        if (componentResult.Error != null)
            return BadRequest(new { message = componentResult.Error });

        var assessment = new Assessment
        {
            ClassAssignmentId = request.ClassAssignmentId,
            Name = name,
            MaximumMarks = request.MaximumMarks,
            CourseAssessmentComponentId = request.CourseAssessmentComponentId
        };

        _context.Assessments.Add(assessment);
        await _context.SaveChangesAsync();

        var response = new AssessmentResponseDto
        {
            Id = assessment.Id,
            ClassAssignmentId = assignment.Id,
            CourseCode = assignment.Course.Code,
            CourseName = assignment.Course.Name,
            SectionId = assignment.SectionId,
            SectionCode = assignment.Section.Code,
            TeacherName = assignment.Teacher.FullName,
            Name = assessment.Name,
            MaximumMarks = assessment.MaximumMarks,
            CourseAssessmentComponentId = assessment.CourseAssessmentComponentId,
            CourseAssessmentComponentName = componentResult.ComponentName,
            TotalStudents = await _context.StudentCourseEnrollments.CountAsync(
                e => e.ClassAssignmentId == assignment.Id &&
                     e.Student.Status == "Active"),
            MarksEntered = 0
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = assessment.Id },
            response);
    }

    [HttpPut("{id:int}")]
    public async Task<ActionResult<AssessmentResponseDto>> Update(
        int id,
        AssessmentRequestDto request)
    {
        var assessment = await _context.Assessments
            .Include(a => a.Marks)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (!await CanAccessAssessmentAsync(id))
            return Forbid();

        if (assessment.ClassAssignmentId != request.ClassAssignmentId)
            return BadRequest(new
            {
                message = "An assessment cannot be moved to a different class assignment."
            });

        if (assessment.CourseAssessmentComponentId.HasValue)
        {
            var published = await _context.Assessments
                .Where(a => a.Id == id)
                .AnyAsync(a =>
                    a.CourseAssessmentComponent!
                        .CourseAssessmentScheme.IsResultsPublished);

            if (published)
                return Conflict(new
                {
                    message = "Results have been published. This assessment cannot be changed."
                });
        }

        var name = request.Name.Trim();

        if (string.IsNullOrWhiteSpace(name))
            return BadRequest(new { message = "Assessment name is required." });

        var duplicate = await _context.Assessments.AnyAsync(a =>
            a.Id != id &&
            a.ClassAssignmentId == request.ClassAssignmentId &&
            a.Name == name);

        if (duplicate)
            return Conflict(new
            {
                message = "Another assessment with this name already exists for this class assignment."
            });

        var highestObtainedMarks = assessment.Marks
            .Select(m => m.ObtainedMarks)
            .DefaultIfEmpty(0)
            .Max();

        if (request.MaximumMarks < highestObtainedMarks)
            return BadRequest(new
            {
                message = $"Maximum marks cannot be lower than the highest marks already awarded ({highestObtainedMarks})."
            });

        if (assessment.Marks.Any() &&
            assessment.CourseAssessmentComponentId != request.CourseAssessmentComponentId)
        {
            return BadRequest(new
            {
                message = "The scheme component cannot be changed after marks have been entered."
            });
        }

        var assignment = await _context.ClassAssignments
            .Include(a => a.Course)
            .Include(a => a.Section)
            .Include(a => a.Teacher)
            .FirstOrDefaultAsync(a => a.Id == assessment.ClassAssignmentId);

        if (assignment == null)
            return NotFound(new { message = "Class assignment not found." });

        var componentResult = await ValidateComponentAsync(
            assignment,
            request.CourseAssessmentComponentId,
            request.MaximumMarks,
            assessment.Id);

        if (componentResult.Error != null)
            return BadRequest(new { message = componentResult.Error });

        assessment.Name = name;
        assessment.MaximumMarks = request.MaximumMarks;
        assessment.CourseAssessmentComponentId = request.CourseAssessmentComponentId;

        await _context.SaveChangesAsync();

        var response = new AssessmentResponseDto
        {
            Id = assessment.Id,
            ClassAssignmentId = assignment.Id,
            CourseCode = assignment.Course.Code,
            CourseName = assignment.Course.Name,
            SectionId = assignment.SectionId,
            SectionCode = assignment.Section.Code,
            TeacherName = assignment.Teacher.FullName,
            Name = assessment.Name,
            MaximumMarks = assessment.MaximumMarks,
            CourseAssessmentComponentId = assessment.CourseAssessmentComponentId,
            CourseAssessmentComponentName = componentResult.ComponentName,
            TotalStudents = await _context.StudentCourseEnrollments.CountAsync(
                e => e.ClassAssignmentId == assignment.Id &&
                     e.Student.Status == "Active"),
            MarksEntered = assessment.Marks.Count
        };

        return Ok(response);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var assessment = await _context.Assessments
            .Include(a => a.Marks)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (!await CanAccessAssessmentAsync(id))
            return Forbid();

        if (assessment.CourseAssessmentComponentId.HasValue)
        {
            var published = await _context.Assessments
                .Where(a => a.Id == id)
                .AnyAsync(a =>
                    a.CourseAssessmentComponent!
                        .CourseAssessmentScheme.IsResultsPublished);

            if (published)
                return Conflict(new
                {
                    message = "Published results prevent this assessment from being deleted."
                });
        }

        if (assessment.Marks.Any())
            return Conflict(new
            {
                message = "Cannot delete this assessment because student marks already exist."
            });

        _context.Assessments.Remove(assessment);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Assessment deleted successfully." });
    }

    private async Task<(string? Error, string? ComponentName)> ValidateComponentAsync(
        ClassAssignment assignment,
        int? componentId,
        decimal requestedMaximumMarks,
        int? excludedAssessmentId = null)
    {
        if (assignment.AcademicTermId == null)
        {
            if (componentId.HasValue)
                return ("This class assignment has no academic term, so it cannot use a course assessment scheme.", null);

            return (null, null);
        }

        var scheme = await _context.CourseAssessmentSchemes
            .Include(s => s.Components)
            .FirstOrDefaultAsync(s =>
                s.CourseId == assignment.CourseId &&
                s.AcademicTermId == assignment.AcademicTermId.Value &&
                s.IsActive);

        if (scheme == null)
        {
            if (componentId.HasValue)
                return ("No active assessment scheme exists for this course and academic term.", null);

            return (null, null);
        }

        if (!componentId.HasValue)
            return ("Select an assessment component from the configured course scheme.", null);

        if (scheme.IsResultsPublished)
            return ("Assessments cannot be changed because results have already been published.", null);

        var component = scheme.Components
            .FirstOrDefault(c => c.Id == componentId.Value);

        if (component == null)
            return ("The selected component does not belong to this course assessment scheme.", null);

        var existingMaximum = await _context.Assessments
            .Where(a =>
                a.ClassAssignmentId == assignment.Id &&
                a.CourseAssessmentComponentId == component.Id &&
                a.Id != excludedAssessmentId)
            .SumAsync(a => (decimal?)a.MaximumMarks) ?? 0m;

        if (existingMaximum + requestedMaximumMarks > component.ConductedMarks)
        {
            return (
                $"The combined maximum marks for '{component.Name}' cannot exceed {component.ConductedMarks}. Remaining marks: {component.ConductedMarks - existingMaximum}.",
                null);
        }

        return (null, component.Name);
    }
}
