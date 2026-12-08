
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs.AdmissionBatches;

public class AdmissionBatchRequestDto : IValidatableObject
{
    [Required]
    [MaxLength(30)]
    public string Name { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int ProgramId { get; set; }

    [Range(1, int.MaxValue)]
    public int CurriculumId { get; set; }

    [Range(2000, 2100)]
    public int AdmissionYear { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly? ExpectedGraduationDate { get; set; }

    public bool IsActive { get; set; } = true;

    public IEnumerable<ValidationResult> Validate(
        ValidationContext validationContext)
    {
        if (StartDate == default)
        {
            yield return new ValidationResult(
                "Start date is required.",
                new[] { nameof(StartDate) });
        }

        if (ExpectedGraduationDate.HasValue &&
            ExpectedGraduationDate.Value < StartDate)
        {
            yield return new ValidationResult(
                "Expected graduation date cannot be before the start date.",
                new[] { nameof(ExpectedGraduationDate) });
        }
    }
}
