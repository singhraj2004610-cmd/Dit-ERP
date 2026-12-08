
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class AdmissionBatch
{
    public int Id { get; set; }

    [Required, MaxLength(30)]
    public string Name { get; set; } = string.Empty;

    public int ProgramId { get; set; }

    public Program Program { get; set; } = null!;
    public int CurriculumId { get; set; }

public Curriculum Curriculum { get; set; } = null!;

    public int AdmissionYear { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly? ExpectedGraduationDate { get; set; }

    public bool IsActive { get; set; } = true;
    public ICollection<Student> Students { get; set; }
    = new List<Student>();
}
