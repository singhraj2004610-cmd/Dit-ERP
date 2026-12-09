namespace backendApi.DTOs.CurriculumCourses;

public class CurriculumCourseResponseDto
{
    public int Id { get; set; }

    public int CurriculumId { get; set; }

    public int CourseId { get; set; }

    public string CourseCode { get; set; } = string.Empty;

    public string CourseName { get; set; } = string.Empty;

    public int Credits { get; set; }

    public int SemesterNumber { get; set; }

    public string? BucketName { get; set; }

    public int? SpecializationId { get; set; }

    public string? SpecializationName { get; set; }

    public bool IsMandatory { get; set; }
}
