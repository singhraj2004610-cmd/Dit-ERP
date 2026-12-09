
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Assessment
{
    public int Id { get; set; }

    public int ClassAssignmentId { get; set; }
    public ClassAssignment ClassAssignment { get; set; } = null!;

    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;

    public decimal MaximumMarks { get; set; }

    public int? CourseAssessmentComponentId { get; set; }
    public CourseAssessmentComponent? CourseAssessmentComponent { get; set; }

    public ICollection<Mark> Marks { get; set; }
        = new List<Mark>();
}
