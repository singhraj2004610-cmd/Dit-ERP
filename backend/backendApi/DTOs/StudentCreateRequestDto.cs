using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentCreateRequestDto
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