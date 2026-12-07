
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class UpdateAccountStatusDto
{
    [Required]
    public bool IsActive { get; set; }
}
