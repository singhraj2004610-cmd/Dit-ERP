namespace backendApi.DTOs;

public class CourseAssessmentSchemeResponseDto
{
    public int Id { get; set; }

    public int CourseId { get; set; }
    public string CourseCode { get; set; } = string.Empty;
    public string CourseName { get; set; } = string.Empty;

    public int AcademicTermId { get; set; }
    public string AcademicTermName { get; set; } = string.Empty;
    public string AcademicYearName { get; set; } = string.Empty;

    public bool IsActive { get; set; }
    public bool IsResultsPublished { get; set; }

    public decimal TotalWeightage { get; set; }

    public List<CourseAssessmentComponentResponseDto> Components { get; set; }
        = new();

    public List<GradeCutoffResponseDto> GradeCutoffs { get; set; }
        = new();
}

public class CourseAssessmentComponentResponseDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal ConductedMarks { get; set; }
    public decimal Weightage { get; set; }
    public int DisplayOrder { get; set; }
}

public class GradeCutoffResponseDto
{
    public int Id { get; set; }
    public decimal MinimumPercentage { get; set; }
    public decimal MaximumPercentage { get; set; }
    public string Grade { get; set; } = string.Empty;
    public decimal GradePoint { get; set; }
}
