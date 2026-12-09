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
public class AttendanceRecordsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AttendanceRecordsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/attendancerecords/session/1
    [HttpGet("session/{sessionId:int}")]
    public async Task<ActionResult<IEnumerable<AttendanceRecordResponseDto>>>
        GetBySession(int sessionId)
    {
        var sessionExists = await _context.AttendanceSessions
            .AnyAsync(s => s.Id == sessionId);

        if (!sessionExists)
            return NotFound(new { message = "Attendance session not found." });

        var records = await _context.AttendanceRecords
            .AsNoTracking()
            .Where(r => r.AttendanceSessionId == sessionId)
            .OrderBy(r => r.Student.RollNumber)
            .Select(r => new AttendanceRecordResponseDto
            {
                Id = r.Id,
                AttendanceSessionId = r.AttendanceSessionId,
                StudentId = r.StudentId,
                RollNumber = r.Student.RollNumber,
                StudentName = r.Student.FullName,
                IsPresent = r.IsPresent
            })
            .ToListAsync();

        return Ok(records);
    }

    // GET: api/AttendanceRecords/my
// Returns attendance for the currently logged-in student.
[Authorize(Roles = "Student")]
[HttpGet("my")]
public async Task<IActionResult> GetMyAttendance()
{
    var studentIdClaim = User.FindFirstValue("StudentId");

    if (!int.TryParse(studentIdClaim, out var studentId))
        return Unauthorized(new
        {
            message = "Student ID is missing from the login token."
        });

    var student = await _context.Students
        .AsNoTracking()
        .FirstOrDefaultAsync(s => s.Id == studentId);

    if (student == null)
        return NotFound(new { message = "Student not found." });

    var today = DateOnly.FromDateTime(DateTime.Today);

    var attendance = await _context.ClassAssignments
        .AsNoTracking()
        .Where(a =>
            a.SectionId == student.SectionId &&
            a.AcademicTerm != null &&
            a.AcademicTerm.IsActive)
        .OrderBy(a => a.AcademicTerm!.StartDate)
        .ThenBy(a => a.Course.Name)
        .Select(a => new
        {
            classAssignmentId = a.Id,
            courseId = a.CourseId,
            courseName = a.Course.Name,
            courseCode = a.Course.Code,
            semester = a.AcademicTerm!.Name,
            academicTermId = a.AcademicTermId,

            totalClasses = a.AttendanceSessions
                .SelectMany(s => s.AttendanceRecords)
                .Count(r => r.StudentId == studentId),

            presentClasses = a.AttendanceSessions
                .SelectMany(s => s.AttendanceRecords)
                .Count(r => r.StudentId == studentId && r.IsPresent),

            absentClasses = a.AttendanceSessions
                .SelectMany(s => s.AttendanceRecords)
                .Count(r => r.StudentId == studentId && !r.IsPresent),

            todayStatus = a.AttendanceSessions
                .Where(s => s.AttendanceDate == today)
                .SelectMany(s => s.AttendanceRecords)
                .Where(r => r.StudentId == studentId)
                .OrderByDescending(r => r.AttendanceSession.CreatedAt)
                .Select(r => (bool?)r.IsPresent)
                .FirstOrDefault()
        })
        .ToListAsync();

    return Ok(new
    {
        studentId,
        attendance
    });
}

    // GET: api/attendancerecords/session/1/students
    // Returns eligible students and their attendance status, if already recorded.
    [HttpGet("session/{sessionId:int}/students")]
    public async Task<IActionResult> GetEligibleStudents(int sessionId)
    {
        var session = await _context.AttendanceSessions
            .AsNoTracking()
            .Where(s => s.Id == sessionId)
            .Select(s => new
            {
                s.Id,
                s.ClassAssignment.SectionId
            })
            .FirstOrDefaultAsync();

        if (session == null)
            return NotFound(new { message = "Attendance session not found." });

        var students = await _context.Students
            .AsNoTracking()
            .Where(s => s.SectionId == session.SectionId)
            .OrderBy(s => s.RollNumber)
            .Select(s => new
            {
                s.Id,
                s.RollNumber,
                s.FullName,
                AttendanceRecordId = s.AttendanceRecords
                    .Where(r => r.AttendanceSessionId == sessionId)
                    .Select(r => (int?)r.Id)
                    .FirstOrDefault(),
                IsPresent = s.AttendanceRecords
                    .Where(r => r.AttendanceSessionId == sessionId)
                    .Select(r => (bool?)r.IsPresent)
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(students);
    }

    // GET: api/attendancerecords/student/1
    [HttpGet("student/{studentId:int}")]
    public async Task<ActionResult<IEnumerable<AttendanceRecordResponseDto>>>
        GetByStudent(int studentId)
    {
        var studentExists = await _context.Students
            .AnyAsync(s => s.Id == studentId);

        if (!studentExists)
            return NotFound(new { message = "Student not found." });

        var records = await _context.AttendanceRecords
            .AsNoTracking()
            .Where(r => r.StudentId == studentId)
            .OrderByDescending(r => r.AttendanceSession.AttendanceDate)
            .Select(r => new AttendanceRecordResponseDto
            {
                Id = r.Id,
                AttendanceSessionId = r.AttendanceSessionId,
                StudentId = r.StudentId,
                RollNumber = r.Student.RollNumber,
                StudentName = r.Student.FullName,
                IsPresent = r.IsPresent
            })
            .ToListAsync();

        return Ok(records);
    }

    // POST: api/attendancerecords/session/1
    // Submit attendance for all students in the assigned section.
    [HttpPost("session/{sessionId:int}")]
    public async Task<IActionResult> SubmitAttendance(
        int sessionId,
        AttendanceRecordRequestDto request)
    {
        var session = await _context.AttendanceSessions
            .Include(s => s.ClassAssignment)
            .FirstOrDefaultAsync(s => s.Id == sessionId);

        if (session == null)
            return NotFound(new { message = "Attendance session not found." });

        if (request.Records == null || request.Records.Count == 0)
            return BadRequest(new { message = "At least one attendance record is required." });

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

        var studentIds = request.Records
            .Select(r => r.StudentId)
            .ToList();

        var eligibleStudents = await _context.Students
            .Where(s => s.SectionId == session.ClassAssignment.SectionId)
            .Select(s => s.Id)
            .ToListAsync();

        var invalidStudentIds = studentIds
            .Except(eligibleStudents)
            .ToList();

        if (invalidStudentIds.Count > 0)
            return BadRequest(new
            {
                message = "Some students do not belong to the section assigned to this session.",
                studentIds = invalidStudentIds
            });

        var existingStudentIds = await _context.AttendanceRecords
            .Where(r =>
                r.AttendanceSessionId == sessionId &&
                studentIds.Contains(r.StudentId))
            .Select(r => r.StudentId)
            .ToListAsync();

        if (existingStudentIds.Count > 0)
            return Conflict(new
            {
                message = "Attendance has already been submitted for some students. Use the update endpoint to correct existing records.",
                studentIds = existingStudentIds
            });

        var records = request.Records.Select(r => new AttendanceRecord
        {
            AttendanceSessionId = sessionId,
            StudentId = r.StudentId,
            IsPresent = r.IsPresent
        }).ToList();

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            _context.AttendanceRecords.AddRange(records);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateException)
        {
            await transaction.RollbackAsync();

            return Conflict(new
            {
                message = "Attendance could not be submitted. A duplicate record may already exist."
            });
        }

        return Ok(new
        {
            message = "Attendance submitted successfully.",
            sessionId,
            totalRecords = records.Count,
            presentCount = records.Count(r => r.IsPresent),
            absentCount = records.Count(r => !r.IsPresent)
        });
    }

    // PUT: api/attendancerecords/1
    // Correct an individual attendance record.
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateAttendance(
        int id,
        [FromBody] bool isPresent)
    {
        var record = await _context.AttendanceRecords
            .FirstOrDefaultAsync(r => r.Id == id);

        if (record == null)
            return NotFound(new { message = "Attendance record not found." });

        record.IsPresent = isPresent;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Attendance updated successfully.",
            record.Id,
            record.AttendanceSessionId,
            record.StudentId,
            record.IsPresent
        });
    }
}
