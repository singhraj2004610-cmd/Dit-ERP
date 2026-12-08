
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs.Curricula;

public class CurriculumRequestDto : IValidatableObject
{
    [Required]
    [MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string Version { get; set; } = string.Empty;

    [Range(1, int.MaxValue)]
    public int ProgramId { get; set; }

    public DateOnly EffectiveFrom { get; set; }

    public bool IsActive { get; set; } = true;

    public IEnumerable<ValidationResult> Validate(
        ValidationContext validationContext)
    {
        if (EffectiveFrom == default)
        {
            yield return new ValidationResult(
                "Effective date is required.",
                new[] { nameof(EffectiveFrom) });
        }
    }
}
