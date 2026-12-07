
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class UserAccount
{
    public int Id { get; set; }

    [Required, MaxLength(150)]
    public string LoginEmail { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string NormalizedEmail { get; set; } = string.Empty;

    [Required, MaxLength(500)]
    public string PasswordHash { get; set; } = string.Empty;

    [Required, MaxLength(20)]
    public string Role { get; set; } = string.Empty;

    public int? TeacherId { get; set; }
    public Teacher? Teacher { get; set; }

    public int? StudentId { get; set; }
    public Student? Student { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
