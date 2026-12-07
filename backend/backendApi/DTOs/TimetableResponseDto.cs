namespace backendApi.DTOs;

public class TimetableResponseDto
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

    public string DayOfWeek { get; set; } = string.Empty;

    public TimeOnly StartTime { get; set; }
    public TimeOnly EndTime { get; set; }

    public string Room { get; set; } = string.Empty;
}