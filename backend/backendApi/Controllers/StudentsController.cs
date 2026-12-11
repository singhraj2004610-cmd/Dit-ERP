using System.Security.Claims;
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

    private static StudentResponseDto MapStudent(Student s)
    {
        return new StudentResponseDto
        {
            Id = s.Id,
            SapId = s.SapId,
            AdmissionNumber = s.AdmissionNumber,
            RollNumber = s.RollNumber,
            FullName = s.FullName,
            FatherName = s.FatherName,
            DateOfBirth = s.DateOfBirth,
            Gender = s.Gender,
            PersonalEmail = s.PersonalEmail,
            MobileNumber = s.MobileNumber,
            PermanentAddress = s.PermanentAddress,
            ProfilePhotoPath = s.ProfilePhotoPath,
            Email = s.Email,
            AdmissionDate = s.AdmissionDate,
            AdmissionBatchId = s.AdmissionBatchId,
            AdmissionBatchName = s.AdmissionBatch?.Name,
            ProgramName = s.AdmissionBatch?.Program?.Name,
            ProgramCode = s.AdmissionBatch?.Program?.Code,
AdmissionYear = s.AdmissionBatch?.AdmissionYear,
DepartmentName = s.AdmissionBatch?.Program?.Department?.DepartmentName,
            SpecializationId = s.SpecializationId,
            SpecializationCode = s.Specialization?.Code,
            SpecializationName = s.Specialization?.Name,
            SectionId = s.SectionId,
            SectionCode = s.Section?.Code,
            CurrentSemester = s.CurrentSemester,
            PreviousQualification = s.PreviousQualification,
            PreviousInstitution = s.PreviousInstitution,
            PreviousBoardUniversity = s.PreviousBoardUniversity,
            PreviousEducationScore = s.PreviousEducationScore,
            PreviousEducationScoreType = s.PreviousEducationScoreType,
            Status = s.Status
        };
    }

    // GET: api/Students/me
