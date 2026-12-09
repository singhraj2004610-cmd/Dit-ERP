using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class CourseAssessmentScheme
{
    public int Id { get; set; }

    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    public int AcademicTermId { get; set; }
    public AcademicTerm AcademicTerm { get; set; } = null!;

    public bool IsActive { get; set; } = true;

    public bool IsResultsPublished { get; set; } = false;

    public ICollection<CourseAssessmentComponent> Components { get; set; }
        = new List<CourseAssessmentComponent>();

    public ICollection<GradeCutoff> GradeCutoffs { get; set; }
        = new List<GradeCutoff>();
}
