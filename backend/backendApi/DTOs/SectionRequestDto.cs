
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class SectionRequestDto
{
    [Required]
    [MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int DepartmentId { get; set; }

    public bool IsActive { get; set; } = true;
}

public class SectionResponseDto
{
    public int Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public int StudentCount { get; set; }

    public int ClassAssignmentCount { get; set; }

    public bool IsActive { get; set; }
}
