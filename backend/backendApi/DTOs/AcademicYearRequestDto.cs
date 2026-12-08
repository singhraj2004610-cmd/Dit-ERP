
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class AcademicYearRequestDto
{
    [Required]
    [MaxLength(20)]
    public string Name { get; set; } = string.Empty;

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public bool IsCurrent { get; set; } = false;

    public bool IsActive { get; set; } = true;
}
