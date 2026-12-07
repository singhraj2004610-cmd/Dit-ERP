using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class TeacherRequestDto
{
    [Required]
    [MaxLength(20)]
    public string EmployeeId { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? Designation { get; set; }

    [Required]
    [Range(1, int.MaxValue)]
    public int DepartmentId { get; set; }

    [MaxLength(20)]
    public string? Phone { get; set; }

    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string PersonalEmail { get; set; } = string.Empty;

    public bool IsActive { get; set; } = true;
}

public class TeacherResponseDto
{
    public int Id { get; set; }
    public string EmployeeId { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? Designation { get; set; }
    public int DepartmentId { get; set; }
    public string DepartmentName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Email { get; set; }
public string? PersonalEmail { get; set; }
    public bool IsActive { get; set; }
}

public class TeacherStatusRequestDto
{
    public bool IsActive { get; set; }
}