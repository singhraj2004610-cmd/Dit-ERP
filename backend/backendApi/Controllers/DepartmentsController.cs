using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;
using Microsoft.AspNetCore.Authorization;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DepartmentsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public DepartmentsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/departments
    [HttpGet]
    public async Task<ActionResult<IEnumerable<DepartmentResponseDto>>>
        GetDepartments()
    {
        var departments = await _context.Departments
            .AsNoTracking()
            .Select(d => new DepartmentResponseDto
            {
                DepartmentId = d.DepartmentId,
                DepartmentName = d.DepartmentName,
                DepartmentCode = d.DepartmentCode,
                Description = d.Description,
                HODTeacherId = d.HODTeacherId,
                HODTeacherName = d.HODTeacher != null
                    ? d.HODTeacher.FullName
                    : null,
                TeacherCount = d.Teachers.Count,
                CourseCount = d.Courses.Count,
                IsActive = d.IsActive
            })
            .ToListAsync();

        return Ok(departments);
    }

    // GET: api/departments/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<DepartmentResponseDto>>
        GetDepartment(int id)
    {
        var department = await GetDepartmentResponseQuery()
            .FirstOrDefaultAsync(d => d.DepartmentId == id);

        if (department == null)
        {
            return NotFound(new
            {
                message = "Department not found."
            });
        }

        return Ok(department);
    }

    // POST: api/departments
  // POST: api/departments

[Authorize(Roles = "Admin")]
[HttpPost]
public async Task<ActionResult<DepartmentResponseDto>>
    CreateDepartment([FromBody] DepartmentRequestDto dto)
{
    if (dto == null ||
        string.IsNullOrWhiteSpace(dto.DepartmentName) ||
        string.IsNullOrWhiteSpace(dto.DepartmentCode))
    {
        return BadRequest(new
        {
            message = "Department name and code are required."
        });
    }

    var departmentName = dto.DepartmentName.Trim();
    var departmentCode = dto.DepartmentCode.Trim().ToUpperInvariant();

    bool codeExists = await _context.Departments
        .AnyAsync(d => d.DepartmentCode == departmentCode);

    if (codeExists)
    {
        return Conflict(new
        {
            message = "Department code already exists."
        });
    }

    var department = new Department
    {
        DepartmentName = departmentName,
        DepartmentCode = departmentCode,
        Description = dto.Description?.Trim(),
        IsActive = dto.IsActive
    };

    try
    {
        _context.Departments.Add(department);
        await _context.SaveChangesAsync();
    }
    catch (DbUpdateException ex)
    {
        Console.WriteLine("DEPARTMENT DATABASE ERROR:");
        Console.WriteLine(ex.ToString());

        return StatusCode(500, new
        {
            message = "Database error while creating department."
        });
    }

    var response = await GetDepartmentResponseQuery()
        .FirstAsync(d => d.DepartmentId == department.DepartmentId);

    return CreatedAtAction(
        nameof(GetDepartment),
        new { id = department.DepartmentId },
        response
    );
}

    // PUT: api/departments/1
[Authorize(Roles = "Admin")]
[HttpPut("{id:int}")]
public async Task<ActionResult<DepartmentResponseDto>>
    UpdateDepartment(int id, [FromBody] DepartmentRequestDto dto)
    {
        var department = await _context.Departments
            .FirstOrDefaultAsync(d => d.DepartmentId == id);

        if (department == null)
        {
            return NotFound(new
            {
                message = "Department not found."
            });
        }

        dto.DepartmentName = dto.DepartmentName.Trim();
        dto.DepartmentCode = dto.DepartmentCode.Trim().ToUpperInvariant();

        if (string.IsNullOrWhiteSpace(dto.DepartmentName) ||
            string.IsNullOrWhiteSpace(dto.DepartmentCode))
        {
            return BadRequest(new
            {
                message = "Department name and code are required."
            });
        }

        bool duplicateCode = await _context.Departments
            .AnyAsync(d =>
                d.DepartmentCode == dto.DepartmentCode &&
                d.DepartmentId != id);

        if (duplicateCode)
        {
            return Conflict(new
            {
                message = "Department code already exists."
            });
        }

        department.DepartmentName = dto.DepartmentName;
        department.DepartmentCode = dto.DepartmentCode;
        department.Description = dto.Description?.Trim();
        department.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        var response = await GetDepartmentResponseQuery()
            .FirstAsync(d => d.DepartmentId == id);

        return Ok(response);
    }

    // PUT: api/departments/1/assign-hod
   // PUT: api/departments/1/assign-hod
