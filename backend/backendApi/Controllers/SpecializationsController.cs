using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs.Specializations;
using backendApi.Models;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class SpecializationsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public SpecializationsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/Specializations?programId=2
    [HttpGet]
    public async Task<ActionResult<IEnumerable<SpecializationResponseDto>>> GetAll(
        [FromQuery] int? programId)
    {
        var query = _context.Specializations
            .AsNoTracking()
            .Include(s => s.Program)
                .ThenInclude(p => p.Department)
            .AsQueryable();

        if (programId.HasValue)
            query = query.Where(s => s.ProgramId == programId.Value);

        var specializations = await query
            .OrderBy(s => s.Program.Name)
            .ThenBy(s => s.Name)
            .Select(s => new SpecializationResponseDto
            {
                Id = s.Id,
                ProgramId = s.ProgramId,
                ProgramCode = s.Program.Code,
                ProgramName = s.Program.Name,
                DepartmentId = s.Program.DepartmentId,
                DepartmentName = s.Program.Department.DepartmentName,
                Code = s.Code,
                Name = s.Name,
                IsActive = s.IsActive
            })
            .ToListAsync();

        return Ok(specializations);
    }

    // GET: api/Specializations/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<SpecializationResponseDto>> GetById(int id)
    {
        var specialization = await _context.Specializations
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new SpecializationResponseDto
            {
                Id = s.Id,
                ProgramId = s.ProgramId,
                ProgramCode = s.Program.Code,
                ProgramName = s.Program.Name,
                DepartmentId = s.Program.DepartmentId,
                DepartmentName = s.Program.Department.DepartmentName,
                Code = s.Code,
                Name = s.Name,
                IsActive = s.IsActive
            })
            .FirstOrDefaultAsync();

        if (specialization == null)
            return NotFound(new { message = "Specialization not found." });

        return Ok(specialization);
    }

    // POST: api/Specializations
    [HttpPost]
    public async Task<ActionResult<SpecializationResponseDto>> Create(
        SpecializationRequestDto dto)
    {
        var code = dto.Code.Trim().ToUpperInvariant();

        var program = await _context.Programs
            .Include(p => p.Department)
            .FirstOrDefaultAsync(p => p.Id == dto.ProgramId);

        if (program == null)
            return BadRequest(new { message = "Selected program does not exist." });

        if (!program.IsActive)
            return BadRequest(new { message = "Cannot add a specialization to an inactive program." });

        var duplicateCode = await _context.Specializations
            .AnyAsync(s => s.ProgramId == dto.ProgramId && s.Code == code);

        if (duplicateCode)
            return Conflict(new
            {
                message = "This specialization code already exists in the selected program."
            });

        var specialization = new Specialization
        {
            ProgramId = dto.ProgramId,
            Code = code,
            Name = dto.Name.Trim(),
            IsActive = dto.IsActive
        };

        _context.Specializations.Add(specialization);
        await _context.SaveChangesAsync();

        var response = new SpecializationResponseDto
        {
            Id = specialization.Id,
            ProgramId = program.Id,
            ProgramCode = program.Code,
            ProgramName = program.Name,
            DepartmentId = program.DepartmentId,
            DepartmentName = program.Department.DepartmentName,
            Code = specialization.Code,
            Name = specialization.Name,
            IsActive = specialization.IsActive
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = specialization.Id },
            response);
    }

    // PUT: api/Specializations/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        SpecializationRequestDto dto)
    {
        var specialization = await _context.Specializations
            .FirstOrDefaultAsync(s => s.Id == id);

        if (specialization == null)
            return NotFound(new { message = "Specialization not found." });

        var program = await _context.Programs
            .FirstOrDefaultAsync(p => p.Id == dto.ProgramId);

        if (program == null)
            return BadRequest(new { message = "Selected program does not exist." });

        if (!program.IsActive)
            return BadRequest(new { message = "Cannot assign a specialization to an inactive program." });

        var code = dto.Code.Trim().ToUpperInvariant();

        var duplicateCode = await _context.Specializations
            .AnyAsync(s =>
                s.Id != id &&
                s.ProgramId == dto.ProgramId &&
                s.Code == code);

        if (duplicateCode)
            return Conflict(new
            {
                message = "Another specialization already uses this code in the selected program."
            });

        specialization.ProgramId = dto.ProgramId;
        specialization.Code = code;
        specialization.Name = dto.Name.Trim();
        specialization.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/Specializations/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var specialization = await _context.Specializations
            .FirstOrDefaultAsync(s => s.Id == id);

        if (specialization == null)
            return NotFound(new { message = "Specialization not found." });

        var hasStudents = await _context.Students
            .AnyAsync(s => s.SpecializationId == id);

        var hasCurriculumCourses = await _context.CurriculumCourses
            .AnyAsync(cc => cc.SpecializationId == id);

        if (hasStudents || hasCurriculumCourses)
        {
            return Conflict(new
            {
                message = "This specialization is assigned to students or curriculum courses. Deactivate it instead."
            });
        }

        _context.Specializations.Remove(specialization);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
