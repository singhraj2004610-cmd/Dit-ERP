using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Specialization
{
    public int Id { get; set; }

    public int ProgramId { get; set; }

    public Program Program { get; set; } = null!;

    [Required, MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;

    public ICollection<Student> Students { get; set; }
        = new List<Student>();

    public ICollection<CurriculumCourse> CurriculumCourses { get; set; }
        = new List<CurriculumCourse>();
}
