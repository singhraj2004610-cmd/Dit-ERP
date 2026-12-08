
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs.AcademicTerms;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AcademicTermsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AcademicTermsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/AcademicTerms
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AcademicTermResponseDto>>> GetAll(
        [FromQuery] int? academicYearId)
    {
        var query = _context.AcademicTerms.AsQueryable();

        if (academicYearId.HasValue)
            query = query.Where(t => t.AcademicYearId == academicYearId.Value);

        var terms = await query
            .OrderBy(t => t.StartDate)
            .Select(t => new AcademicTermResponseDto
            {
                Id = t.Id,
                Name = t.Name,
                TermType = t.TermType,
                AcademicYearId = t.AcademicYearId,
                AcademicYearName = t.AcademicYear.Name,
                StartDate = t.StartDate,
                EndDate = t.EndDate,
                IsCurrent = t.IsCurrent,
                IsActive = t.IsActive,
                ClassAssignmentCount = t.ClassAssignments.Count()
            })
            .ToListAsync();

        return Ok(terms);
    }

    // GET: api/AcademicTerms/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AcademicTermResponseDto>> GetById(int id)
    {
        var term = await _context.AcademicTerms
            .Where(t => t.Id == id)
            .Select(t => new AcademicTermResponseDto
            {
                Id = t.Id,
                Name = t.Name,
                TermType = t.TermType,
                AcademicYearId = t.AcademicYearId,
                AcademicYearName = t.AcademicYear.Name,
                StartDate = t.StartDate,
                EndDate = t.EndDate,
                IsCurrent = t.IsCurrent,
                IsActive = t.IsActive,
                ClassAssignmentCount = t.ClassAssignments.Count()
            })
            .FirstOrDefaultAsync();

        if (term == null)
            return NotFound(new { message = "Academic term not found." });

        return Ok(term);
    }

    // POST: api/AcademicTerms
    [HttpPost]
    public async Task<ActionResult<AcademicTermResponseDto>> Create(
        AcademicTermRequestDto dto)
    {
        if (dto.StartDate >= dto.EndDate)
        {
            return BadRequest(new
            {
                message = "End date must be after start date."
            });
        }

        var academicYear = await _context.AcademicYears
            .FirstOrDefaultAsync(y => y.Id == dto.AcademicYearId);

        if (academicYear == null)
        {
            return BadRequest(new
            {
                message = "Selected academic year does not exist."
            });
        }

        if (dto.StartDate < academicYear.StartDate ||
            dto.EndDate > academicYear.EndDate)
        {
            return BadRequest(new
            {
                message = "Term dates must fall within the selected academic year."
            });
        }

        var termType = dto.TermType.Trim();

        var typeExists = await _context.AcademicTerms
            .AnyAsync(t =>
                t.AcademicYearId == dto.AcademicYearId &&
                t.TermType == termType);

        if (typeExists)
        {
            return Conflict(new
            {
                message = "This term type already exists in the selected academic year."
            });
        }

        var overlaps = await _context.AcademicTerms
            .AnyAsync(t =>
                t.AcademicYearId == dto.AcademicYearId &&
                dto.StartDate < t.EndDate &&
                dto.EndDate > t.StartDate);

        if (overlaps)
        {
            return Conflict(new
            {
                message = "The term dates overlap with another term in this academic year."
            });
        }

        if (dto.IsCurrent)
        {
            var currentTerms = await _context.AcademicTerms
                .Where(t => t.IsCurrent)
                .ToListAsync();

            foreach (var currentTerm in currentTerms)
                currentTerm.IsCurrent = false;
        }

        var term = new AcademicTerm
        {
            Name = dto.Name.Trim(),
            TermType = termType,
            AcademicYearId = dto.AcademicYearId,
            StartDate = dto.StartDate,
            EndDate = dto.EndDate,
            IsCurrent = dto.IsCurrent,
            IsActive = dto.IsActive
        };

        _context.AcademicTerms.Add(term);
        await _context.SaveChangesAsync();

        var response = new AcademicTermResponseDto
        {
            Id = term.Id,
            Name = term.Name,
            TermType = term.TermType,
            AcademicYearId = term.AcademicYearId,
            AcademicYearName = academicYear.Name,
            StartDate = term.StartDate,
            EndDate = term.EndDate,
            IsCurrent = term.IsCurrent,
            IsActive = term.IsActive,
            ClassAssignmentCount = 0
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = term.Id },
            response
        );
    }

    // PUT: api/AcademicTerms/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AcademicTermResponseDto>> Update(
        int id,
        AcademicTermRequestDto dto)
    {
        var term = await _context.AcademicTerms
            .FirstOrDefaultAsync(t => t.Id == id);

        if (term == null)
            return NotFound(new { message = "Academic term not found." });

        if (dto.StartDate >= dto.EndDate)
        {
            return BadRequest(new
            {
                message = "End date must be after start date."
            });
        }

        var academicYear = await _context.AcademicYears
            .FirstOrDefaultAsync(y => y.Id == dto.AcademicYearId);

        if (academicYear == null)
        {
            return BadRequest(new
            {
                message = "Selected academic year does not exist."
            });
        }

        if (dto.StartDate < academicYear.StartDate ||
            dto.EndDate > academicYear.EndDate)
        {
            return BadRequest(new
            {
                message = "Term dates must fall within the selected academic year."
            });
        }

        var termType = dto.TermType.Trim();

        var typeExists = await _context.AcademicTerms
            .AnyAsync(t =>
                t.AcademicYearId == dto.AcademicYearId &&
                t.TermType == termType &&
                t.Id != id);

        if (typeExists)
        {
            return Conflict(new
            {
                message = "Another term already uses this term type in the selected academic year."
            });
        }

        var overlaps = await _context.AcademicTerms
            .AnyAsync(t =>
                t.AcademicYearId == dto.AcademicYearId &&
                t.Id != id &&
                dto.StartDate < t.EndDate &&
                dto.EndDate > t.StartDate);

        if (overlaps)
        {
            return Conflict(new
            {
                message = "The term dates overlap with another term in this academic year."
            });
        }

        if (dto.IsCurrent)
        {
            var currentTerms = await _context.AcademicTerms
                .Where(t => t.IsCurrent && t.Id != id)
                .ToListAsync();

            foreach (var currentTerm in currentTerms)
                currentTerm.IsCurrent = false;
        }

        term.Name = dto.Name.Trim();
        term.TermType = termType;
        term.AcademicYearId = dto.AcademicYearId;
        term.StartDate = dto.StartDate;
        term.EndDate = dto.EndDate;
        term.IsCurrent = dto.IsCurrent;
        term.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        var response = new AcademicTermResponseDto
        {
            Id = term.Id,
            Name = term.Name,
            TermType = term.TermType,
            AcademicYearId = term.AcademicYearId,
            AcademicYearName = academicYear.Name,
            StartDate = term.StartDate,
            EndDate = term.EndDate,
            IsCurrent = term.IsCurrent,
            IsActive = term.IsActive,
            ClassAssignmentCount = await _context.ClassAssignments
                .CountAsync(c => c.AcademicTermId == id)
        };

        return Ok(response);
    }

    // DELETE: api/AcademicTerms/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var term = await _context.AcademicTerms
            .Include(t => t.ClassAssignments)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (term == null)
            return NotFound(new { message = "Academic term not found." });

        if (term.ClassAssignments.Any())
        {
            return BadRequest(new
            {
                message = "Cannot delete an academic term that has class assignments."
            });
        }

        _context.AcademicTerms.Remove(term);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Academic term deleted successfully."
        });
    }
}
