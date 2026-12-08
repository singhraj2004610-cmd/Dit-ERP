using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs.Programs;

public class ProgramRequestDto
{
    [Required]
    [MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int DepartmentId { get; set; }

    [Range(1, 10)]
    public int DurationYears { get; set; }

    public bool IsActive { get; set; } = true;
}