
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class AttendanceSessionRequestDto
{
    [Range(1, int.MaxValue)]
    public int ClassAssignmentId { get; set; }

    public DateOnly AttendanceDate { get; set; }

    [Required, MaxLength(30)]
    public string Period { get; set; } = string.Empty;
}
