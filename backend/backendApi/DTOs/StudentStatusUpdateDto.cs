
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentStatusUpdateDto
{
    [Required]
    [RegularExpression(
        "^(Active|Graduated|Transferred|Withdrawn)$",
        ErrorMessage = "Status must be Active, Graduated, Transferred, or Withdrawn.")]
    public string Status { get; set; } = string.Empty;
}
