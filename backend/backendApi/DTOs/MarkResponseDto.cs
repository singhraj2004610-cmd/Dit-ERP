
namespace backendApi.DTOs;

public class MarkResponseDto
{
    public int Id { get; set; }

    public int AssessmentId { get; set; }
    public string AssessmentName { get; set; } = string.Empty;
    public decimal MaximumMarks { get; set; }

    public int StudentId { get; set; }
    public string RollNumber { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;

    public decimal ObtainedMarks { get; set; }
}
