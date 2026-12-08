namespace backendApi.DTOs.Programs;

public class ProgramResponseDto
{
    public int Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public int DurationYears { get; set; }

    public bool IsActive { get; set; }
}