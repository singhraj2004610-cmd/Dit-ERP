using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class CourseAssessmentComponent
{
    public int Id { get; set; }

    public int CourseAssessmentSchemeId { get; set; }
    public CourseAssessmentScheme CourseAssessmentScheme { get; set; } = null!;

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    public decimal ConductedMarks { get; set; }

    public decimal Weightage { get; set; }

    public int DisplayOrder { get; set; }

    public ICollection<Assessment> Assessments { get; set; }
        = new List<Assessment>();
}
