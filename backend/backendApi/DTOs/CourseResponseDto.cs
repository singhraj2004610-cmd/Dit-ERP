namespace backendApi.DTOs;

public class CourseResponseDto
{
    public int Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;

    public int Semester { get; set; }

    public int Credits { get; set; }

    public int DepartmentId { get; set; }

    public string? DepartmentName { get; set; }
}