
namespace backendApi.Models;

public class Department
{
    public int DepartmentId { get; set; }

    public string DepartmentName { get; set; } = string.Empty;

    public string DepartmentCode { get; set; } = string.Empty;

    public string? Description { get; set; }

    // Nullable because a department may initially have no HOD.
    public int? HODTeacherId { get; set; }

    public bool IsActive { get; set; } = true;

    // Navigation properties
    public Teacher? HODTeacher { get; set; }

    public ICollection<Teacher> Teachers { get; set; }
        = new List<Teacher>();

    public ICollection<Course> Courses { get; set; }
        = new List<Course>();

    public ICollection<Section> Sections { get; set; }
= new List<Section>();
}
