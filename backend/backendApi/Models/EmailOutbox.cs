using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class EmailOutbox
{
    public int Id { get; set; }

    [Required]
    [MaxLength(150)]
    public string RecipientEmail { get; set; } = string.Empty;

    [Required]
    public string EncryptedPayload { get; set; } = string.Empty;

    [Required]
    [MaxLength(30)]
    public string Status { get; set; } = "Pending";

    public int AttemptCount { get; set; } = 0;

    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;

    public DateTime? NextAttemptAtUtc { get; set; }

    public DateTime? SentAtUtc { get; set; }

    [MaxLength(2000)]
    public string? LastError { get; set; }
}