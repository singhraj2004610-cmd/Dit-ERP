
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;
using Microsoft.AspNetCore.Authorization;
using System.Security.Cryptography;
using backendApi.Services;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TeachersController : ControllerBase
{
    private readonly CollegeERPDbContext _context;
    private readonly CredentialEmailProtector _credentialEmailProtector;

    public TeachersController(
        CollegeERPDbContext context,
        CredentialEmailProtector credentialEmailProtector)
    {
        _context = context;
        _credentialEmailProtector = credentialEmailProtector;
    }



    // GET: api/teachers
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TeacherResponseDto>>> GetTeachers()
    {
        var teachers = await _context.Teachers
            .AsNoTracking()
            .Select(t => new TeacherResponseDto
            {
                Id = t.Id,
                EmployeeId = t.EmployeeId,
                FullName = t.FullName,
                Designation = t.Designation,
                DepartmentId = t.DepartmentId,
                DepartmentName = t.Department.DepartmentName,
                Phone = t.Phone,
                Email = t.Email,
                PersonalEmail = t.PersonalEmail,
                DateOfBirth = t.DateOfBirth,
                Gender = t.Gender,
                PermanentAddress = t.PermanentAddress,
                Qualification = t.Qualification,
                Specialization = t.Specialization,
                JoiningDate = t.JoiningDate,
                ProfilePhotoPath = t.ProfilePhotoPath,
                IsActive = t.IsActive
            })
            .ToListAsync();

        return Ok(teachers);
    }

    // GET: api/teachers/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<TeacherResponseDto>> GetTeacher(int id)
    {
        var teacher = await _context.Teachers
            .AsNoTracking()
            .Where(t => t.Id == id)
            .Select(t => new TeacherResponseDto
            {
                Id = t.Id,
                EmployeeId = t.EmployeeId,
                FullName = t.FullName,
                Designation = t.Designation,
                DepartmentId = t.DepartmentId,
                DepartmentName = t.Department.DepartmentName,
                Phone = t.Phone,
                Email = t.Email,
                PersonalEmail = t.PersonalEmail,
                DateOfBirth = t.DateOfBirth,
                Gender = t.Gender,
                PermanentAddress = t.PermanentAddress,
                Qualification = t.Qualification,
                Specialization = t.Specialization,
                JoiningDate = t.JoiningDate,
                ProfilePhotoPath = t.ProfilePhotoPath,
                IsActive = t.IsActive
            })
            .FirstOrDefaultAsync();


        if (teacher == null)
        {
            return NotFound(new
            {
                message = "Teacher not found."
            });
        }

        return Ok(teacher);
    }

    // POST: api/teachers
    // POST: api/teachers
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<TeacherResponseDto>> CreateTeacher(
        [FromBody] TeacherCreateRequestDto dto)
    {
        dto.EmployeeId = dto.EmployeeId.Trim();
        dto.FullName = dto.FullName.Trim();
        dto.PersonalEmail = dto.PersonalEmail.Trim();

        string collegeEmail = $"{dto.EmployeeId}@dit.edu.in";
        string normalizedEmail = collegeEmail.ToUpperInvariant();

        bool employeeExists = await _context.Teachers
            .AnyAsync(t => t.EmployeeId == dto.EmployeeId);

        if (employeeExists)
        {
            return Conflict(new { message = "Employee ID already exists." });
        }

        bool emailExists = await _context.UserAccounts
            .AnyAsync(u => u.NormalizedEmail == normalizedEmail);

        if (emailExists)
        {
            return Conflict(new
            {
                message = "An account with this college email already exists."
            });
        }

       var department = await _context.Departments
    .FirstOrDefaultAsync(d => d.DepartmentId == dto.DepartmentId);

if (department == null)
{
    return BadRequest(new { message = "Invalid Department ID." });
}

        string initialPassword = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(24)
        );

        var teacher = new Teacher
        {
            EmployeeId = dto.EmployeeId,
            FullName = dto.FullName,
            Designation = dto.Designation?.Trim(),
            DepartmentId = department.DepartmentId,
Department = department,
            Phone = dto.Phone?.Trim(),
            PersonalEmail = dto.PersonalEmail,
            DateOfBirth = dto.DateOfBirth,
            Gender = dto.Gender?.Trim(),
            PermanentAddress = dto.PermanentAddress?.Trim(),
            Qualification = dto.Qualification?.Trim(),
            Specialization = dto.Specialization?.Trim(),
            JoiningDate = dto.JoiningDate,
            Email = collegeEmail,
            IsActive = dto.IsActive
        };

        var userAccount = new UserAccount
        {
            LoginEmail = collegeEmail,
            NormalizedEmail = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(initialPassword),
            Role = "Teacher",
            Teacher = teacher,
            IsActive = dto.IsActive
        };

        string encryptedPayload = _credentialEmailProtector.Protect(
            new CredentialEmailPayload
            {
                RecipientName = teacher.FullName,
                CollegeEmail = collegeEmail,
                InitialPassword = initialPassword,
                AccountRole = "Teacher"
            }
        );

        var emailOutbox = new EmailOutbox
        {
            RecipientEmail = dto.PersonalEmail,
            EncryptedPayload = encryptedPayload,
            Status = "Pending",
            AttemptCount = 0,
            CreatedAtUtc = DateTime.UtcNow,
            NextAttemptAtUtc = DateTime.UtcNow
        };

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            _context.Teachers.Add(teacher);
            _context.UserAccounts.Add(userAccount);
            _context.EmailOutbox.Add(emailOutbox);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        var response = await _context.Teachers
            .AsNoTracking()
            .Where(t => t.Id == teacher.Id)
            .Select(t => new TeacherResponseDto
            {
                Id = t.Id,
                EmployeeId = t.EmployeeId,
                FullName = t.FullName,
                Designation = t.Designation,
                DepartmentId = t.DepartmentId,
                DepartmentName = t.Department.DepartmentName,
                Phone = t.Phone,
                Email = t.Email,
                PersonalEmail = t.PersonalEmail,
                DateOfBirth = t.DateOfBirth,
                Gender = t.Gender,
                PermanentAddress = t.PermanentAddress,
                Qualification = t.Qualification,
                Specialization = t.Specialization,
                JoiningDate = t.JoiningDate,
                ProfilePhotoPath = t.ProfilePhotoPath,
                IsActive = t.IsActive
            })
            .FirstAsync();

        return CreatedAtAction(
            nameof(GetTeacher),
            new { id = teacher.Id },
            response
        );
    }


    // PATCH: api/teachers/1/status
    // PATCH: api/teachers/1/status
    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateTeacherStatus(
        int id,
        [FromBody] TeacherStatusRequestDto dto)
    {
        var teacher = await _context.Teachers.FindAsync(id);

        if (teacher == null)
        {
            return NotFound(new
            {
                message = "Teacher not found."
            });
        }

        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.TeacherId == id);

        teacher.IsActive = dto.IsActive;

        if (userAccount != null)
        {
            userAccount.IsActive = dto.IsActive;
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = userAccount == null
                ? "Teacher status updated. No login account is linked to this teacher."
                : dto.IsActive
                    ? "Teacher activated successfully."
                    : "Teacher deactivated successfully.",
            teacherId = teacher.Id,
            isActive = teacher.IsActive,
            accountLinked = userAccount != null
        });
    }


    // PUT: api/teachers/1
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<ActionResult<TeacherResponseDto>> UpdateTeacher(
        int id,
        [FromBody] TeacherRequestDto dto)
    {
        var teacher = await _context.Teachers.FindAsync(id);

        if (teacher == null)
        {
            return NotFound(new { message = "Teacher not found." });
        }

        dto.EmployeeId = dto.EmployeeId.Trim();
        dto.FullName = dto.FullName.Trim();
        dto.PersonalEmail = dto.PersonalEmail.Trim();

        bool duplicateEmployeeId = await _context.Teachers
            .AnyAsync(t => t.EmployeeId == dto.EmployeeId && t.Id != id);

        if (duplicateEmployeeId)
        {
            return Conflict(new { message = "Employee ID already exists." });
        }

        bool departmentExists = await _context.Departments
            .AnyAsync(d => d.DepartmentId == dto.DepartmentId);

        if (!departmentExists)
        {
            return BadRequest(new { message = "Invalid Department ID." });
        }

        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.TeacherId == id);

        if (userAccount == null)
        {
            return Conflict(new { message = "Teacher login account not found." });
        }

        string collegeEmail = $"{dto.EmployeeId}@dit.edu.in";
        string normalizedEmail = collegeEmail.ToUpperInvariant();

        bool duplicateEmail = await _context.UserAccounts
            .AnyAsync(u =>
                u.NormalizedEmail == normalizedEmail &&
                u.Id != userAccount.Id);

        if (duplicateEmail)
        {
            return Conflict(new
            {
                message = "An account with this college email already exists."
            });
        }

        teacher.EmployeeId = dto.EmployeeId;
        teacher.FullName = dto.FullName;
        teacher.Designation = dto.Designation?.Trim();
        teacher.DepartmentId = dto.DepartmentId;
        teacher.Phone = dto.Phone?.Trim();
        teacher.PersonalEmail = dto.PersonalEmail;
        teacher.DateOfBirth = dto.DateOfBirth;
        teacher.Gender = dto.Gender?.Trim();
        teacher.PermanentAddress = dto.PermanentAddress?.Trim();
        teacher.Qualification = dto.Qualification?.Trim();
        teacher.Specialization = dto.Specialization?.Trim();
        teacher.JoiningDate = dto.JoiningDate;
        teacher.Email = collegeEmail;
        teacher.IsActive = dto.IsActive;

        userAccount.LoginEmail = collegeEmail;
        userAccount.NormalizedEmail = normalizedEmail;
        userAccount.IsActive = dto.IsActive;

        await _context.SaveChangesAsync();

        var response = await _context.Teachers
            .AsNoTracking()
            .Where(t => t.Id == id)
            .Select(t => new TeacherResponseDto
            {
                Id = t.Id,
                EmployeeId = t.EmployeeId,
                FullName = t.FullName,
                Designation = t.Designation,
                DepartmentId = t.DepartmentId,
                DepartmentName = t.Department.DepartmentName,
                Phone = t.Phone,
                Email = t.Email,
                PersonalEmail = t.PersonalEmail,
                IsActive = t.IsActive
            })
            .FirstAsync();

        return Ok(response);
    }

    // DELETE: api/teachers/1
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteTeacher(int id)
    {
        var teacher = await _context.Teachers.FindAsync(id);

        if (teacher == null)
        {
            return NotFound(new
            {
                message = "Teacher not found."
            });
        }

        bool hasAssignments = await _context.ClassAssignments
            .AnyAsync(a => a.TeacherId == id);

        if (hasAssignments)
        {
            return Conflict(new
            {
                message = "Cannot delete teacher because class assignments exist. Deactivate the teacher instead."
            });
        }

        bool hasAccount = await _context.UserAccounts
            .AnyAsync(u => u.TeacherId == id);

        if (hasAccount)
        {
            return Conflict(new
            {
                message = "Cannot delete teacher because a login account exists. Deactivate the teacher instead."
            });
        }

        _context.Teachers.Remove(teacher);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Teacher deleted successfully."
        });
    }
}
