
namespace backendApi.Models;

public class CurriculumCourse
{
    public int Id { get; set; }

    public int CurriculumId { get; set; }

    public Curriculum Curriculum { get; set; } = null!;

    public int CourseId { get; set; }

    public Course Course { get; set; } = null!;

    public int SemesterNumber { get; set; }

    [System.ComponentModel.DataAnnotations.MaxLength(100)]
    public string? BucketName { get; set; }

    public int? SpecializationId { get; set; }

    public Specialization? Specialization { get; set; }

    public bool IsMandatory { get; set; } = true;
}
