
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ClassAssignmentsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public ClassAssignmentsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/classassignments
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ClassAssignmentResponseDto>>>
        GetClassAssignments()
    {
        var assignments = await GetAssignmentResponseQuery()
            .ToListAsync();

        return Ok(assignments);
    }

    // GET: api/classassignments/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ClassAssignmentResponseDto>>
        GetClassAssignment(int id)
    {
        var assignment = await GetAssignmentResponseQuery()
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assignment == null)
        {
            return NotFound(new
            {
                message = "Class assignment not found."
            });
        }

        return Ok(assignment);
    }

    // GET: api/classassignments/teacher/1
    [HttpGet("teacher/{teacherId:int}")]
    public async Task<ActionResult<IEnumerable<ClassAssignmentResponseDto>>>
        GetAssignmentsByTeacher(int teacherId)
    {
        bool teacherExists = await _context.Teachers
            .AnyAsync(t => t.Id == teacherId);

        if (!teacherExists)
        {
            return NotFound(new
            {
                message = "Teacher not found."
            });
        }

        var assignments = await GetAssignmentResponseQuery()
            .Where(a => a.TeacherId == teacherId)
            .ToListAsync();

        return Ok(assignments);
    }

    // GET: api/classassignments/section/1
    [HttpGet("section/{sectionId:int}")]
    public async Task<ActionResult<IEnumerable<ClassAssignmentResponseDto>>>
        GetAssignmentsBySection(int sectionId)
    {
        bool sectionExists = await _context.Sections
            .AnyAsync(s => s.Id == sectionId);

        if (!sectionExists)
        {
            return NotFound(new
            {
                message = "Section not found."
            });
        }

        var assignments = await GetAssignmentResponseQuery()
            .Where(a => a.SectionId == sectionId)
            .ToListAsync();

        return Ok(assignments);
    }

    // GET: api/classassignments/my
    [Authorize(Roles = "Teacher")]
    [HttpGet("my")]
    public async Task<ActionResult<IEnumerable<ClassAssignmentResponseDto>>>
        GetMyAssignments()
    {
        var teacherIdClaim = User.FindFirstValue("TeacherId");

        if (!int.TryParse(teacherIdClaim, out var teacherId))
        {
            return Unauthorized(new
            {
                message = "Teacher identity not found in authentication token."
            });
        }

        var assignments = await GetAssignmentResponseQuery()
            .Where(a =>
                a.TeacherId == teacherId &&
                _context.Sections.Any(s =>
                    s.Id == a.SectionId && s.IsActive))
            .ToListAsync();

        return Ok(assignments);
    }

    // POST: api/classassignments
    [HttpPost]
    public async Task<ActionResult<ClassAssignmentResponseDto>>
        CreateClassAssignment([FromBody] ClassAssignmentRequestDto dto)
    {
        var validation = await ValidateAssignment(dto);

        if (validation != null)
        {
            return validation;
        }

        bool duplicate = await _context.ClassAssignments
            .AnyAsync(a =>
                a.CourseId == dto.CourseId &&
                a.SectionId == dto.SectionId);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "A class assignment already exists for this course and section."
            });
        }

        var assignment = new ClassAssignment
        {
            TeacherId = dto.TeacherId,
            CourseId = dto.CourseId,
            SectionId = dto.SectionId,
            AcademicTermId = dto.AcademicTermId
        };

        _context.ClassAssignments.Add(assignment);

        await _context.SaveChangesAsync();

        var response = await GetAssignmentResponseQuery()
            .FirstAsync(a => a.Id == assignment.Id);

        return CreatedAtAction(
            nameof(GetClassAssignment),
            new { id = assignment.Id },
            response
        );
    }

    // PUT: api/classassignments/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<ClassAssignmentResponseDto>>
        UpdateClassAssignment(
            int id,
            [FromBody] ClassAssignmentRequestDto dto)
    {
        var assignment = await _context.ClassAssignments
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assignment == null)
        {
            return NotFound(new
            {
                message = "Class assignment not found."
            });
        }

        var validation = await ValidateAssignment(dto);

        if (validation != null)
        {
            return validation;
        }

        bool duplicate = await _context.ClassAssignments
            .AnyAsync(a =>
                a.CourseId == dto.CourseId &&
                a.SectionId == dto.SectionId &&
                a.Id != id);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "A class assignment already exists for this course and section."
            });
        }

        assignment.TeacherId = dto.TeacherId;
        assignment.CourseId = dto.CourseId;
        assignment.SectionId = dto.SectionId;
        assignment.AcademicTermId = dto.AcademicTermId;

        await _context.SaveChangesAsync();

        var response = await GetAssignmentResponseQuery()
            .FirstAsync(a => a.Id == id);

        return Ok(response);
    }

    // DELETE: api/classassignments/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteClassAssignment(int id)
    {
        var assignment = await _context.ClassAssignments
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assignment == null)
        {
            return NotFound(new
            {
                message = "Class assignment not found."
            });
        }

        bool hasAttendanceSessions = await _context.AttendanceSessions
            .AnyAsync(a => a.ClassAssignmentId == id);

        bool hasAssessments = await _context.Assessments
            .AnyAsync(a => a.ClassAssignmentId == id);

        if (hasAttendanceSessions || hasAssessments)
        {
            return Conflict(new
            {
                message = "Cannot delete this assignment because attendance sessions or assessments exist."
            });
        }

        _context.ClassAssignments.Remove(assignment);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Class assignment deleted successfully."
        });
    }

    // Validate teacher, course, section, academic term and department
    private async Task<ActionResult?> ValidateAssignment(
        ClassAssignmentRequestDto dto)
    {
        var teacher = await _context.Teachers
            .FirstOrDefaultAsync(t => t.Id == dto.TeacherId);

        if (teacher == null)
        {
            return NotFound(new
            {
                message = "Teacher not found."
            });
        }

        if (!teacher.IsActive)
        {
            return BadRequest(new
            {
                message = "Cannot assign an inactive teacher."
            });
        }

        var course = await _context.Courses
            .FirstOrDefaultAsync(c => c.Id == dto.CourseId);

        if (course == null)
        {
            return NotFound(new
            {
                message = "Course not found."
            });
        }

        var section = await _context.Sections
            .FirstOrDefaultAsync(s => s.Id == dto.SectionId);

        if (section == null)
        {
            return NotFound(new
            {
                message = "Section not found."
            });
        }

        if (!section.IsActive)
        {
            return BadRequest(new
            {
                message = "Cannot assign a class to an inactive section."
            });
        }

        var academicTerm = await _context.AcademicTerms
            .FirstOrDefaultAsync(t => t.Id == dto.AcademicTermId);

        if (academicTerm == null)
        {
            return NotFound(new
            {
                message = "Academic term not found."
            });
        }

        if (!academicTerm.IsActive)
        {
            return BadRequest(new
            {
                message = "Cannot assign a class to an inactive academic term."
            });
        }

        if (teacher.DepartmentId != course.DepartmentId)
        {
            return BadRequest(new
            {
                message = "Teacher and course must belong to the same department."
            });
        }

        return null;
    }

    // Reusable response query
    private IQueryable<ClassAssignmentResponseDto>
        GetAssignmentResponseQuery()
    {
        return _context.ClassAssignments
            .AsNoTracking()
            .Select(a => new ClassAssignmentResponseDto
            {
                Id = a.Id,

                TeacherId = a.TeacherId,
                TeacherName = a.Teacher.FullName,
                EmployeeId = a.Teacher.EmployeeId,

                CourseId = a.CourseId,
                CourseCode = a.Course.Code,
                CourseName = a.Course.Name,

                SectionId = a.SectionId,
                SectionCode = a.Section.Code,

                DepartmentId = a.Course.DepartmentId,
                DepartmentName = a.Course.Department.DepartmentName,

                AcademicTermId = a.AcademicTermId,
                AcademicTermName = a.AcademicTerm != null
                    ? a.AcademicTerm.Name
                    : null
            });
    }
}
