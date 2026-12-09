
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentCreateRequestDto
{
    // Student identifiers
    [Required, MaxLength(30)]
    public string SapId { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string AdmissionNumber { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string RollNumber { get; set; } = string.Empty;

    // Personal information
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

    // Admission information
    [Required]
    public DateOnly? AdmissionDate { get; set; }

    [Required, Range(1, int.MaxValue)]
    public int AdmissionBatchId { get; set; }

    [Required, Range(1, int.MaxValue)]
    public int SectionId { get; set; }


    // Previous qualifying education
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