[Authorize(Roles = "Admin")]
[HttpPut("{id:int}/assign-hod")]
public async Task<ActionResult<DepartmentResponseDto>>
    AssignHOD(int id, [FromBody] AssignHODRequestDto dto)
    {
        var department = await _context.Departments
            .FirstOrDefaultAsync(d => d.DepartmentId == id);

        if (department == null)
        {
            return NotFound(new
            {
                message = "Department not found."
            });
        }

        // Null means remove the current HOD.
        if (dto.HODTeacherId == null)
        {
            department.HODTeacherId = null;

            await _context.SaveChangesAsync();

            var clearedResponse = await GetDepartmentResponseQuery()
                .FirstAsync(d => d.DepartmentId == id);

            return Ok(clearedResponse);
        }

        var teacher = await _context.Teachers
            .FirstOrDefaultAsync(t => t.Id == dto.HODTeacherId);

        if (teacher == null)
        {
            return NotFound(new
            {
                message = "Teacher not found."
            });
        }

        if (teacher.DepartmentId != department.DepartmentId)
        {
            return BadRequest(new
            {
                message = "HOD must belong to the same department."
            });
        }

        if (!teacher.IsActive)
        {
            return BadRequest(new
            {
                message = "An inactive teacher cannot be assigned as HOD."
            });
        }

        bool alreadyHOD = await _context.Departments
            .AnyAsync(d =>
                d.HODTeacherId == dto.HODTeacherId &&
                d.DepartmentId != id);

        if (alreadyHOD)
        {
            return Conflict(new
            {
                message = "This teacher is already the HOD of another department."
            });
        }

        department.HODTeacherId = dto.HODTeacherId;

        await _context.SaveChangesAsync();

        var response = await GetDepartmentResponseQuery()
            .FirstAsync(d => d.DepartmentId == id);

        return Ok(response);
    }

    // DELETE: api/departments/1
[Authorize(Roles = "Admin")]
[HttpDelete("{id:int}")]
public async Task<IActionResult> DeleteDepartment(int id)
    {
        var department = await _context.Departments
            .FirstOrDefaultAsync(d => d.DepartmentId == id);

        if (department == null)
        {
            return NotFound(new
            {
                message = "Department not found."
            });
        }

        bool hasTeachers = await _context.Teachers
            .AnyAsync(t => t.DepartmentId == id);

        bool hasCourses = await _context.Courses
            .AnyAsync(c => c.DepartmentId == id);

        if (hasTeachers || hasCourses)
        {
            return Conflict(new
            {
                message = "Cannot delete a department that has teachers or courses. Deactivate it instead."
            });
        }

        _context.Departments.Remove(department);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Department deleted successfully."
        });
    }

    // Reusable department response query
    private IQueryable<DepartmentResponseDto>
        GetDepartmentResponseQuery()
    {
        return _context.Departments
            .AsNoTracking()
            .Select(d => new DepartmentResponseDto
            {
                DepartmentId = d.DepartmentId,
                DepartmentName = d.DepartmentName,
                DepartmentCode = d.DepartmentCode,
                Description = d.Description,
                HODTeacherId = d.HODTeacherId,
                HODTeacherName = d.HODTeacher != null
                    ? d.HODTeacher.FullName
                    : null,
                TeacherCount = d.Teachers.Count,
                CourseCount = d.Courses.Count,
                IsActive = d.IsActive
            });
    }
}