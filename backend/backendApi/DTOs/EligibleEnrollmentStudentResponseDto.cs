namespace backendApi.DTOs;

public class EligibleEnrollmentStudentResponseDto
{
    public int Id { get; set; }
    public string RollNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public int SectionId { get; set; }
    public string SectionCode { get; set; } = string.Empty;
}
