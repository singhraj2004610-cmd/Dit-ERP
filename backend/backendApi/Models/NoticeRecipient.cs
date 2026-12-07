
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class NoticeRecipient
{
    public int Id { get; set; }

    public int NoticeId { get; set; }
    public Notice Notice { get; set; } = null!;

    // Teachers, Students, Department, or Section
    [Required, MaxLength(20)]
    public string RecipientType { get; set; } = string.Empty;

    // DepartmentId or SectionId depending on RecipientType.
    // Null means the entire audience for Teachers or Students.
    public int? RecipientReferenceId { get; set; }
}
