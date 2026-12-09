namespace backendApi.DTOs;

public class AssessmentResponseDto
{
    public int Id { get; set; }

    public int ClassAssignmentId { get; set; }

    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;

    public int SectionId { get; set; }
    public string SectionCode { get; set; } = string.Empty;

    public string TeacherName { get; set; } = string.Empty;

    public string Name { get; set; } = string.Empty;
    public decimal MaximumMarks { get; set; }

    public int? CourseAssessmentComponentId { get; set; }
    public string? CourseAssessmentComponentName { get; set; }

    public int TotalStudents { get; set; }
    public int MarksEntered { get; set; }
}
