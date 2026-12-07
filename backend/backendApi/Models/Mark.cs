
namespace backendApi.Models;

public class Mark
{
    public int Id { get; set; }

    public int AssessmentId { get; set; }
    public Assessment Assessment { get; set; } = null!;

    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    public decimal ObtainedMarks { get; set; }
}
