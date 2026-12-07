
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Section
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public Department Department { get; set; } = null!;

    public bool IsActive { get; set; } = true;

    public ICollection<Student> Students { get; set; }
        = new List<Student>();

    public ICollection<ClassAssignment> ClassAssignments { get; set; }
        = new List<ClassAssignment>();
}
