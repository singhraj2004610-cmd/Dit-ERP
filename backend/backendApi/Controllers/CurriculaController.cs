
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs.Curricula;
using backendApi.Models;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class CurriculaController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public CurriculaController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/Curricula
    [HttpGet]
    public async Task<ActionResult<IEnumerable<CurriculumResponseDto>>> GetAll()
    {
        var curricula = await _context.Curricula
            .AsNoTracking()
            .OrderBy(c => c.Program.Name)
            .ThenBy(c => c.Name)
            .Select(c => new CurriculumResponseDto
            {
                Id = c.Id,
                Name = c.Name,
                Version = c.Version,
                ProgramId = c.ProgramId,
                ProgramName = c.Program.Name,
                EffectiveFrom = c.EffectiveFrom,
                IsActive = c.IsActive,
                CourseCount = c.CurriculumCourses.Count(),
                AdmissionBatchCount = c.AdmissionBatches.Count()
            })
            .ToListAsync();

        return Ok(curricula);
    }

    // GET: api/Curricula/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<CurriculumResponseDto>> GetById(int id)
    {
        var curriculum = await _context.Curricula
            .AsNoTracking()
            .Where(c => c.Id == id)
            .Select(c => new CurriculumResponseDto
            {
                Id = c.Id,
                Name = c.Name,
                Version = c.Version,
                ProgramId = c.ProgramId,
                ProgramName = c.Program.Name,
                EffectiveFrom = c.EffectiveFrom,
                IsActive = c.IsActive,
                CourseCount = c.CurriculumCourses.Count(),
                AdmissionBatchCount = c.AdmissionBatches.Count()
            })
            .FirstOrDefaultAsync();

        if (curriculum == null)
        {
            return NotFound(new
            {
                message = "Curriculum not found."
            });
        }

        return Ok(curriculum);
    }

    // POST: api/Curricula
    [HttpPost]
    public async Task<ActionResult<CurriculumResponseDto>> Create(
        CurriculumRequestDto dto)
    {
        var program = await _context.Programs
            .FirstOrDefaultAsync(p => p.Id == dto.ProgramId);

        if (program == null)
        {
            return BadRequest(new
            {
                message = "Selected program does not exist."
            });
        }

        var version = dto.Version.Trim();

        var duplicate = await _context.Curricula
            .AnyAsync(c =>
                c.ProgramId == dto.ProgramId &&
                c.Version == version);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "This curriculum version already exists for the selected program."
            });
        }

        var curriculum = new Curriculum
        {
            Name = dto.Name.Trim(),
            Version = version,
            ProgramId = dto.ProgramId,
            EffectiveFrom = dto.EffectiveFrom,
            IsActive = dto.IsActive
        };

        _context.Curricula.Add(curriculum);
        await _context.SaveChangesAsync();

        var response = new CurriculumResponseDto
        {
            Id = curriculum.Id,
            Name = curriculum.Name,
            Version = curriculum.Version,
            ProgramId = curriculum.ProgramId,
            ProgramName = program.Name,
            EffectiveFrom = curriculum.EffectiveFrom,
            IsActive = curriculum.IsActive,
            CourseCount = 0,
            AdmissionBatchCount = 0
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = curriculum.Id },
            response);
    }

    // PUT: api/Curricula/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        CurriculumRequestDto dto)
    {
        var curriculum = await _context.Curricula
            .FirstOrDefaultAsync(c => c.Id == id);

        if (curriculum == null)
        {
            return NotFound(new
            {
                message = "Curriculum not found."
            });
        }

        var program = await _context.Programs
            .FirstOrDefaultAsync(p => p.Id == dto.ProgramId);

        if (program == null)
        {
            return BadRequest(new
            {
                message = "Selected program does not exist."
            });
        }

        var version = dto.Version.Trim();

        var duplicate = await _context.Curricula
            .AnyAsync(c =>
                c.Id != id &&
                c.ProgramId == dto.ProgramId &&
                c.Version == version);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "This curriculum version already exists for the selected program."
            });
        }

        curriculum.Name = dto.Name.Trim();
        curriculum.Version = version;
        curriculum.ProgramId = dto.ProgramId;
        curriculum.EffectiveFrom = dto.EffectiveFrom;
        curriculum.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/Curricula/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var curriculum = await _context.Curricula
            .Include(c => c.AdmissionBatches)
            .Include(c => c.CurriculumCourses)
            .FirstOrDefaultAsync(c => c.Id == id);

        if (curriculum == null)
        {
            return NotFound(new
            {
                message = "Curriculum not found."
            });
        }

        if (curriculum.AdmissionBatches.Any())
        {
            return Conflict(new
            {
                message = "This curriculum cannot be deleted because admission batches are using it."
            });
        }

        if (curriculum.CurriculumCourses.Any())
        {
            return Conflict(new
            {
                message = "Remove the curriculum course assignments before deleting this curriculum."
            });
        }

        _context.Curricula.Remove(curriculum);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
