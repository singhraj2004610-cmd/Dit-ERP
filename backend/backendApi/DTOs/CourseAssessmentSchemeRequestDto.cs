using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class CourseAssessmentSchemeRequestDto
{
    [Range(1, int.MaxValue)]
    public int CourseId { get; set; }

    [Range(1, int.MaxValue)]
    public int AcademicTermId { get; set; }

    public List<CourseAssessmentComponentRequestDto> Components { get; set; }
        = new();

    public List<GradeCutoffRequestDto> GradeCutoffs { get; set; }
        = new();
}

public class CourseAssessmentComponentRequestDto
{
    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Range(typeof(decimal), "0.01", "999999")]
    public decimal ConductedMarks { get; set; }

    [Range(typeof(decimal), "0.01", "100")]
    public decimal Weightage { get; set; }

    [Range(0, 1000)]
    public int DisplayOrder { get; set; }
}

public class GradeCutoffRequestDto
{
    [Range(typeof(decimal), "0", "100")]
    public decimal MinimumPercentage { get; set; }

    [Range(typeof(decimal), "0", "100")]
    public decimal MaximumPercentage { get; set; }

    [Required, MaxLength(5)]
    public string Grade { get; set; } = string.Empty;

    [Range(typeof(decimal), "0", "10")]
    public decimal GradePoint { get; set; }
}
