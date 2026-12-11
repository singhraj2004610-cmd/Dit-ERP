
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
[Authorize]
public class MarksController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public MarksController(CollegeERPDbContext context)
    {
        _context = context;
    }

    private bool IsAdmin =>
        User.IsInRole("Admin");

    private bool TryGetTeacherId(out int teacherId)
    {
        return int.TryParse(
            User.FindFirstValue("TeacherId"),
            out teacherId);
    }

    private async Task<bool> CanAccessAssessmentAsync(int assessmentId)
    {
        if (IsAdmin)
            return true;

        if (!User.IsInRole("Teacher") ||
            !TryGetTeacherId(out var teacherId))
            return false;

        return await _context.Assessments
            .AnyAsync(a =>
                a.Id == assessmentId &&
                a.ClassAssignment.TeacherId == teacherId);
    }

    private async Task<bool> IsResultsPublishedAsync(int assessmentId)
    {
        var assessment = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.Id == assessmentId)
            .Select(a => new
            {
                a.CourseAssessmentComponentId,
                SchemePublished = a.CourseAssessmentComponent != null &&
                    a.CourseAssessmentComponent.CourseAssessmentScheme.IsResultsPublished
            })
            .FirstOrDefaultAsync();

        return assessment?.SchemePublished ?? false;
    }

    // GET: api/marks/assessment/1
    [HttpGet("assessment/{assessmentId:int}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<ActionResult<IEnumerable<MarkResponseDto>>>
        GetByAssessment(int assessmentId)
    {
        var exists = await _context.Assessments
            .AnyAsync(a => a.Id == assessmentId);

        if (!exists)
            return NotFound(new { message = "Assessment not found." });

        if (!await CanAccessAssessmentAsync(assessmentId))
            return Forbid();

        var marks = await _context.Marks
            .AsNoTracking()
            .Where(m => m.AssessmentId == assessmentId)
            .OrderBy(m => m.Student.RollNumber)
            .Select(m => new MarkResponseDto
            {
                Id = m.Id,
                AssessmentId = m.AssessmentId,
                AssessmentName = m.Assessment.Name,
                MaximumMarks = m.Assessment.MaximumMarks,
                StudentId = m.StudentId,
                RollNumber = m.Student.RollNumber,
                StudentName = m.Student.FullName,
                ObtainedMarks = m.ObtainedMarks
            })
            .ToListAsync();

        return Ok(marks);
    }

    // GET: api/marks/assessment/1/students
    [HttpGet("assessment/{assessmentId:int}/students")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> GetEligibleStudents(int assessmentId)
    {
        var assessment = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.Id == assessmentId)
            .Select(a => new
            {
                a.Id,
                a.MaximumMarks,
                SectionId = a.ClassAssignment.SectionId
            })
            .FirstOrDefaultAsync();

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (!await CanAccessAssessmentAsync(assessmentId))
            return Forbid();

        var students = await _context.StudentCourseEnrollments
            .AsNoTracking()
            .Where(e =>
                e.ClassAssignmentId ==
                    _context.Assessments
                        .Where(a => a.Id == assessmentId)
                        .Select(a => a.ClassAssignmentId)
                        .FirstOrDefault() &&
                e.Student.Status == "Active")
            .OrderBy(e => e.Student.RollNumber)
            .Select(e => new
            {
                e.Student.Id,
                e.Student.RollNumber,
                e.Student.FullName,
                MarkId = e.Student.Marks
                    .Where(m => m.AssessmentId == assessmentId)
                    .Select(m => (int?)m.Id)
                    .FirstOrDefault(),
                ObtainedMarks = e.Student.Marks
                    .Where(m => m.AssessmentId == assessmentId)
                    .Select(m => (decimal?)m.ObtainedMarks)
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(new
        {
            assessmentId = assessment.Id,
            maximumMarks = assessment.MaximumMarks,
            students
        });
    }

    // GET: api/marks/student/1 (Admin only)
    [HttpGet("student/{studentId:int}")]
    [Authorize(Roles = "Admin")]
    public async Task<ActionResult<IEnumerable<MarkResponseDto>>>
        GetByStudent(int studentId)
    {
        var studentExists = await _context.Students
            .AnyAsync(s => s.Id == studentId);

        if (!studentExists)
            return NotFound(new { message = "Student not found." });

        var marks = await _context.Marks
            .AsNoTracking()
            .Where(m => m.StudentId == studentId)
            .OrderBy(m => m.Assessment.Name)
            .Select(m => new MarkResponseDto
            {
                Id = m.Id,
                AssessmentId = m.AssessmentId,
                AssessmentName = m.Assessment.Name,
                MaximumMarks = m.Assessment.MaximumMarks,
                StudentId = m.StudentId,
                RollNumber = m.Student.RollNumber,
                StudentName = m.Student.FullName,
                ObtainedMarks = m.ObtainedMarks
            })
            .ToListAsync();

        return Ok(marks);
    }

    // POST: api/marks/assessment/1
    [HttpPost("assessment/{assessmentId:int}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> SubmitMarks(
        int assessmentId,
        MarkRequestDto request)
    {
        var assessment = await _context.Assessments
            .Include(a => a.CourseAssessmentComponent)
                .ThenInclude(c => c!.CourseAssessmentScheme)
            .FirstOrDefaultAsync(a => a.Id == assessmentId);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (!await CanAccessAssessmentAsync(assessmentId))
            return Forbid();

        if (assessment.CourseAssessmentComponent?
                .CourseAssessmentScheme.IsResultsPublished == true)
        {
            return Conflict(new
            {
                message = "Results have been published. Marks can no longer be changed."
            });
        }

        if (request.Records == null || request.Records.Count == 0)
            return BadRequest(new { message = "At least one student mark is required." });

        var duplicateIds = request.Records
            .GroupBy(r => r.StudentId)
            .Where(g => g.Count() > 1)
            .Select(g => g.Key)
            .ToList();

        if (duplicateIds.Count > 0)
            return BadRequest(new
            {
                message = "Duplicate student IDs found in the request.",
                studentIds = duplicateIds
            });

        var invalidMarks = request.Records
            .Where(r =>
                r.ObtainedMarks < 0 ||
                r.ObtainedMarks > assessment.MaximumMarks)
            .Select(r => new
            {
                r.StudentId,
                r.ObtainedMarks
            })
            .ToList();

        if (invalidMarks.Count > 0)
            return BadRequest(new
            {
                message = $"Obtained marks must be between 0 and {assessment.MaximumMarks}.",
                invalidMarks
            });

        var studentIds = request.Records
            .Select(r => r.StudentId)
            .ToList();

        var enrolledStudentIds = await _context.StudentCourseEnrollments
            .Where(e =>
                e.ClassAssignmentId == assessment.ClassAssignmentId &&
                studentIds.Contains(e.StudentId) &&
                e.Student.Status == "Active")
            .Select(e => e.StudentId)
            .ToListAsync();

        var invalidStudentIds = studentIds
            .Except(enrolledStudentIds)
            .ToList();

        if (invalidStudentIds.Count > 0)
            return BadRequest(new
            {
                message = "Some students are not actively enrolled in this class assignment.",
                studentIds = invalidStudentIds
            });

        var existingStudentIds = await _context.Marks
            .Where(m =>
                m.AssessmentId == assessmentId &&
                studentIds.Contains(m.StudentId))
            .Select(m => m.StudentId)
            .ToListAsync();

        if (existingStudentIds.Count > 0)
            return Conflict(new
            {
                message = "Marks already exist for some students. Use the update endpoint.",
                studentIds = existingStudentIds
            });

        var marks = request.Records.Select(r => new Mark
        {
            AssessmentId = assessmentId,
            StudentId = r.StudentId,
            ObtainedMarks = r.ObtainedMarks
        }).ToList();

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            _context.Marks.AddRange(marks);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateException)
        {
            await transaction.RollbackAsync();

            return Conflict(new
            {
                message = "Marks could not be submitted. A duplicate mark record may already exist."
            });
        }

        return Ok(new
        {
            message = "Marks submitted successfully.",
            assessmentId,
            totalRecords = marks.Count
        });
    }

    // PUT: api/marks/1
    [HttpPut("{id:int}")]
    [Authorize(Roles = "Admin,Teacher")]
    public async Task<IActionResult> UpdateMark(
        int id,
        MarkUpdateRequestDto request)
    {
        var mark = await _context.Marks
            .Include(m => m.Assessment)
                .ThenInclude(a => a.CourseAssessmentComponent)
                    .ThenInclude(c => c!.CourseAssessmentScheme)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (mark == null)
            return NotFound(new { message = "Mark record not found." });

        if (!await CanAccessAssessmentAsync(mark.AssessmentId))
            return Forbid();

        if (mark.Assessment.CourseAssessmentComponent?
                .CourseAssessmentScheme.IsResultsPublished == true)
        {
            return Conflict(new
            {
                message = "Results have been published. Marks can no longer be changed."
            });
        }

        if (request.ObtainedMarks < 0 ||
            request.ObtainedMarks > mark.Assessment.MaximumMarks)
        {
            return BadRequest(new
            {
                message = $"Obtained marks must be between 0 and {mark.Assessment.MaximumMarks}."
            });
        }

        mark.ObtainedMarks = request.ObtainedMarks;
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Marks updated successfully.",
            mark.Id,
            mark.AssessmentId,
            mark.StudentId,
            mark.ObtainedMarks,
            mark.Assessment.MaximumMarks
        });
    }

    // GET: api/marks/my
    [HttpGet("my")]
    [Authorize(Roles = "Student")]
    public async Task<IActionResult> GetMyMarks()
    {
        var studentIdClaim = User.FindFirstValue("StudentId");

        if (!int.TryParse(studentIdClaim, out var studentId))
            return Unauthorized(new { message = "Student identity not found in token." });

        var student = await _context.Students
.AsNoTracking()
.Include(s => s.AdmissionBatch)
    .ThenInclude(b => b!.Curriculum)
.FirstOrDefaultAsync(s =>
    s.Id == studentId &&
    s.Status == "Active");

        if (student == null)
            return NotFound(new { message = "Active student not found." });

        var curriculumId = student.AdmissionBatch?.CurriculumId;

        var enrollments = await _context.StudentCourseEnrollments
            .AsNoTracking()
            .Where(e =>
                e.StudentId == studentId &&
                e.Status != "Withdrawn" &&
                e.Student.Status == "Active" &&
                e.ClassAssignment.AcademicTermId != null)
            .Include(e => e.ClassAssignment)
                .ThenInclude(a => a.Course)
            .Include(e => e.ClassAssignment)
                .ThenInclude(a => a.AcademicTerm)
                    .ThenInclude(t => t!.AcademicYear)
            .OrderBy(e => e.ClassAssignment.Course.Code)
            .ToListAsync();

        var results = new List<StudentCourseResultResponseDto>();

        foreach (var enrollment in enrollments)
        {
            var assignment = enrollment.ClassAssignment;
            var termId = assignment.AcademicTermId;

            if (termId == null || assignment.AcademicTerm == null)
                continue;

                var curriculumCourse = curriculumId.HasValue
    ? await _context.CurriculumCourses
        .AsNoTracking()
        .Where(cc =>
            cc.CurriculumId == curriculumId.Value &&
            cc.CourseId == assignment.CourseId &&
            (cc.SpecializationId == null ||
             cc.SpecializationId == student.SpecializationId))
        .OrderByDescending(cc => cc.SpecializationId != null)
        .FirstOrDefaultAsync()
    : null;

if (curriculumCourse == null)
    continue;

            var scheme = await _context.CourseAssessmentSchemes
                .AsNoTracking()
                .Where(s =>
                    s.CourseId == assignment.CourseId &&
                    s.AcademicTermId == termId.Value &&
                    s.IsActive &&
                    s.IsResultsPublished)
                .Include(s => s.Components)
                    .ThenInclude(c => c.Assessments)
                        .ThenInclude(a => a.Marks)
                .Include(s => s.GradeCutoffs)
                .FirstOrDefaultAsync();

            // Never expose marks belonging to an unpublished scheme.
            if (scheme == null)
                continue;

            var componentResults = new List<StudentComponentMarksDto>();
            decimal totalWeightedMarks = 0;

            foreach (var component in scheme.Components
                .OrderBy(c => c.DisplayOrder))
            {
                // Only assessments belonging to this student's class assignment
                // contribute to this enrollment's result.
                var assessments = component.Assessments
                    .Where(a => a.ClassAssignmentId == assignment.Id)
                    .ToList();

                var assessmentMaximum = assessments.Sum(a => a.MaximumMarks);

                var assessmentObtained = assessments
                    .SelectMany(a => a.Marks)
                    .Where(m => m.StudentId == studentId)
                    .Sum(m => m.ObtainedMarks);

                var weightedMarks = component.ConductedMarks > 0
                    ? assessmentObtained / component.ConductedMarks
                        * component.Weightage
                    : 0;

                weightedMarks = Math.Round(
                    weightedMarks, 2, MidpointRounding.AwayFromZero);

                totalWeightedMarks += weightedMarks;

                componentResults.Add(new StudentComponentMarksDto
                {
                    ComponentId = component.Id,
                    ComponentName = component.Name,
                    ConductedMarks = component.ConductedMarks,
                    Weightage = component.Weightage,
                    AssessmentMaximumMarks = assessmentMaximum,
                    AssessmentObtainedMarks = assessmentObtained,
                    WeightageMarks = weightedMarks
                });
            }

            totalWeightedMarks = Math.Round(
                totalWeightedMarks, 2, MidpointRounding.AwayFromZero);

            var cutoff = scheme.GradeCutoffs.FirstOrDefault(g =>
                totalWeightedMarks >= g.MinimumPercentage &&
                (totalWeightedMarks < g.MaximumPercentage ||
                 (totalWeightedMarks == 100 && g.MaximumPercentage == 100)));

            results.Add(new StudentCourseResultResponseDto
            {
                EnrollmentId = enrollment.Id,
                ClassAssignmentId = assignment.Id,
                CourseCode = assignment.Course.Code,
                CourseName = assignment.Course.Name,
                CourseCredits = assignment.Course.Credits,
                AcademicYearName = assignment.AcademicTerm.AcademicYear.Name,
                AcademicTermName = assignment.AcademicTerm.Name,
                SemesterNumber = curriculumCourse.SemesterNumber,
                ObtainedMarks = totalWeightedMarks,
                MaximumMarks = 100,
                Grade = cutoff?.Grade,
                GradePoint = cutoff?.GradePoint,
                ResultStatus = cutoff == null
                    ? "Completed"
                    : cutoff.Grade.Equals("F", StringComparison.OrdinalIgnoreCase)
                        ? "Failed"
                        : "Completed",
                Components = componentResults
            });
        }

        return Ok(results);
    }
}

