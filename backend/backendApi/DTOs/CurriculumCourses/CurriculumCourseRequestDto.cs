using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs.CurriculumCourses;

public class CurriculumCourseRequestDto
{
    [Range(1, int.MaxValue)]
    public int CourseId { get; set; }

    [Range(1, 8)]
    public int SemesterNumber { get; set; }

    [MaxLength(100)]
    public string? BucketName { get; set; }

    public int? SpecializationId { get; set; }

    public bool IsMandatory { get; set; } = true;
}
