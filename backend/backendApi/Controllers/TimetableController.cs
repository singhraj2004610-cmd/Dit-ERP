
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/timetable")]
public class TimetableController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public TimetableController(CollegeERPDbContext context)
    {
        _context = context;
    }

    private IQueryable<TimetableResponseDto> TimetableQuery()
    {
        return _context.Timetables
            .AsNoTracking()
            .Select(t => new TimetableResponseDto
            {
                Id = t.Id,
                ClassAssignmentId = t.ClassAssignmentId,

                TeacherId = t.ClassAssignment.TeacherId,
                TeacherName = t.ClassAssignment.Teacher.FullName,

                CourseId = t.ClassAssignment.CourseId,
                CourseCode = t.ClassAssignment.Course.Code,
                CourseName = t.ClassAssignment.Course.Name,

                SectionId = t.ClassAssignment.SectionId,
                SectionCode = t.ClassAssignment.Section.Code,

                DayOfWeek = t.DayOfWeek,
                StartTime = t.StartTime,
                EndTime = t.EndTime,
                Room = t.Room
            });
    }

    // GET: api/timetable
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TimetableResponseDto>>> GetAll()
    {
        var timetable = await TimetableQuery()
            .OrderBy(t => t.DayOfWeek)
            .ThenBy(t => t.StartTime)
            .ToListAsync();

        return Ok(timetable);
    }

    // GET: api/timetable/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<TimetableResponseDto>> GetById(int id)
    {
        var timetable = await TimetableQuery()
            .FirstOrDefaultAsync(t => t.Id == id);

        if (timetable == null)
            return NotFound("Timetable entry not found.");

        return Ok(timetable);
    }

    // GET: api/timetable/teacher/1
    [HttpGet("teacher/{teacherId:int}")]
    public async Task<ActionResult<IEnumerable<TimetableResponseDto>>>
        GetByTeacher(int teacherId)
    {
        var exists = await _context.Teachers
            .AnyAsync(t => t.Id == teacherId);

        if (!exists)
            return NotFound("Teacher not found.");

        var timetable = await TimetableQuery()
            .Where(t => t.TeacherId == teacherId)
            .OrderBy(t => t.DayOfWeek)
            .ThenBy(t => t.StartTime)
            .ToListAsync();

        return Ok(timetable);
    }

    // GET: api/timetable/section/1
    [HttpGet("section/{sectionId:int}")]
    public async Task<ActionResult<IEnumerable<TimetableResponseDto>>>
        GetBySection(int sectionId)
    {
        var exists = await _context.Sections
            .AnyAsync(s => s.Id == sectionId);

        if (!exists)
            return NotFound("Section not found.");

        var timetable = await TimetableQuery()
            .Where(t => t.SectionId == sectionId)
            .OrderBy(t => t.DayOfWeek)
            .ThenBy(t => t.StartTime)
            .ToListAsync();

        return Ok(timetable);
    }

    // GET: api/timetable/day/Monday
    [HttpGet("day/{day}")]
    public async Task<ActionResult<IEnumerable<TimetableResponseDto>>>
        GetByDay(string day)
    {
        var validDays = new[]
        {
            "Monday", "Tuesday", "Wednesday",
            "Thursday", "Friday"
        };

        var normalizedDay = validDays.FirstOrDefault(
            d => d.Equals(day, StringComparison.OrdinalIgnoreCase));

        if (normalizedDay == null)
            return BadRequest("Day must be Monday to Friday.");

        var timetable = await TimetableQuery()
            .Where(t => t.DayOfWeek == normalizedDay)
            .OrderBy(t => t.StartTime)
            .ToListAsync();

        return Ok(timetable);
    }

    // Validate assignment and schedule conflicts
    private async Task<string?> ValidateSchedule(
        int classAssignmentId,
        string day,
        TimeOnly startTime,
        TimeOnly endTime,
        string room,
        int? excludeId = null)
    {
        var assignment = await _context.ClassAssignments
            .Include(a => a.Teacher)
            .Include(a => a.Section)
            .FirstOrDefaultAsync(a => a.Id == classAssignmentId);

        if (assignment == null)
            return "Class assignment not found.";

        if (!assignment.Teacher.IsActive)
            return "Assigned teacher is inactive.";

        if (!assignment.Section.IsActive)
            return "Assigned section is inactive.";

        var conflicts = _context.Timetables
            .Where(t =>
                t.DayOfWeek == day &&
                (!excludeId.HasValue || t.Id != excludeId.Value) &&
                t.StartTime < endTime &&
                startTime < t.EndTime);

        // Teacher conflict
        if (await conflicts.AnyAsync(t =>
            t.ClassAssignment.TeacherId == assignment.TeacherId))
        {
            return "Teacher already has another class during this time.";
        }

        // Section conflict
        if (await conflicts.AnyAsync(t =>
            t.ClassAssignment.SectionId == assignment.SectionId))
        {
            return "Section already has another class during this time.";
        }

        // Room conflict
        if (await conflicts.AnyAsync(t => t.Room == room))
        {
            return "Room is already allocated during this time.";
        }

        return null;
    }

    // POST: api/timetable
    [HttpPost]
    public async Task<ActionResult<TimetableResponseDto>> Create(
        TimetableRequestDto request)
    {
        if (request.EndTime <= request.StartTime)
            return BadRequest("End time must be later than start time.");

        var room = request.Room.Trim();

        if (string.IsNullOrWhiteSpace(room))
            return BadRequest("Room is required.");

        var conflict = await ValidateSchedule(
            request.ClassAssignmentId,
            request.DayOfWeek,
            request.StartTime,
            request.EndTime,
            room);

        if (conflict != null)
            return BadRequest(conflict);

        var timetable = new Timetable
        {
            ClassAssignmentId = request.ClassAssignmentId,
            DayOfWeek = request.DayOfWeek,
            StartTime = request.StartTime,
            EndTime = request.EndTime,
            Room = room
        };

        _context.Timetables.Add(timetable);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("Timetable entry conflicts with an existing database constraint.");
        }

        var response = await TimetableQuery()
            .FirstAsync(t => t.Id == timetable.Id);

        return CreatedAtAction(
            nameof(GetById),
            new { id = timetable.Id },
            response);
    }

    // PUT: api/timetable/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<TimetableResponseDto>> Update(
        int id,
        TimetableRequestDto request)
    {
        var timetable = await _context.Timetables
            .FirstOrDefaultAsync(t => t.Id == id);

        if (timetable == null)
            return NotFound("Timetable entry not found.");

        if (request.EndTime <= request.StartTime)
            return BadRequest("End time must be later than start time.");

        var room = request.Room.Trim();

        if (string.IsNullOrWhiteSpace(room))
            return BadRequest("Room is required.");

        var conflict = await ValidateSchedule(
            request.ClassAssignmentId,
            request.DayOfWeek,
            request.StartTime,
            request.EndTime,
            room,
            id);

        if (conflict != null)
            return BadRequest(conflict);

        timetable.ClassAssignmentId = request.ClassAssignmentId;
        timetable.DayOfWeek = request.DayOfWeek;
        timetable.StartTime = request.StartTime;
        timetable.EndTime = request.EndTime;
        timetable.Room = room;

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            return Conflict("Timetable entry conflicts with an existing database constraint.");
        }

        var response = await TimetableQuery()
            .FirstAsync(t => t.Id == id);

        return Ok(response);
    }

    // DELETE: api/timetable/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var timetable = await _context.Timetables
            .FirstOrDefaultAsync(t => t.Id == id);

        if (timetable == null)
            return NotFound("Timetable entry not found.");

        _context.Timetables.Remove(timetable);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Timetable entry deleted successfully." });
    }
}
