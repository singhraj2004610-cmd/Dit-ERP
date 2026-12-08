namespace backendApi.DTOs.AcademicTerms;

public class AcademicTermResponseDto
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string TermType { get; set; } = string.Empty;

    public int AcademicYearId { get; set; }

    public string AcademicYearName { get; set; } = string.Empty;

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public bool IsCurrent { get; set; }

    public bool IsActive { get; set; }

    public int ClassAssignmentCount { get; set; }
}