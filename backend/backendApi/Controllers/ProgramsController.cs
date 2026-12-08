
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs.Programs;
using backendApi.Models;
using AcademicProgram = backendApi.Models.Program;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class ProgramsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public ProgramsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/Programs
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProgramResponseDto>>> GetAll()
    {
        var programs = await _context.Programs
            .AsNoTracking()
            .Include(p => p.Department)
            .OrderBy(p => p.Name)
            .Select(p => new ProgramResponseDto
            {
                Id = p.Id,
                Code = p.Code,
                Name = p.Name,
                DepartmentId = p.DepartmentId,
                DepartmentName = p.Department.DepartmentName,
                DurationYears = p.DurationYears,
                IsActive = p.IsActive
            })
            .ToListAsync();

        return Ok(programs);
    }

    // GET: api/Programs/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProgramResponseDto>> GetById(int id)
    {
        var program = await _context.Programs
            .AsNoTracking()
            .Include(p => p.Department)
            .Where(p => p.Id == id)
            .Select(p => new ProgramResponseDto
            {
                Id = p.Id,
                Code = p.Code,
                Name = p.Name,
                DepartmentId = p.DepartmentId,
               DepartmentName = p.Department.DepartmentName,
                DurationYears = p.DurationYears,
                IsActive = p.IsActive
            })
            .FirstOrDefaultAsync();

        if (program == null)
            return NotFound(new { message = "Program not found." });

        return Ok(program);
    }

    // POST: api/Programs
    [HttpPost]
    public async Task<ActionResult<ProgramResponseDto>> Create(
        ProgramRequestDto dto)
    {
        var code = dto.Code.Trim().ToUpperInvariant();

        var duplicateCode = await _context.Programs
            .AnyAsync(p => p.Code == code);

        if (duplicateCode)
            return Conflict(new { message = "A program with this code already exists." });

        var departmentExists = await _context.Departments
            .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
            return BadRequest(new { message = "Selected department does not exist." });

        var program = new AcademicProgram
        {
            Code = code,
            Name = dto.Name.Trim(),
            DepartmentId = dto.DepartmentId,
            DurationYears = dto.DurationYears,
            IsActive = dto.IsActive
        };

        _context.Programs.Add(program);
        await _context.SaveChangesAsync();

        var departmentName = await _context.Departments
            .Where(d => d.DepartmentId == program.DepartmentId)
           .Select(d => d.DepartmentName)
            .FirstAsync();

        var response = new ProgramResponseDto
        {
            Id = program.Id,
            Code = program.Code,
            Name = program.Name,
            DepartmentId = program.DepartmentId,
            DepartmentName = departmentName,
            DurationYears = program.DurationYears,
            IsActive = program.IsActive
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = program.Id },
            response);
    }

    // PUT: api/Programs/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        ProgramRequestDto dto)
    {
        var program = await _context.Programs
            .FirstOrDefaultAsync(p => p.Id == id);

        if (program == null)
            return NotFound(new { message = "Program not found." });

        var code = dto.Code.Trim().ToUpperInvariant();

        var duplicateCode = await _context.Programs
            .AnyAsync(p => p.Id != id && p.Code == code);

        if (duplicateCode)
            return Conflict(new { message = "Another program already uses this code." });

        var departmentExists = await _context.Departments
            .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
            return BadRequest(new { message = "Selected department does not exist." });

        program.Code = code;
        program.Name = dto.Name.Trim();
        program.DepartmentId = dto.DepartmentId;
        program.DurationYears = dto.DurationYears;
        program.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/Programs/5
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var program = await _context.Programs
            .Include(p => p.AdmissionBatches)
            .FirstOrDefaultAsync(p => p.Id == id);

        if (program == null)
            return NotFound(new { message = "Program not found." });

        var hasCurricula = await _context.Curricula
            .AnyAsync(c => c.ProgramId == id);

        if (program.AdmissionBatches.Any() || hasCurricula)
        {
            return Conflict(new
            {
                message = "This program is being used by admission batches or curricula. Deactivate it instead."
            });
        }

        _context.Programs.Remove(program);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}
