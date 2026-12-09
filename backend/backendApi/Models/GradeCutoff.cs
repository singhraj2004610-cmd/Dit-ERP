using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class GradeCutoff
{
    public int Id { get; set; }

    public int CourseAssessmentSchemeId { get; set; }
    public CourseAssessmentScheme CourseAssessmentScheme { get; set; } = null!;

    public decimal MinimumPercentage { get; set; }

    public decimal MaximumPercentage { get; set; }

    [Required, MaxLength(5)]
    public string Grade { get; set; } = string.Empty;

    public decimal GradePoint { get; set; }
}
