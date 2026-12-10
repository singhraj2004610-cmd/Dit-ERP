
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Student")]
public class StudentCoursesController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public StudentCoursesController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/StudentCourses/my-courses
    [HttpGet("my-courses")]
    public async Task<ActionResult<IEnumerable<StudentCourseResponseDto>>> GetMyCourses()
    {
        var studentIdClaim = User.FindFirstValue("StudentId");

        if (!int.TryParse(studentIdClaim, out var studentId))
        {
            return Unauthorized(new
            {
                message = "Student identity not found in token."
            });
        }

        var student = await _context.Students
            .AsNoTracking()
            .Include(s => s.AdmissionBatch)
                .ThenInclude(b => b!.Curriculum)
            .FirstOrDefaultAsync(s =>
                s.Id == studentId &&
                s.Status == "Active");

        if (student == null)
            return NotFound(new { message = "Active student not found." });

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
                .ThenInclude(a => a.Teacher)
            .Include(e => e.ClassAssignment)
                .ThenInclude(a => a.AcademicTerm)
                    .ThenInclude(t => t!.AcademicYear)
            .OrderBy(e => e.ClassAssignment.AcademicTerm!.StartDate)
            .ThenBy(e => e.ClassAssignment.Course.Code)
            .ToListAsync();

        var results = new List<StudentCourseResponseDto>();

        foreach (var enrollment in enrollments)
        {
            var assignment = enrollment.ClassAssignment;
            var term = assignment.AcademicTerm;

            if (term == null)
                continue;

            var curriculumId = student.AdmissionBatch?.CurriculumId;

            var curriculumCourses = curriculumId.HasValue
                ? await _context.CurriculumCourses
                    .AsNoTracking()
                    .Where(cc =>
                        cc.CurriculumId == curriculumId.Value &&
                        cc.CourseId == assignment.CourseId &&
                        (cc.SpecializationId == null ||
                         cc.SpecializationId == student.SpecializationId))
                    .OrderByDescending(cc =>
                        cc.SpecializationId != null)
                    .ToListAsync()
                : new List<backendApi.Models.CurriculumCourse>();

            var curriculumCourse = curriculumCourses.FirstOrDefault();

            var scheme = await _context.CourseAssessmentSchemes
                .AsNoTracking()
                .Where(s =>
                    s.CourseId == assignment.CourseId &&
                    s.AcademicTermId == term.Id &&
                    s.IsActive)
                .Select(s => new
                {
                    s.Id,
                    s.IsResultsPublished
                })
                .FirstOrDefaultAsync();

            results.Add(new StudentCourseResponseDto
            {
                EnrollmentId = enrollment.Id,
                ClassAssignmentId = assignment.Id,
                CourseId = assignment.CourseId,
                AcademicTermId = term.Id,

                AcademicYearName = term.AcademicYear.Name,
                AcademicSession = term.TermType,

                Semester = curriculumCourse?.SemesterNumber
                    ?? assignment.Course.Semester,

                CourseCode = assignment.Course.Code,
                CourseName = assignment.Course.Name,

                BucketName = curriculumCourse?.BucketName,

                CourseCredits = assignment.Course.Credits,

                CourseCoordinator = assignment.Teacher.FullName,

                RegistrationDate = enrollment.RegistrationDate,

                HasAssessmentScheme = scheme != null,
                IsResultsPublished = scheme?.IsResultsPublished ?? false,

                CourseStatus = scheme?.IsResultsPublished == true
                    ? "Completed"
                    : "In Progress",

                EnrollmentStatus = enrollment.Status
            });
        }

        return Ok(results);
    }
}
