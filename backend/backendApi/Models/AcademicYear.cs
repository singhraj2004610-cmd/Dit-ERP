
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class AcademicYear
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string Name { get; set; } = string.Empty;

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public bool IsCurrent { get; set; } = false;

    public bool IsActive { get; set; } = true;

    public ICollection<AcademicTerm> AcademicTerms { get; set; }
        = new List<AcademicTerm>();
}
