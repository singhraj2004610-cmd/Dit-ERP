namespace backendApi.DTOs;

public class DepartmentResponseDto
{
    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public string DepartmentCode { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int? HODTeacherId { get; set; }

    public string? HODTeacherName { get; set; }

    public int TeacherCount { get; set; }

    public int CourseCount { get; set; }

    public bool IsActive { get; set; }
}