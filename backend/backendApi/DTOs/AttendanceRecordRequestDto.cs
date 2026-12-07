
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class AttendanceRecordRequestDto
{
    [Required]
    [MinLength(1)]
    public List<AttendanceStudentStatusDto> Records { get; set; } = new();
}

public class AttendanceStudentStatusDto
{
    [Range(1, int.MaxValue)]
    public int StudentId { get; set; }

    public bool IsPresent { get; set; }
}
