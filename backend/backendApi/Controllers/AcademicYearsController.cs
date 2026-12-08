
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization;
using backendApi.Data;
using backendApi.DTOs;
using backendApi.Models;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AcademicYearsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AcademicYearsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/AcademicYears
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AcademicYearResponseDto>>>
        GetAcademicYears()
    {
        var academicYears = await GetAcademicYearQuery()
            .OrderByDescending(a => a.StartDate)
            .ToListAsync();

        return Ok(academicYears);
    }

    // GET: api/AcademicYears/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AcademicYearResponseDto>>
        GetAcademicYear(int id)
    {
        var academicYear = await GetAcademicYearQuery()
            .FirstOrDefaultAsync(a => a.Id == id);

        if (academicYear == null)
        {
            return NotFound(new
            {
                message = "Academic year not found."
            });
        }

        return Ok(academicYear);
    }

    // POST: api/AcademicYears
    [HttpPost]
    public async Task<ActionResult<AcademicYearResponseDto>>
        CreateAcademicYear([FromBody] AcademicYearRequestDto dto)
    {
        if (dto.StartDate >= dto.EndDate)
        {
            return BadRequest(new
            {
                message = "End date must be after start date."
            });
        }

        var name = dto.Name.Trim();

        bool duplicate = await _context.AcademicYears
            .AnyAsync(a => a.Name == name);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "An academic year with this name already exists."
            });
        }

        if (dto.IsCurrent)
        {
            var currentYears = await _context.AcademicYears
                .Where(a => a.IsCurrent)
                .ToListAsync();

            foreach (var year in currentYears)
            {
                year.IsCurrent = false;
            }
        }

        var academicYear = new AcademicYear
        {
            Name = name,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            IsCurrent = dto.IsCurrent,
            IsActive = dto.IsActive
        };

        _context.AcademicYears.Add(academicYear);

        await _context.SaveChangesAsync();

        var response = await GetAcademicYearQuery()
            .FirstAsync(a => a.Id == academicYear.Id);

        return CreatedAtAction(
            nameof(GetAcademicYear),
            new { id = academicYear.Id },
            response
        );
    }

    // PUT: api/AcademicYears/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AcademicYearResponseDto>>
        UpdateAcademicYear(
            int id,
            [FromBody] AcademicYearRequestDto dto)
    {
        var academicYear = await _context.AcademicYears
            .FirstOrDefaultAsync(a => a.Id == id);

        if (academicYear == null)
        {
            return NotFound(new
            {
                message = "Academic year not found."
            });
        }

        if (dto.StartDate >= dto.EndDate)
        {
            return BadRequest(new
            {
                message = "End date must be after start date."
            });
        }

        var name = dto.Name.Trim();

        bool duplicate = await _context.AcademicYears
            .AnyAsync(a => a.Name == name && a.Id != id);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "An academic year with this name already exists."
            });
        }

        if (dto.IsCurrent)
        {
            var currentYears = await _context.AcademicYears
                .Where(a => a.IsCurrent && a.Id != id)
                .ToListAsync();

            foreach (var year in currentYears)
            {
                year.IsCurrent = false;
            }
        }

        academicYear.Name = name;
        academicYear.StartDate = dto.StartDate;
        academicYear.EndDate = dto.EndDate;
        academicYear.IsCurrent = dto.IsCurrent;
        academicYear.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        var response = await GetAcademicYearQuery()
            .FirstAsync(a => a.Id == id);

        return Ok(response);
    }

    // DELETE: api/AcademicYears/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteAcademicYear(int id)
    {
        var academicYear = await _context.AcademicYears
            .Include(a => a.AcademicTerms)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (academicYear == null)
        {
            return NotFound(new
            {
                message = "Academic year not found."
            });
        }

        if (academicYear.AcademicTerms.Any())
        {
            return Conflict(new
            {
                message = "Cannot delete this academic year because academic terms exist."
            });
        }

        _context.AcademicYears.Remove(academicYear);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Academic year deleted successfully."
        });
    }

    // Reusable response query
    private IQueryable<AcademicYearResponseDto>
        GetAcademicYearQuery()
    {
        return _context.AcademicYears
            .AsNoTracking()
            .Select(a => new AcademicYearResponseDto
            {
                Id = a.Id,
                Name = a.Name,
                StartDate = a.StartDate,
                EndDate = a.EndDate,
                IsCurrent = a.IsCurrent,
                IsActive = a.IsActive,
                TermCount = a.AcademicTerms.Count()
            });
    }
}
