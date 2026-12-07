
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Teacher
{
    public int Id { get; set; }
    [MaxLength(150)]
public string? PersonalEmail { get; set; }

    [Required, MaxLength(20)]
    public string EmployeeId { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? Designation { get; set; }

    // Department relationship
    public int DepartmentId { get; set; }

    public Department Department { get; set; } = null!;

    [MaxLength(20)]
    public string? Phone { get; set; }

    [MaxLength(150)]
    public string? Email { get; set; }

    public bool IsActive { get; set; } = true;

    // HOD relationship
    public Department? HeadedDepartment { get; set; }

    public ICollection<ClassAssignment> ClassAssignments { get; set; }
        = new List<ClassAssignment>();
}
