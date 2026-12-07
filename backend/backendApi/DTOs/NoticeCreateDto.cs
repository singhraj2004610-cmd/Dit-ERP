using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace backendApi.DTOs;

public class NoticeCreateDto
{
    [Required]
    [MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Message { get; set; } = string.Empty;

    // Teachers, Students, or Both
    [Required]
    [MaxLength(20)]
    public string TargetAudience { get; set; } = string.Empty;

    // Draft, Published, or Cancelled
    [Required]
    [MaxLength(20)]
    public string Status { get; set; } = "Draft";

    public DateTime? ScheduledAt { get; set; }

    public DateTime? ExpiresAt { get; set; }

    [Required]
    [MinLength(1)]
    public List<NoticeRecipientDto> Recipients { get; set; } = new();

    public List<IFormFile> Attachments { get; set; } = new();
}