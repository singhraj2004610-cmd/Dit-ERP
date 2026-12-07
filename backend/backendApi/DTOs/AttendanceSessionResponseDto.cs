
namespace backendApi.DTOs;

public class AttendanceSessionResponseDto
{
    public int Id { get; set; }

    public int ClassAssignmentId { get; set; }

    public int TeacherId { get; set; }
    public string TeacherName { get; set; } = string.Empty;

    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;

    public int SectionId { get; set; }
    public string SectionCode { get; set; } = string.Empty;

    public DateOnly AttendanceDate { get; set; }
    public string Period { get; set; } = string.Empty;

    public int TotalStudents { get; set; }
    public int PresentCount { get; set; }
    public int AbsentCount { get; set; }

    public DateTime CreatedAt { get; set; }
}
