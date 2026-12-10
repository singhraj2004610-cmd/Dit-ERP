
namespace backendApi.DTOs;

public class StudentCourseResponseDto
{
    public int EnrollmentId { get; set; }

    public int ClassAssignmentId { get; set; }

    public int CourseId { get; set; }

    public int AcademicTermId { get; set; }

    public string AcademicYearName { get; set; } = string.Empty;
    public string AcademicSession { get; set; } = string.Empty;

    public int Semester { get; set; }

    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;

    public string? BucketName { get; set; }

    public decimal CourseCredits { get; set; }

    public string CourseCoordinator { get; set; } = string.Empty;

    public DateOnly RegistrationDate { get; set; }

    public bool HasAssessmentScheme { get; set; }
    public bool IsResultsPublished { get; set; }

    public string CourseStatus { get; set; } = "In Progress";
    public string EnrollmentStatus { get; set; } = "Registered";
}
