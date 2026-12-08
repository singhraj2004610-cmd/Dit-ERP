
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;
using Microsoft.AspNetCore.Authorization;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SectionsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public SectionsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/sections
    [HttpGet]
    public async Task<ActionResult<IEnumerable<SectionResponseDto>>> GetSections()
    {
        var sections = await GetSectionResponseQuery()
            .ToListAsync();

        return Ok(sections);
    }

    // GET: api/sections/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SectionResponseDto>> GetSection(int id)
    {
        var section = await GetSectionResponseQuery()
            .FirstOrDefaultAsync(s => s.Id == id);

        if (section == null)
        {
            return NotFound(new
            {
                message = "Section not found."
            });
        }

        return Ok(section);
    }

    // POST: api/sections
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<SectionResponseDto>> CreateSection(
        [FromBody] SectionRequestDto dto)
    {
        if (string.IsNullOrWhiteSpace(dto.Code))
        {
            return BadRequest(new
            {
                message = "Section code is required."
            });
        }

        dto.Code = dto.Code.Trim().ToUpperInvariant();

        bool departmentExists = await _context.Departments
           .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            return BadRequest(new
            {
                message = "Selected department does not exist."
            });
        }

        bool codeExists = await _context.Sections
            .AnyAsync(s => s.Code == dto.Code);

        if (codeExists)
        {
            return Conflict(new
            {
                message = "Section code already exists."
            });
        }

        var section = new Section
        {
            Code = dto.Code,
            DepartmentId = dto.DepartmentId,
            IsActive = dto.IsActive
        };

        _context.Sections.Add(section);

        await _context.SaveChangesAsync();

        var response = await GetSectionResponseQuery()
            .FirstAsync(s => s.Id == section.Id);

        return CreatedAtAction(
            nameof(GetSection),
            new { id = section.Id },
            response
        );
    }

    // PUT: api/sections/1
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<SectionResponseDto>> UpdateSection(
        int id,
        [FromBody] SectionRequestDto dto)
    {
        var section = await _context.Sections
            .FirstOrDefaultAsync(s => s.Id == id);

        if (section == null)
        {
            return NotFound(new
            {
                message = "Section not found."
            });
        }

        if (string.IsNullOrWhiteSpace(dto.Code))
        {
            return BadRequest(new
            {
                message = "Section code is required."
            });
        }

        dto.Code = dto.Code.Trim().ToUpperInvariant();

        bool departmentExists = await _context.Departments
           .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            return BadRequest(new
            {
                message = "Selected department does not exist."
            });
        }

        bool duplicateCode = await _context.Sections
            .AnyAsync(s =>
                s.Code == dto.Code &&
                s.Id != id);

        if (duplicateCode)
        {
            return Conflict(new
            {
                message = "Section code already exists."
            });
        }

        section.Code = dto.Code;
        section.DepartmentId = dto.DepartmentId;
        section.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        var response = await GetSectionResponseQuery()
            .FirstAsync(s => s.Id == id);

        return Ok(response);
    }

    // DELETE: api/sections/1
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteSection(int id)
    {
        var section = await _context.Sections
            .FirstOrDefaultAsync(s => s.Id == id);

        if (section == null)
        {
            return NotFound(new
            {
                message = "Section not found."
            });
        }

        bool hasStudents = await _context.Students
            .AnyAsync(s => s.SectionId == id);

        bool hasAssignments = await _context.ClassAssignments
            .AnyAsync(a => a.SectionId == id);

        if (hasStudents || hasAssignments)
        {
            return Conflict(new
            {
                message = "Cannot delete section because students or class assignments exist. Deactivate it instead."
            });
        }

        _context.Sections.Remove(section);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Section deleted successfully."
        });
    }

    // Reusable section response query
    private IQueryable<SectionResponseDto> GetSectionResponseQuery()
    {
        return _context.Sections
            .AsNoTracking()
            .Select(s => new SectionResponseDto
            {
                Id = s.Id,
                Code = s.Code,
                DepartmentId = s.DepartmentId,
                StudentCount = s.Students.Count,
                ClassAssignmentCount = s.ClassAssignments.Count,
                IsActive = s.IsActive
            });
    }
}
