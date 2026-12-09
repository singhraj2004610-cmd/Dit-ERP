using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs.Specializations;

public class SpecializationRequestDto
{
    [Range(1, int.MaxValue)]
    public int ProgramId { get; set; }

    [Required, MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}
