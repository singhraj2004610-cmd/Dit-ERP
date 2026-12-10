namespace backendApi.DTOs;

public class StudentCourseEnrollmentResponseDto
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public string RollNumber { get; set; } = string.Empty;
    public string StudentName { get; set; } = string.Empty;
    public string StudentStatus { get; set; } = string.Empty;

    public int ClassAssignmentId { get; set; }
    public int SectionId { get; set; }
    public string SectionCode { get; set; } = string.Empty;

    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;

    public string? AcademicTermName { get; set; }

    public DateOnly RegistrationDate { get; set; }
    public string Status { get; set; } = string.Empty;
}
