namespace backendApi.DTOs;

public class StudentCourseResultResponseDto
{
    public int EnrollmentId { get; set; }
    public int ClassAssignmentId { get; set; }

    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;
    public decimal CourseCredits { get; set; }
    public string AcademicYearName { get; set; } = string.Empty;
    public string AcademicTermName { get; set; } = string.Empty;

    public int SemesterNumber { get; set; }

    public decimal ObtainedMarks { get; set; }
    public decimal MaximumMarks { get; set; } = 100;

    public string? Grade { get; set; }
    public decimal? GradePoint { get; set; }

    public string ResultStatus { get; set; } = string.Empty;

    public List<StudentComponentMarksDto> Components { get; set; }
        = new();
}

public class StudentComponentMarksDto
{
    public int ComponentId { get; set; }
    public string ComponentName { get; set; } = string.Empty;

    public decimal ConductedMarks { get; set; }
    public decimal Weightage { get; set; }

    public decimal AssessmentMaximumMarks { get; set; }
    public decimal AssessmentObtainedMarks { get; set; }

    public decimal WeightageMarks { get; set; }
}