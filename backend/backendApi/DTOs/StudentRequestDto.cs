
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentRequestDto
{
    [Required, MaxLength(30)]
    public string SapId { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string AdmissionNumber { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string RollNumber { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? FatherName { get; set; }

    [Required]
    public DateOnly? DateOfBirth { get; set; }

    [Required, MaxLength(20)]
    public string Gender { get; set; } = string.Empty;

    [Required, EmailAddress, MaxLength(150)]
    public string PersonalEmail { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string MobileNumber { get; set; } = string.Empty;

    [Required, MaxLength(500)]
    public string PermanentAddress { get; set; } = string.Empty;

    [Required]
    public DateOnly? AdmissionDate { get; set; }

    [Required, Range(1, int.MaxValue)]
    public int AdmissionBatchId { get; set; }

    [Required, Range(1, int.MaxValue)]
    public int SectionId { get; set; }

    public int? SpecializationId { get; set; }

    [MaxLength(100)]
    public string? PreviousQualification { get; set; }

    [MaxLength(150)]
    public string? PreviousInstitution { get; set; }

    [MaxLength(150)]
    public string? PreviousBoardUniversity { get; set; }

    [Range(typeof(decimal), "0", "100")]
    public decimal? PreviousEducationScore { get; set; }

    [MaxLength(20)]
    public string? PreviousEducationScoreType { get; set; }
}

public class StudentResponseDto
{
    public int Id { get; set; }

    public string? SapId { get; set; }

    public string? AdmissionNumber { get; set; }

    public string RollNumber { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? FatherName { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    public string? Gender { get; set; }

    public string? PersonalEmail { get; set; }

    public string? MobileNumber { get; set; }

    public string? PermanentAddress { get; set; }

    public string? ProfilePhotoPath { get; set; }

    public string? Email { get; set; }

    public DateOnly? AdmissionDate { get; set; }

    public int? AdmissionBatchId { get; set; }

    public string? AdmissionBatchName { get; set; }
    public string? ProgramName { get; set; }
    public string? ProgramCode { get; set; }
public int? AdmissionYear { get; set; }
    public string? DepartmentName { get; set; }

    public int? SpecializationId { get; set; }
    public string? SpecializationCode { get; set; }
    public string? SpecializationName { get; set; }

    public int SectionId { get; set; }

    public string? SectionCode { get; set; }

    public int CurrentSemester { get; set; }

    public string? PreviousQualification { get; set; }

    public string? PreviousInstitution { get; set; }

    public string? PreviousBoardUniversity { get; set; }

    public decimal? PreviousEducationScore { get; set; }

    public string? PreviousEducationScoreType { get; set; }

    public string Status { get; set; } = "Active";
}
