
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.DTOs;
using backendApi.Models;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class UserAccountsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public UserAccountsController(CollegeERPDbContext context)
    {
        _context = context;
    }


    // GET: api/UserAccounts
    [HttpGet]
    public async Task<ActionResult<IEnumerable<UserAccountResponseDto>>> GetUserAccounts(
        [FromQuery] string? search)
    {
        var query = _context.UserAccounts
            .AsNoTracking()
            .Include(u => u.Teacher)
            .Include(u => u.Student)
            .Where(u => u.Role == "Teacher" || u.Role == "Student");

        if (!string.IsNullOrWhiteSpace(search))
        {
            string searchPattern = $"%{search.Trim()}%";

            query = query.Where(u =>
                EF.Functions.Like(u.LoginEmail, searchPattern) ||
                (u.Teacher != null &&
                    (EF.Functions.Like(u.Teacher.FullName, searchPattern) ||
                     EF.Functions.Like(u.Teacher.EmployeeId, searchPattern))) ||
                (u.Student != null &&
                    (EF.Functions.Like(u.Student.FullName, searchPattern) ||
                     EF.Functions.Like(u.Student.RollNumber, searchPattern)))
            );
        }

        var accounts = await query.ToListAsync();

        var response = accounts.Select(u => new UserAccountResponseDto
        {
            Id = u.Id,
            LoginEmail = u.LoginEmail,
            Role = u.Role,
            ProfileId = u.TeacherId ?? u.StudentId,
            FullName = u.Teacher?.FullName ?? u.Student?.FullName ?? string.Empty,
            DisplayId = u.Teacher?.EmployeeId ?? u.Student?.RollNumber ?? string.Empty,
            IsActive = u.IsActive,
            CreatedAt = u.CreatedAt
        }).ToList();

        return Ok(response);
    }



    // PUT: api/UserAccounts/1/status
    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> UpdateAccountStatus(
        int id,
        [FromBody] UpdateAccountStatusDto dto)
    {
        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.Id == id);

        if (userAccount == null)
        {
            return NotFound(new
            {
                message = "User account not found."
            });
        }

        if (userAccount.Role != "Teacher" &&
            userAccount.Role != "Student")
        {
            return BadRequest(new
            {
                message = "Only Teacher and Student accounts can be updated."
            });
        }

        userAccount.IsActive = dto.IsActive;

        // Keep the linked profile status synchronized.
        if (userAccount.TeacherId.HasValue)
        {
            var teacher = await _context.Teachers
                .FirstOrDefaultAsync(t => t.Id == userAccount.TeacherId.Value);

            if (teacher != null)
                teacher.IsActive = dto.IsActive;
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = $"Account {(dto.IsActive ? "activated" : "deactivated")} successfully.",
            userAccount.Id,
            userAccount.IsActive
        });
    }


    // PUT: api/UserAccounts/1/reset-password
    [HttpPut("{id:int}/reset-password")]
    public async Task<IActionResult> ResetPassword(
        int id,
        [FromBody] ResetPasswordRequestDto dto)
    {
        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.Id == id);

        if (userAccount == null)
        {
            return NotFound(new
            {
                message = "User account not found."
            });
        }

        if (userAccount.Role != "Teacher" &&
            userAccount.Role != "Student")
        {
            return BadRequest(new
            {
                message = "Password reset is allowed only for Teacher and Student accounts."
            });
        }

        userAccount.PasswordHash =
            BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = $"{userAccount.Role} password reset successfully."
        });
    }

}