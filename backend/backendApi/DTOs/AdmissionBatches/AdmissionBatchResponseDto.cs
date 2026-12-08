
namespace backendApi.DTOs.AdmissionBatches;

public class AdmissionBatchResponseDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public int ProgramId { get; set; }

    public string ProgramName { get; set; } = string.Empty;

    public int CurriculumId { get; set; }

    public string CurriculumName { get; set; } = string.Empty;

    public int AdmissionYear { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly? ExpectedGraduationDate { get; set; }

    public bool IsActive { get; set; }

    public int StudentCount { get; set; }
}
