
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class AcademicTerm
{
    public int Id { get; set; }

    [Required, MaxLength(50)]
    public string Name { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string TermType { get; set; } = string.Empty;

    public int AcademicYearId { get; set; }

    public AcademicYear AcademicYear { get; set; } = null!;

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public bool IsCurrent { get; set; } = false;

    public bool IsActive { get; set; } = true;

    public ICollection<ClassAssignment> ClassAssignments { get; set; }
        = new List<ClassAssignment>();
        
}
