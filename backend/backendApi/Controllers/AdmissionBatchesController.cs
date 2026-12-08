
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs.AdmissionBatches;
using backendApi.Models;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class AdmissionBatchesController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AdmissionBatchesController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/AdmissionBatches
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AdmissionBatchResponseDto>>> GetAll()
    {
        var batches = await _context.AdmissionBatches
            .AsNoTracking()
            .OrderByDescending(b => b.AdmissionYear)
            .Select(b => new AdmissionBatchResponseDto
            {
                Id = b.Id,
                Name = b.Name,
                ProgramId = b.ProgramId,
                ProgramName = b.Program.Name,
                CurriculumId = b.CurriculumId,
                CurriculumName = b.Curriculum.Name,
                AdmissionYear = b.AdmissionYear,
                StartDate = b.StartDate,
                ExpectedGraduationDate = b.ExpectedGraduationDate,
                IsActive = b.IsActive,
                StudentCount = b.Students.Count()
            })
            .ToListAsync();

        return Ok(batches);
    }

    // GET: api/AdmissionBatches/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdmissionBatchResponseDto>> GetById(int id)
    {
        var batch = await _context.AdmissionBatches
            .AsNoTracking()
            .Where(b => b.Id == id)
            .Select(b => new AdmissionBatchResponseDto
            {
                Id = b.Id,
                Name = b.Name,
                ProgramId = b.ProgramId,
                ProgramName = b.Program.Name,
                CurriculumId = b.CurriculumId,
                CurriculumName = b.Curriculum.Name,
                AdmissionYear = b.AdmissionYear,
                StartDate = b.StartDate,
                ExpectedGraduationDate = b.ExpectedGraduationDate,
                IsActive = b.IsActive,
                StudentCount = b.Students.Count()
            })
            .FirstOrDefaultAsync();

        if (batch == null)
            return NotFound(new { message = "Admission batch not found." });

        return Ok(batch);
    }

    // POST: api/AdmissionBatches
    [HttpPost]
    public async Task<ActionResult<AdmissionBatchResponseDto>> Create(
        AdmissionBatchRequestDto dto)
    {
        var programExists = await _context.Programs
            .AnyAsync(p => p.Id == dto.ProgramId);

        if (!programExists)
            return BadRequest(new { message = "Selected program does not exist." });

        var curriculum = await _context.Curricula
            .FirstOrDefaultAsync(c => c.Id == dto.CurriculumId);

        if (curriculum == null)
            return BadRequest(new { message = "Selected curriculum does not exist." });

        if (curriculum.ProgramId != dto.ProgramId)
            return BadRequest(new
            {
                message = "The selected curriculum does not belong to the selected program."
            });

        var duplicate = await _context.AdmissionBatches
            .AnyAsync(b =>
                b.ProgramId == dto.ProgramId &&
                b.AdmissionYear == dto.AdmissionYear);

        if (duplicate)
            return Conflict(new
            {
                message = "An admission batch already exists for this program and admission year."
            });

        var batch = new AdmissionBatch
        {
            Name = dto.Name.Trim(),
            ProgramId = dto.ProgramId,
            CurriculumId = dto.CurriculumId,
            AdmissionYear = dto.AdmissionYear,
            StartDate = dto.StartDate,
            ExpectedGraduationDate = dto.ExpectedGraduationDate,
            IsActive = dto.IsActive
        };

        _context.AdmissionBatches.Add(batch);
        await _context.SaveChangesAsync();

        var response = new AdmissionBatchResponseDto
        {
            Id = batch.Id,
            Name = batch.Name,
            ProgramId = batch.ProgramId,
            ProgramName = curriculum.Program.Name,
            CurriculumId = batch.CurriculumId,
            CurriculumName = curriculum.Name,
            AdmissionYear = batch.AdmissionYear,
            StartDate = batch.StartDate,
            ExpectedGraduationDate = batch.ExpectedGraduationDate,
            IsActive = batch.IsActive,
            StudentCount = 0
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = batch.Id },
            response);
    }

    // PUT: api/AdmissionBatches/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        AdmissionBatchRequestDto dto)
    {
        var batch = await _context.AdmissionBatches
            .FirstOrDefaultAsync(b => b.Id == id);

        if (batch == null)
            return NotFound(new { message = "Admission batch not found." });

        var programExists = await _context.Programs
            .AnyAsync(p => p.Id == dto.ProgramId);

        if (!programExists)
            return BadRequest(new { message = "Selected program does not exist." });

        var curriculum = await _context.Curricula
    .Include(c => c.Program)
    .FirstOrDefaultAsync(c => c.Id == dto.CurriculumId);

        if (curriculum == null)
            return BadRequest(new { message = "Selected curriculum does not exist." });

        if (curriculum.ProgramId != dto.ProgramId)
            return BadRequest(new
            {
                message = "The selected curriculum does not belong to the selected program."
            });

        var duplicate = await _context.AdmissionBatches
            .AnyAsync(b =>
                b.Id != id &&
                b.ProgramId == dto.ProgramId &&
                b.AdmissionYear == dto.AdmissionYear);

        if (duplicate)
            return Conflict(new
            {
                message = "An admission batch already exists for this program and admission year."
            });

        batch.Name = dto.Name.Trim();
        batch.ProgramId = dto.ProgramId;
        batch.CurriculumId = dto.CurriculumId;
        batch.AdmissionYear = dto.AdmissionYear;
        batch.StartDate = dto.StartDate;
        batch.ExpectedGraduationDate = dto.ExpectedGraduationDate;
        batch.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/AdmissionBatches/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var batch = await _context.AdmissionBatches
            .Include(b => b.Students)
            .FirstOrDefaultAsync(b => b.Id == id);

        if (batch == null)
            return NotFound(new { message = "Admission batch not found." });

        if (batch.Students.Any())
            return Conflict(new
            {
                message = "This admission batch cannot be deleted because students are assigned to it."
            });

        _context.AdmissionBatches.Remove(batch);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
