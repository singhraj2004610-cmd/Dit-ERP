
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class ClassAssignmentRequestDto
{
    [Range(1, int.MaxValue)]
    public int TeacherId { get; set; }

    [Range(1, int.MaxValue)]
    public int CourseId { get; set; }

    [Range(1, int.MaxValue)]
    public int SectionId { get; set; }

    [Range(1, int.MaxValue)]
    public int AcademicTermId { get; set; }
}
