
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
public class StudentsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;
    private readonly CredentialEmailProtector _credentialEmailProtector;

    public StudentsController(
        CollegeERPDbContext context,
        CredentialEmailProtector credentialEmailProtector)
    {
        _context = context;
        _credentialEmailProtector = credentialEmailProtector;
    }

    // GET: api/Students
    [HttpGet]
    public async Task<ActionResult<IEnumerable<StudentResponseDto>>> GetStudents()
    {
        var students = await _context.Students
            .AsNoTracking()
            .Select(s => new StudentResponseDto
            {
                Id = s.Id,
                SapId = s.SapId ?? string.Empty,
                RollNumber = s.RollNumber,
                FullName = s.FullName,
                Email = s.Email,
                PersonalEmail = s.PersonalEmail,
                SectionId = s.SectionId,
                SectionCode = s.Section.Code,
                Status = s.Status
            })
            .ToListAsync();

        return Ok(students);
    }

    // GET: api/Students/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<StudentResponseDto>> GetStudent(int id)
    {
        var student = await _context.Students
            .AsNoTracking()
            .Where(s => s.Id == id)
            .Select(s => new StudentResponseDto
            {
                Id = s.Id,
                SapId = s.SapId ?? string.Empty,
                RollNumber = s.RollNumber,
                FullName = s.FullName,
                Email = s.Email,
                PersonalEmail = s.PersonalEmail,
                SectionId = s.SectionId,
                SectionCode = s.Section.Code,
                Status = s.Status
            })
            .FirstOrDefaultAsync();

        if (student == null)
            return NotFound(new { message = "Student not found." });

        return Ok(student);
    }

    // GET: api/Students/section/1
    [HttpGet("section/{sectionId:int}")]
    public async Task<ActionResult<IEnumerable<StudentResponseDto>>> GetStudentsBySection(
        int sectionId)
    {
        var sectionExists = await _context.Sections
            .AnyAsync(s => s.Id == sectionId);

        if (!sectionExists)
            return NotFound(new { message = "Section not found." });

        var students = await _context.Students
            .AsNoTracking()
            .Where(s => s.SectionId == sectionId)
            .Select(s => new StudentResponseDto
            {
                Id = s.Id,
                SapId = s.SapId ?? string.Empty,
                RollNumber = s.RollNumber,
                FullName = s.FullName,
                Email = s.Email,
                PersonalEmail = s.PersonalEmail,
                SectionId = s.SectionId,
                SectionCode = s.Section.Code,
                Status = s.Status
            })
            .ToListAsync();

        return Ok(students);
    }

    // POST: api/Students
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<StudentResponseDto>> CreateStudent(
        StudentCreateRequestDto dto)
    {
        dto.SapId = dto.SapId.Trim();
        dto.RollNumber = dto.RollNumber.Trim();
        dto.FullName = dto.FullName.Trim();
        dto.PersonalEmail = dto.PersonalEmail.Trim();

        string collegeEmail = $"{dto.SapId}@dit.edu.in";
        string normalizedEmail = collegeEmail.ToUpperInvariant();

        bool sapIdExists = await _context.Students
            .AnyAsync(s => s.SapId == dto.SapId);

        if (sapIdExists)
        {
            return Conflict(new
            {
                message = "SAP ID already exists."
            });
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

        bool rollNumberExists = await _context.Students
            .AnyAsync(s => s.RollNumber == dto.RollNumber);

        if (rollNumberExists)
        {
            return Conflict(new
            {
                message = "Roll number already exists."
            });
        }

        bool sectionExists = await _context.Sections
            .AnyAsync(s => s.Id == dto.SectionId);

        if (!sectionExists)
        {
            return BadRequest(new
            {
                message = "Invalid Section ID."
            });
        }

        string initialPassword = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(24));

        var student = new Student
        {
            SapId = dto.SapId,
            RollNumber = dto.RollNumber,
            FullName = dto.FullName,
            PersonalEmail = dto.PersonalEmail,
            Email = collegeEmail,
            SectionId = dto.SectionId,
            Status = "Active"
        };

        var userAccount = new UserAccount
        {
            LoginEmail = collegeEmail,
            NormalizedEmail = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(initialPassword),
            Role = "Student",
            Student = student,
            IsActive = true
        };

        string encryptedPayload = _credentialEmailProtector.Protect(
            new CredentialEmailPayload
            {
                RecipientName = student.FullName,
                CollegeEmail = collegeEmail,
                InitialPassword = initialPassword,
                AccountRole = "Student"
            });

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
            _context.Students.Add(student);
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

        var response = new StudentResponseDto
        {
            Id = student.Id,
            SapId = student.SapId ?? string.Empty,
            RollNumber = student.RollNumber,
            FullName = student.FullName,
            Email = student.Email,
            PersonalEmail = student.PersonalEmail,
            SectionId = student.SectionId,
            SectionCode = await _context.Sections
                .Where(s => s.Id == student.SectionId)
                .Select(s => s.Code)
                .FirstAsync(),
            Status = student.Status
        };

        return CreatedAtAction(
            nameof(GetStudent),
            new { id = student.Id },
            response);
    }

    // PUT: api/Students/5
    [Authorize(Roles = "Admin")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateStudent(
        int id,
        StudentRequestDto dto)
    {
       var student = await _context.Students.FindAsync(id);

if (student == null)
{
    return NotFound(new
    {
        message = "Student not found."
    });
}

if (student.Status != "Active")
{
    return Conflict(new
    {
        message = "Cannot edit an inactive student. Reactivate the student first."
    });
}

        dto.SapId = dto.SapId.Trim();
        dto.RollNumber = dto.RollNumber.Trim();
        dto.FullName = dto.FullName.Trim();
        dto.PersonalEmail = dto.PersonalEmail.Trim();

        bool duplicateSapId = await _context.Students
            .AnyAsync(s => s.SapId == dto.SapId && s.Id != id);

        if (duplicateSapId)
        {
            return Conflict(new
            {
                message = "SAP ID already exists."
            });
        }

        bool duplicateRollNumber = await _context.Students
            .AnyAsync(s => s.RollNumber == dto.RollNumber && s.Id != id);

        if (duplicateRollNumber)
        {
            return Conflict(new
            {
                message = "Roll number already exists."
            });
        }

        bool sectionExists = await _context.Sections
            .AnyAsync(s => s.Id == dto.SectionId);

        if (!sectionExists)
        {
            return BadRequest(new
            {
                message = "Invalid Section ID."
            });
        }

        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.StudentId == id);

        if (userAccount == null)
        {
            return Conflict(new
            {
                message = "Student login account not found."
            });
        }

        string collegeEmail = $"{dto.SapId}@dit.edu.in";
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

        student.SapId = dto.SapId;
        student.RollNumber = dto.RollNumber;
        student.FullName = dto.FullName;
        student.PersonalEmail = dto.PersonalEmail;
        student.Email = collegeEmail;
        student.SectionId = dto.SectionId;

        userAccount.LoginEmail = collegeEmail;
        userAccount.NormalizedEmail = normalizedEmail;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Student updated successfully."
        });
    }

    // PATCH: api/Students/5/status
    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStudentStatus(
        int id,
        StudentStatusUpdateDto dto)
    {
        var student = await _context.Students
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student == null)
        {
            return NotFound(new
            {
                message = "Student not found."
            });
        }

        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.StudentId == id);

        if (userAccount == null)
        {
            return Conflict(new
            {
                message = "Student login account not found."
            });
        }

        student.Status = dto.Status;
        userAccount.IsActive = dto.Status == "Active";

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Student status updated successfully.",
            studentId = student.Id,
            status = student.Status,
            loginEnabled = userAccount.IsActive
        });
    }

    // DELETE: api/Students/5
    [Authorize(Roles = "Admin")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteStudent(int id)
    {
        var student = await _context.Students
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student == null)
        {
            return NotFound(new
            {
                message = "Student not found."
            });
        }

        bool hasAttendance = await _context.AttendanceRecords
            .AnyAsync(a => a.StudentId == id);

        bool hasMarks = await _context.Marks
            .AnyAsync(m => m.StudentId == id);

        bool hasNoticeReadHistory = await _context.NoticeReadStatuses
            .AnyAsync(r => r.StudentId == id);

        if (hasAttendance || hasMarks || hasNoticeReadHistory)
        {
            return Conflict(new
            {
                message = "Cannot permanently delete this student because academic or notice history exists. Change the student's status instead."
            });
        }

        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.StudentId == id);

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            if (userAccount != null)
            {
                _context.UserAccounts.Remove(userAccount);
            }

            _context.Students.Remove(student);

            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        return Ok(new
        {
            message = "Student and linked login account deleted successfully."
        });
    }
}
