
namespace backendApi.DTOs.Curricula;

public class CurriculumResponseDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Version { get; set; } = string.Empty;

    public int ProgramId { get; set; }

    public string ProgramName { get; set; } = string.Empty;

    public DateOnly EffectiveFrom { get; set; }

    public bool IsActive { get; set; }

    public int CourseCount { get; set; }

    public int AdmissionBatchCount { get; set; }
}
