using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs.AcademicTerms;

public class AcademicTermRequestDto
{
    [Required, MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string TermType { get; set; } = string.Empty;

    [Required]
    public int AcademicYearId { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public bool IsCurrent { get; set; } = false;

    public bool IsActive { get; set; } = true;
}