
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentRequestDto
{
    [Required]
    [MaxLength(30)]
    public string SapId { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string RollNumber { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string PersonalEmail { get; set; } = string.Empty;

    [Required]
    [Range(1, int.MaxValue)]
    public int SectionId { get; set; }
}

public class StudentResponseDto
{
    public int Id { get; set; }

    public string SapId { get; set; } = string.Empty;

    public string RollNumber { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string? Email { get; set; }

    public string? PersonalEmail { get; set; }

    public int SectionId { get; set; }

    public string SectionCode { get; set; } = string.Empty;

    public string Status { get; set; } = "Active";
}
