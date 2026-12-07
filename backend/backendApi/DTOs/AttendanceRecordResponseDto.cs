
namespace backendApi.DTOs;

public class AttendanceRecordResponseDto
{
    public int Id { get; set; }

    public int AttendanceSessionId { get; set; }

    public int StudentId { get; set; }
    public string RollNumber { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;

    public bool IsPresent { get; set; }
}
