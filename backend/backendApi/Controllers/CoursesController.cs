using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CoursesController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public CoursesController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/courses
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CourseResponseDto>>>
        GetCourses()
    {
        var courses = await GetCourseResponseQuery()
            .ToListAsync();

        return Ok(courses);
    }

    // GET: api/courses/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CourseResponseDto>>
        GetCourse(int id)
    {
        var course = await GetCourseResponseQuery()
            .FirstOrDefaultAsync(c => c.Id == id);

        if (course == null)
        {
            return NotFound(new
            {
                message = "Course not found."
            });
        }

        return Ok(course);
    }

    // POST: api/courses
    [HttpPost]
    public async Task<ActionResult<CourseResponseDto>>
        CreateCourse([FromBody] CourseRequestDto dto)
    {
        dto.Code = dto.Code.Trim().ToUpperInvariant();
        dto.Name = dto.Name.Trim();

        if (string.IsNullOrWhiteSpace(dto.Code) ||
            string.IsNullOrWhiteSpace(dto.Name))
        {
            return BadRequest(new
            {
                message = "Course code and name are required."
            });
        }

        bool codeExists = await _context.Courses
            .AnyAsync(c => c.Code == dto.Code);

        if (codeExists)
        {
            return Conflict(new
            {
                message = "Course code already exists."
            });
        }

        bool departmentExists = await _context.Departments
            .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            return BadRequest(new
            {
                message = "Invalid Department ID."
            });
        }

        var course = new Course
        {
            Code = dto.Code,
            Name = dto.Name,
            Semester = dto.Semester,
            Credits = dto.Credits,
            DepartmentId = dto.DepartmentId
        };

        _context.Courses.Add(course);

        await _context.SaveChangesAsync();

        var response = await GetCourseResponseQuery()
            .FirstAsync(c => c.Id == course.Id);

        return CreatedAtAction(
            nameof(GetCourse),
            new { id = course.Id },
            response
        );
    }

    // PUT: api/courses/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<CourseResponseDto>>
        UpdateCourse(int id, [FromBody] CourseRequestDto dto)
    {
        var course = await _context.Courses
            .FirstOrDefaultAsync(c => c.Id == id);

        if (course == null)
        {
            return NotFound(new
            {
                message = "Course not found."
            });
        }

        dto.Code = dto.Code.Trim().ToUpperInvariant();
        dto.Name = dto.Name.Trim();

        if (string.IsNullOrWhiteSpace(dto.Code) ||
            string.IsNullOrWhiteSpace(dto.Name))
        {
            return BadRequest(new
            {
                message = "Course code and name are required."
            });
        }

        bool duplicateCode = await _context.Courses
            .AnyAsync(c =>
                c.Code == dto.Code &&
                c.Id != id);

        if (duplicateCode)
        {
            return Conflict(new
            {
                message = "Course code already exists."
            });
        }

        bool departmentExists = await _context.Departments
            .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            return BadRequest(new
            {
                message = "Invalid Department ID."
            });
        }

        course.Code = dto.Code;
        course.Name = dto.Name;
        course.Semester = dto.Semester;
        course.Credits = dto.Credits;
        course.DepartmentId = dto.DepartmentId;

        await _context.SaveChangesAsync();

        var response = await GetCourseResponseQuery()
            .FirstAsync(c => c.Id == id);

        return Ok(response);
    }

    // DELETE: api/courses/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteCourse(int id)
    {
        var course = await _context.Courses
            .FirstOrDefaultAsync(c => c.Id == id);

        if (course == null)
        {
            return NotFound(new
            {
                message = "Course not found."
            });
        }

        bool hasAssignments = await _context.ClassAssignments
            .AnyAsync(a => a.CourseId == id);

        if (hasAssignments)
        {
            return Conflict(new
            {
                message = "Cannot delete course because class assignments exist. Remove the assignments first."
            });
        }

        _context.Courses.Remove(course);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Course deleted successfully."
        });
    }

    // Reusable course response query
    private IQueryable<CourseResponseDto> GetCourseResponseQuery()
    {
        return _context.Courses
            .AsNoTracking()
            .Select(c => new CourseResponseDto
            {
                Id = c.Id,
                Code = c.Code,
                Name = c.Name,
                Semester = c.Semester,
                Credits = c.Credits,
                DepartmentId = c.DepartmentId,
                DepartmentName = c.Department.DepartmentName
            });
    }
}