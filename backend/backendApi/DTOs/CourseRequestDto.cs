using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class CourseRequestDto
{
    [Required]
    [MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required]
    [MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    [Range(1, 12)]
    public int Semester { get; set; }

    [Range(1, 30)]
    public int Credits { get; set; }

    [Range(1, int.MaxValue)]
    public int DepartmentId { get; set; }
}