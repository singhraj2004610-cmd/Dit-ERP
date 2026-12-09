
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
    [Range(0, int.MaxValue)]
    public int DepartmentId { get; set; }

    [MaxLength(20)]
    public string? Phone { get; set; }

    [Required]
    [EmailAddress]
    [MaxLength(150)]
    public string PersonalEmail { get; set; } = string.Empty;

    public DateTime? DateOfBirth { get; set; }

    [MaxLength(20)]
    public string? Gender { get; set; }

    [MaxLength(500)]
    public string? PermanentAddress { get; set; }

    [MaxLength(150)]
    public string? Qualification { get; set; }

    [MaxLength(200)]
    public string? Specialization { get; set; }

    public DateTime? JoiningDate { get; set; }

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

    public DateTime? DateOfBirth { get; set; }
    public string? Gender { get; set; }
    public string? PermanentAddress { get; set; }
    public string? Qualification { get; set; }
    public string? Specialization { get; set; }
    public DateTime? JoiningDate { get; set; }
    public string? ProfilePhotoPath { get; set; }

    public bool IsActive { get; set; }
}

public class TeacherStatusRequestDto
{
    public bool IsActive { get; set; }
}
