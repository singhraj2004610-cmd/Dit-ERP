using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs;
using backendApi.Models;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class StudentCourseEnrollmentsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public StudentCourseEnrollmentsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/StudentCourseEnrollments/assignment/1
    [HttpGet("assignment/{classAssignmentId:int}")]
    public async Task<ActionResult<IEnumerable<StudentCourseEnrollmentResponseDto>>>
        GetByAssignment(int classAssignmentId)
    {
        bool assignmentExists = await _context.ClassAssignments
            .AnyAsync(a => a.Id == classAssignmentId);

        if (!assignmentExists)
            return NotFound(new { message = "Class assignment not found." });

        var enrollments = await EnrollmentQuery()
            .Where(e => e.ClassAssignmentId == classAssignmentId)
            .OrderBy(e => e.RollNumber)
            .ToListAsync();

        return Ok(enrollments);
    }

    // GET: api/StudentCourseEnrollments/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<StudentCourseEnrollmentResponseDto>>
        GetEnrollment(int id)
    {
        var enrollment = await EnrollmentQuery()
            .FirstOrDefaultAsync(e => e.Id == id);

        if (enrollment == null)
            return NotFound(new { message = "Enrollment not found." });

        return Ok(enrollment);
    }

    // GET: api/StudentCourseEnrollments/eligible-students/1
    [HttpGet("eligible-students/{classAssignmentId:int}")]
    public async Task<ActionResult<IEnumerable<EligibleEnrollmentStudentResponseDto>>>
        GetEligibleStudents(int classAssignmentId)
    {
        var assignment = await _context.ClassAssignments
            .AsNoTracking()
            .Include(a => a.Section)
            .FirstOrDefaultAsync(a => a.Id == classAssignmentId);

        if (assignment == null)
            return NotFound(new { message = "Class assignment not found." });

        if (!assignment.Section.IsActive)
            return BadRequest(new { message = "The assignment section is inactive." });

        var students = await _context.Students
            .AsNoTracking()
            .Where(s =>
                s.SectionId == assignment.SectionId &&
                s.Status == "Active" &&
                !_context.StudentCourseEnrollments.Any(e =>
                    e.StudentId == s.Id &&
                    e.ClassAssignmentId == classAssignmentId &&
                    e.Status != "Withdrawn"))
            .OrderBy(s => s.RollNumber)
            .Select(s => new EligibleEnrollmentStudentResponseDto
            {
                Id = s.Id,
                RollNumber = s.RollNumber,
                FullName = s.FullName,
                SectionId = s.SectionId,
                SectionCode = s.Section.Code
            })
            .ToListAsync();

        return Ok(students);
    }

    // POST: api/StudentCourseEnrollments
    [HttpPost]
    public async Task<ActionResult<StudentCourseEnrollmentResponseDto>>
        CreateEnrollment([FromBody] StudentCourseEnrollmentRequestDto dto)
    {
        var student = await _context.Students
            .FirstOrDefaultAsync(s => s.Id == dto.StudentId);

        if (student == null)
            return NotFound(new { message = "Student not found." });

        if (student.Status != "Active")
            return BadRequest(new { message = "Only active students can be enrolled." });

        var assignment = await _context.ClassAssignments
            .Include(a => a.Section)
            .FirstOrDefaultAsync(a => a.Id == dto.ClassAssignmentId);

        if (assignment == null)
            return NotFound(new { message = "Class assignment not found." });

        if (!assignment.Section.IsActive)
            return BadRequest(new { message = "Cannot enroll students in an inactive section." });

        if (student.SectionId != assignment.SectionId)
            return BadRequest(new
            {
                message = "The student and class assignment must belong to the same section."
            });

        var existing = await _context.StudentCourseEnrollments
            .FirstOrDefaultAsync(e =>
                e.StudentId == dto.StudentId &&
                e.ClassAssignmentId == dto.ClassAssignmentId);

        if (existing != null)
        {
            if (existing.Status != "Withdrawn")
                return Conflict(new { message = "The student is already enrolled in this class." });

            existing.Status = "Registered";
            existing.RegistrationDate =
                dto.RegistrationDate ?? DateOnly.FromDateTime(DateTime.Today);

            await _context.SaveChangesAsync();

            var reactivated = await EnrollmentQuery()
                .FirstAsync(e => e.Id == existing.Id);

            return Ok(reactivated);
        }

        var enrollment = new StudentCourseEnrollment
        {
            StudentId = dto.StudentId,
            ClassAssignmentId = dto.ClassAssignmentId,
            RegistrationDate =
                dto.RegistrationDate ?? DateOnly.FromDateTime(DateTime.Today),
            Status = "Registered"
        };

        _context.StudentCourseEnrollments.Add(enrollment);
        await _context.SaveChangesAsync();

        var response = await EnrollmentQuery()
            .FirstAsync(e => e.Id == enrollment.Id);

        return CreatedAtAction(
            nameof(GetEnrollment),
            new { id = enrollment.Id },
            response
        );
    }

    // PATCH: api/StudentCourseEnrollments/5/withdraw
    [HttpPatch("{id:int}/withdraw")]
    public async Task<IActionResult> WithdrawEnrollment(int id)
    {
        var enrollment = await _context.StudentCourseEnrollments
            .FirstOrDefaultAsync(e => e.Id == id);

        if (enrollment == null)
            return NotFound(new { message = "Enrollment not found." });

        if (enrollment.Status == "Withdrawn")
            return BadRequest(new { message = "This enrollment is already withdrawn." });

        enrollment.Status = "Withdrawn";

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Student enrollment withdrawn successfully.",
            enrollmentId = enrollment.Id,
            status = enrollment.Status
        });
    }

    private IQueryable<StudentCourseEnrollmentResponseDto> EnrollmentQuery()
    {
        return _context.StudentCourseEnrollments
            .AsNoTracking()
            .Select(e => new StudentCourseEnrollmentResponseDto
            {
                Id = e.Id,

                StudentId = e.StudentId,
                RollNumber = e.Student.RollNumber,
                StudentName = e.Student.FullName,
                StudentStatus = e.Student.Status,

                ClassAssignmentId = e.ClassAssignmentId,
                SectionId = e.ClassAssignment.SectionId,
                SectionCode = e.ClassAssignment.Section.Code,

                CourseCode = e.ClassAssignment.Course.Code,
                CourseName = e.ClassAssignment.Course.Name,

                AcademicTermName = e.ClassAssignment.AcademicTerm != null
                    ? e.ClassAssignment.AcademicTerm.Name
                    : null,

                RegistrationDate = e.RegistrationDate,
                Status = e.Status
            });
    }
}
