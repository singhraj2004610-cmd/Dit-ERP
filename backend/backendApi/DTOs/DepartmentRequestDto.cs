using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class DepartmentRequestDto
{
    [Required]
    [MaxLength(150)]
    public string DepartmentName { get; set; } = string.Empty;

    [Required]
    [MaxLength(20)]
    public string DepartmentCode { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? Description { get; set; }

    public bool IsActive { get; set; } = true;
}