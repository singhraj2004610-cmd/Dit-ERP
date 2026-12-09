using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class AssessmentRequestDto
{
    [Range(1, int.MaxValue)]
    public int ClassAssignmentId { get; set; }

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    [Range(typeof(decimal), "0.01", "999999999")]
    public decimal MaximumMarks { get; set; }

    public int? CourseAssessmentComponentId { get; set; }
}
