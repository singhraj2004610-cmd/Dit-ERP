using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class NoticeRecipientDto
{
    // Teachers, TeacherDepartment, Students,
    // StudentDepartment, or StudentSection
    [Required]
    [MaxLength(30)]
    public string RecipientType { get; set; } = string.Empty;

    // DepartmentId for department targets.
    // SectionId for StudentSection.
    // Null for all Teachers or all Students.
    public int? RecipientReferenceId { get; set; }
}