[Authorize(Roles = "Student")]
[HttpGet("me")]
public async Task<ActionResult<StudentResponseDto>> GetMyProfile()
{
    var studentIdClaim = User.FindFirstValue("StudentId");

    if (!int.TryParse(studentIdClaim, out var studentId))
    {
        return Unauthorized(new
        {
            message = "Student ID is missing from the login token."
        });
    }

    var student = await _context.Students
        .AsNoTracking()
        .Include(s => s.Section)
            .Include(s => s.Specialization)
       .Include(s => s.AdmissionBatch)
    .ThenInclude(b => b!.Program)
        .ThenInclude(p => p.Department)
        .FirstOrDefaultAsync(s => s.Id == studentId);

    if (student == null)
    {
        return NotFound(new
        {
            message = "Student profile not found."
        });
    }

    return Ok(MapStudent(student));
}

    // GET: api/Students
    [HttpGet]
    public async Task<ActionResult<IEnumerable<StudentResponseDto>>> GetStudents()
    {
        var students = await _context.Students
            .AsNoTracking()
            .Include(s => s.Section)
            .Include(s => s.Specialization)
            .Include(s => s.AdmissionBatch)
            .ToListAsync();

        return Ok(students.Select(MapStudent));
    }

    // GET: api/Students/5
    [HttpGet("{id:int}")]
    public async Task<ActionResult<StudentResponseDto>> GetStudent(int id)
    {
        var student = await _context.Students
            .AsNoTracking()
            .Include(s => s.Section)
            .Include(s => s.Specialization)
            .Include(s => s.AdmissionBatch)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (student == null)
        {
            return NotFound(new
            {
                message = "Student not found."
            });
        }

        return Ok(MapStudent(student));
    }

    // GET: api/Students/section/1
    [HttpGet("section/{sectionId:int}")]
    public async Task<ActionResult<IEnumerable<StudentResponseDto>>> GetStudentsBySection(
        int sectionId)
    {
        var sectionExists = await _context.Sections
            .AnyAsync(s => s.Id == sectionId);

        if (!sectionExists)
        {
            return NotFound(new
            {
                message = "Section not found."
            });
        }

        var students = await _context.Students
            .AsNoTracking()
            .Include(s => s.Section)
            .Include(s => s.Specialization)
            .Include(s => s.AdmissionBatch)
            .Where(s => s.SectionId == sectionId)
            .ToListAsync();

        return Ok(students.Select(MapStudent));
    }

        // GET: api/Students/my-classes
    // Returns active students from sections assigned to the logged-in teacher.
    [Authorize(Roles = "Teacher")]
    [HttpGet("my-classes")]
    public async Task<ActionResult<IEnumerable<StudentResponseDto>>> GetMyClassStudents()
    {
        var teacherIdClaim = User.FindFirstValue("TeacherId");

        if (!int.TryParse(teacherIdClaim, out var teacherId))
        {
            return Unauthorized(new
            {
                message = "Teacher identity not found in authentication token."
            });
        }

        var sectionIds = await _context.ClassAssignments
            .Where(a => a.TeacherId == teacherId && a.Section.IsActive)
            .Select(a => a.SectionId)
            .Distinct()
            .ToListAsync();

        if (sectionIds.Count == 0)
        {
            return Ok(new List<StudentResponseDto>());
        }

        var students = await _context.Students
            .AsNoTracking()
            .Include(s => s.Section)
            .Include(s => s.Specialization)
            .Include(s => s.AdmissionBatch)
                .ThenInclude(b => b!.Program)
                    .ThenInclude(p => p.Department)
            .Where(s =>
                sectionIds.Contains(s.SectionId) &&
                s.Status == "Active")
            .OrderBy(s => s.RollNumber)
            .ToListAsync();

        return Ok(students.Select(MapStudent));
    }

    // POST: api/Students
    [Authorize(Roles = "Admin")]
    [HttpPost]
    public async Task<ActionResult<StudentResponseDto>> CreateStudent(
        StudentCreateRequestDto dto)
    {
        // Trim input
        dto.SapId = dto.SapId.Trim();
        dto.AdmissionNumber = dto.AdmissionNumber.Trim();
        dto.RollNumber = dto.RollNumber.Trim();
        dto.FullName = dto.FullName.Trim();
        dto.FatherName = dto.FatherName?.Trim();
        dto.Gender = dto.Gender.Trim();
        dto.PersonalEmail = dto.PersonalEmail.Trim();
        dto.MobileNumber = dto.MobileNumber.Trim();
        dto.PermanentAddress = dto.PermanentAddress.Trim();

        dto.PreviousQualification = dto.PreviousQualification?.Trim();
        dto.PreviousInstitution = dto.PreviousInstitution?.Trim();
        dto.PreviousBoardUniversity = dto.PreviousBoardUniversity?.Trim();
        dto.PreviousEducationScoreType =
            dto.PreviousEducationScoreType?.Trim();

        // Check SAP ID
        bool sapIdExists = await _context.Students
            .AnyAsync(s => s.SapId == dto.SapId);

        if (sapIdExists)
        {
            return Conflict(new
            {
                message = "SAP ID already exists."
            });
        }

        // Check Admission Number
        bool admissionNumberExists = await _context.Students
            .AnyAsync(s => s.AdmissionNumber == dto.AdmissionNumber);

        if (admissionNumberExists)
        {
            return Conflict(new
            {
                message = "Admission number already exists."
            });
        }

        // Check Roll Number
        bool rollNumberExists = await _context.Students
            .AnyAsync(s => s.RollNumber == dto.RollNumber);

        if (rollNumberExists)
        {
            return Conflict(new
            {
                message = "Roll number already exists."
            });
        }

        // Validate Admission Batch and its Program department
        var admissionBatch = await _context.AdmissionBatches
            .Where(b => b.Id == dto.AdmissionBatchId)
            .Select(b => new
            {
                b.Id,
                b.Name,
                b.IsActive,
                DepartmentId = b.Program.DepartmentId
            })
            .FirstOrDefaultAsync();

        if (admissionBatch == null || !admissionBatch.IsActive)
        {
            return BadRequest(new
            {
                message = "Invalid or inactive Admission Batch."
            });
        }

        // Validate Section and department relationship
        var section = await _context.Sections
            .Where(s => s.Id == dto.SectionId)
            .Select(s => new
            {
                s.Id,
                s.Code,
                s.DepartmentId,
                s.IsActive
            })
            .FirstOrDefaultAsync();

        if (section == null || !section.IsActive)
        {
            return BadRequest(new
            {
                message = "Invalid or inactive Section."
            });
        }

        if (section.DepartmentId != admissionBatch.DepartmentId)
        {
            return BadRequest(new
            {
                message = "The selected Section does not belong to the department of the selected Admission Batch's Program."
            });
        }

        // Generate college email
        string collegeEmail = $"{dto.SapId}@dit.edu.in";
        string normalizedEmail = collegeEmail.ToUpperInvariant();

        bool emailExists = await _context.UserAccounts
            .AnyAsync(u => u.NormalizedEmail == normalizedEmail);

        if (emailExists)
        {
            return Conflict(new
            {
                message = "An account with this college email already exists."
            });
        }

        // Generate initial password
        string initialPassword = Convert.ToBase64String(
            RandomNumberGenerator.GetBytes(24));

        // Create student record
        var student = new Student
        {
            SapId = dto.SapId,
            AdmissionNumber = dto.AdmissionNumber,
            RollNumber = dto.RollNumber,
           FullName = dto.FullName,
FatherName = dto.FatherName,
DateOfBirth = dto.DateOfBirth,
            Gender = dto.Gender,
            PersonalEmail = dto.PersonalEmail,
            MobileNumber = dto.MobileNumber,
            PermanentAddress = dto.PermanentAddress,
            Email = collegeEmail,
            AdmissionDate = dto.AdmissionDate,
            AdmissionBatchId = dto.AdmissionBatchId,
            SectionId = dto.SectionId,
            PreviousQualification = dto.PreviousQualification,
            PreviousInstitution = dto.PreviousInstitution,
            PreviousBoardUniversity = dto.PreviousBoardUniversity,
            PreviousEducationScore = dto.PreviousEducationScore,
            PreviousEducationScoreType = dto.PreviousEducationScoreType,
            Status = "Active"
        };

        // Create linked login account
        var userAccount = new UserAccount
        {
            LoginEmail = collegeEmail,
            NormalizedEmail = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(initialPassword),
            Role = "Student",
            Student = student,
            IsActive = true
        };

        // Protect credentials for email delivery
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

        // Save student, account and email together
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

        var response = MapStudent(student);
        response.SectionCode = section.Code;
        response.AdmissionBatchName = admissionBatch.Name;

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
        var student = await _context.Students
            .FirstOrDefaultAsync(s => s.Id == id);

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

        // Trim input
        dto.SapId = dto.SapId.Trim();
        dto.AdmissionNumber = dto.AdmissionNumber.Trim();
        dto.RollNumber = dto.RollNumber.Trim();
       dto.FullName = dto.FullName.Trim();
dto.FatherName = dto.FatherName?.Trim();
dto.Gender = dto.Gender.Trim();
        dto.PersonalEmail = dto.PersonalEmail.Trim();
        dto.MobileNumber = dto.MobileNumber.Trim();
        dto.PermanentAddress = dto.PermanentAddress.Trim();

        dto.PreviousQualification = dto.PreviousQualification?.Trim();
        dto.PreviousInstitution = dto.PreviousInstitution?.Trim();
        dto.PreviousBoardUniversity = dto.PreviousBoardUniversity?.Trim();
        dto.PreviousEducationScoreType =
            dto.PreviousEducationScoreType?.Trim();

        // Check duplicate SAP ID
        bool duplicateSapId = await _context.Students
            .AnyAsync(s => s.SapId == dto.SapId && s.Id != id);

        if (duplicateSapId)
        {
            return Conflict(new
            {
                message = "SAP ID already exists."
            });
        }

        // Check duplicate Admission Number
        bool duplicateAdmissionNumber = await _context.Students
            .AnyAsync(s =>
                s.AdmissionNumber == dto.AdmissionNumber &&
                s.Id != id);

        if (duplicateAdmissionNumber)
        {
            return Conflict(new
            {
                message = "Admission number already exists."
            });
        }

        // Check duplicate Roll Number
        bool duplicateRollNumber = await _context.Students
            .AnyAsync(s => s.RollNumber == dto.RollNumber && s.Id != id);

        if (duplicateRollNumber)
        {
            return Conflict(new
            {
                message = "Roll number already exists."
            });
        }

        // Validate Admission Batch
        var admissionBatch = await _context.AdmissionBatches
            .Where(b => b.Id == dto.AdmissionBatchId)
            .Select(b => new
            {
                b.Id,
                b.IsActive,
                DepartmentId = b.Program.DepartmentId
            })
            .FirstOrDefaultAsync();

        if (admissionBatch == null || !admissionBatch.IsActive)
        {
            return BadRequest(new
            {
                message = "Invalid or inactive Admission Batch."
            });
        }

        // Validate Section
        var section = await _context.Sections
            .Where(s => s.Id == dto.SectionId)
            .Select(s => new
            {
                s.Id,
                s.DepartmentId,
                s.IsActive
            })
            .FirstOrDefaultAsync();

        if (section == null || !section.IsActive)
        {
            return BadRequest(new
            {
                message = "Invalid or inactive Section."
            });
        }

        if (section.DepartmentId != admissionBatch.DepartmentId)
        {
            return BadRequest(new
            {
                message = "The selected Section does not belong to the department of the selected Admission Batch's Program."
            });
        }

        // Find linked login account
        var userAccount = await _context.UserAccounts
            .FirstOrDefaultAsync(u => u.StudentId == id);

        if (userAccount == null)
        {
            return Conflict(new
            {
                message = "Student login account not found."
            });
        }

        // Update college email if SAP ID changes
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

        // Update student details
        student.SapId = dto.SapId;
        student.AdmissionNumber = dto.AdmissionNumber;
       student.RollNumber = dto.RollNumber;
student.FullName = dto.FullName;
student.FatherName = dto.FatherName;
student.DateOfBirth = dto.DateOfBirth;
        student.Gender = dto.Gender;
        student.PersonalEmail = dto.PersonalEmail;
        student.MobileNumber = dto.MobileNumber;
        student.PermanentAddress = dto.PermanentAddress;
        student.Email = collegeEmail;
        student.AdmissionDate = dto.AdmissionDate;
        student.AdmissionBatchId = dto.AdmissionBatchId;
        student.SectionId = dto.SectionId;
        student.PreviousQualification = dto.PreviousQualification;
        student.PreviousInstitution = dto.PreviousInstitution;
        student.PreviousBoardUniversity = dto.PreviousBoardUniversity;
        student.PreviousEducationScore = dto.PreviousEducationScore;
        student.PreviousEducationScoreType = dto.PreviousEducationScoreType;

        // Update linked login email
        userAccount.LoginEmail = collegeEmail;
        userAccount.NormalizedEmail = normalizedEmail;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Student updated successfully."
        });
    }

    // PATCH: api/Students/5/semester
    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}/semester")]
    public async Task<IActionResult> UpdateStudentSemester(
        int id,
        StudentSemesterUpdateDto dto)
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

        if (student.Status != "Active")
        {
            return Conflict(new
            {
                message = "Cannot update the semester of an inactive student."
            });
        }

        student.CurrentSemester = dto.CurrentSemester;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Student semester updated successfully.",
            studentId = student.Id,
            currentSemester = student.CurrentSemester
        });
    }

    // PATCH: api/Students/5/specialization
    [Authorize(Roles = "Admin")]
    [HttpPatch("{id:int}/specialization")]
    public async Task<IActionResult> UpdateStudentSpecialization(
        int id,
        StudentSpecializationUpdateDto dto)
    {
        var student = await _context.Students
            .Include(s => s.AdmissionBatch)
            .FirstOrDefaultAsync(s => s.Id == id);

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
                message = "Cannot assign a specialization to an inactive student."
            });
        }

        if (student.CurrentSemester < 5)
        {
            return BadRequest(new
            {
                message = "Specialization can only be assigned from Semester 5 onward."
            });
        }

        if (student.AdmissionBatch == null)
        {
            return BadRequest(new
            {
                message = "The student does not have a valid admission batch."
            });
        }

        var specialization = await _context.Specializations
            .FirstOrDefaultAsync(s =>
                s.Id == dto.SpecializationId &&
                s.IsActive &&
                s.ProgramId == student.AdmissionBatch.ProgramId);

        if (specialization == null)
        {
            return BadRequest(new
            {
                message = "The selected specialization is invalid, inactive, or does not belong to the student's program."
            });
        }

        student.SpecializationId = specialization.Id;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Student specialization assigned successfully.",
            studentId = student.Id,
            specializationId = specialization.Id,
            specializationCode = specialization.Code,
            specializationName = specialization.Name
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
