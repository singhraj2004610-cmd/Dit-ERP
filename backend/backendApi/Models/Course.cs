
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Course
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    public int Semester { get; set; }

    public int Credits { get; set; }

    // Department relationship
    public int DepartmentId { get; set; }

    public Department Department { get; set; } = null!;

    public ICollection<ClassAssignment> ClassAssignments { get; set; }
        = new List<ClassAssignment>();
}
