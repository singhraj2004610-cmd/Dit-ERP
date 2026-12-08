
namespace backendApi.DTOs;

public class ClassAssignmentResponseDto
{
    public int Id { get; set; }

    public int TeacherId { get; set; }
    public string? TeacherName { get; set; }
    public string? EmployeeId { get; set; }

    public int CourseId { get; set; }
    public string? CourseCode { get; set; }
    public string? CourseName { get; set; }

    public int SectionId { get; set; }
    public string? SectionCode { get; set; }

    public int DepartmentId { get; set; }
    public string? DepartmentName { get; set; }

    public int? AcademicTermId { get; set; }
    public string? AcademicTermName { get; set; }
}
