
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AttendanceSessionsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AttendanceSessionsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/attendancesessions
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AttendanceSessionResponseDto>>> GetAll()
    {
        var sessions = await _context.AttendanceSessions
            .AsNoTracking()
            .OrderByDescending(s => s.AttendanceDate)
            .ThenBy(s => s.Period)
            .Select(s => new AttendanceSessionResponseDto
            {
                Id = s.Id,
                ClassAssignmentId = s.ClassAssignmentId,
                TeacherId = s.ClassAssignment.TeacherId,
                TeacherName = s.ClassAssignment.Teacher.FullName,
                CourseId = s.ClassAssignment.CourseId,
                CourseCode = s.ClassAssignment.Course.Code,
                CourseName = s.ClassAssignment.Course.Name,
                SectionId = s.ClassAssignment.SectionId,
                SectionCode = s.ClassAssignment.Section.Code,
                AttendanceDate = s.AttendanceDate,
                Period = s.Period,
                TotalStudents = s.AttendanceRecords.Count,
                PresentCount = s.AttendanceRecords.Count(r => r.IsPresent),
                AbsentCount = s.AttendanceRecords.Count(r => !r.IsPresent),
                CreatedAt = s.CreatedAt
            })
            .ToListAsync();

        return Ok(sessions);
    }

    // GET: api/attendancesessions/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AttendanceSessionResponseDto>> GetById(int id)
    {
        var session = await _context.AttendanceSessions
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new AttendanceSessionResponseDto
            {
                Id = s.Id,
                ClassAssignmentId = s.ClassAssignmentId,
                TeacherId = s.ClassAssignment.TeacherId,
                TeacherName = s.ClassAssignment.Teacher.FullName,
                CourseId = s.ClassAssignment.CourseId,
                CourseCode = s.ClassAssignment.Course.Code,
                CourseName = s.ClassAssignment.Course.Name,
                SectionId = s.ClassAssignment.SectionId,
                SectionCode = s.ClassAssignment.Section.Code,
                AttendanceDate = s.AttendanceDate,
                Period = s.Period,
                TotalStudents = s.AttendanceRecords.Count,
                PresentCount = s.AttendanceRecords.Count(r => r.IsPresent),
                AbsentCount = s.AttendanceRecords.Count(r => !r.IsPresent),
                CreatedAt = s.CreatedAt
            })
            .FirstOrDefaultAsync();

        if (session == null)
            return NotFound(new { message = "Attendance session not found." });

        return Ok(session);
    }

    // GET: api/attendancesessions/assignment/1
    [HttpGet("assignment/{assignmentId:int}")]
    public async Task<ActionResult<IEnumerable<AttendanceSessionResponseDto>>> GetByAssignment(int assignmentId)
    {
        var assignmentExists = await _context.ClassAssignments
            .AnyAsync(a => a.Id == assignmentId);

        if (!assignmentExists)
            return NotFound(new { message = "Class assignment not found." });

        var sessions = await _context.AttendanceSessions
            .AsNoTracking()
            .Where(s => s.ClassAssignmentId == assignmentId)
            .OrderByDescending(s => s.AttendanceDate)
            .ThenBy(s => s.Period)
            .Select(s => new AttendanceSessionResponseDto
            {
                Id = s.Id,
                ClassAssignmentId = s.ClassAssignmentId,
                TeacherId = s.ClassAssignment.TeacherId,
                TeacherName = s.ClassAssignment.Teacher.FullName,
                CourseId = s.ClassAssignment.CourseId,
                CourseCode = s.ClassAssignment.Course.Code,
                CourseName = s.ClassAssignment.Course.Name,
                SectionId = s.ClassAssignment.SectionId,
                SectionCode = s.ClassAssignment.Section.Code,
                AttendanceDate = s.AttendanceDate,
                Period = s.Period,
                TotalStudents = s.AttendanceRecords.Count,
                PresentCount = s.AttendanceRecords.Count(r => r.IsPresent),
                AbsentCount = s.AttendanceRecords.Count(r => !r.IsPresent),
                CreatedAt = s.CreatedAt
            })
            .ToListAsync();

        return Ok(sessions);
    }

    // POST: api/attendancesessions
    [HttpPost]
    public async Task<ActionResult<AttendanceSessionResponseDto>> Create(
        AttendanceSessionRequestDto request)
    {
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

        if (request.AttendanceDate == default)
            return BadRequest(new { message = "A valid attendance date is required." });

        var period = request.Period.Trim();

        if (string.IsNullOrWhiteSpace(period))
            return BadRequest(new { message = "Period is required." });

        var duplicate = await _context.AttendanceSessions.AnyAsync(s =>
            s.ClassAssignmentId == request.ClassAssignmentId &&
            s.AttendanceDate == request.AttendanceDate &&
            s.Period == period);

        if (duplicate)
            return Conflict(new
            {
                message = "An attendance session already exists for this class, date, and period."
            });

        var session = new AttendanceSession
        {
            ClassAssignmentId = request.ClassAssignmentId,
            AttendanceDate = request.AttendanceDate,
            Period = period
        };

        _context.AttendanceSessions.Add(session);
        await _context.SaveChangesAsync();

        var response = new AttendanceSessionResponseDto
        {
            Id = session.Id,
            ClassAssignmentId = assignment.Id,
            TeacherId = assignment.TeacherId,
            TeacherName = assignment.Teacher.FullName,
            CourseId = assignment.CourseId,
            CourseCode = assignment.Course.Code,
            CourseName = assignment.Course.Name,
            SectionId = assignment.SectionId,
            SectionCode = assignment.Section.Code,
            AttendanceDate = session.AttendanceDate,
            Period = session.Period,
            TotalStudents = 0,
            PresentCount = 0,
            AbsentCount = 0,
            CreatedAt = session.CreatedAt
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = session.Id },
            response);
    }

    // DELETE: api/attendancesessions/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var session = await _context.AttendanceSessions
            .Include(s => s.AttendanceRecords)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (session == null)
            return NotFound(new { message = "Attendance session not found." });

        if (session.AttendanceRecords.Any())
            return Conflict(new
            {
                message = "Cannot delete this session because attendance records exist."
            });

        _context.AttendanceSessions.Remove(session);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Attendance session deleted successfully." });
    }
}
