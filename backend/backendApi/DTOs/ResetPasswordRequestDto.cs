
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class ResetPasswordRequestDto
{
    [Required]
    [MinLength(8)]
    [MaxLength(100)]
    public string NewPassword { get; set; } = string.Empty;
}
