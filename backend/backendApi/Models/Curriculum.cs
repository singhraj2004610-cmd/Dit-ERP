
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Curriculum
{
    public int Id { get; set; }

    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Version { get; set; } = "1.0";

    public int ProgramId { get; set; }

    public Program Program { get; set; } = null!;

    public DateOnly EffectiveFrom { get; set; }

    public bool IsActive { get; set; } = true;

    public ICollection<CurriculumCourse> CurriculumCourses { get; set; }
        = new List<CurriculumCourse>();
    public ICollection<AdmissionBatch> AdmissionBatches { get; set; }
= new List<AdmissionBatch>();
}
