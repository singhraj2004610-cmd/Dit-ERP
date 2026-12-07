using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace backendApi.DTOs;

public class NoticeUpdateDto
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
    public string Status { get; set; } = string.Empty;

    public DateTime? ScheduledAt { get; set; }

    public DateTime? ExpiresAt { get; set; }

    [Required]
    [MinLength(1)]
    public List<NoticeRecipientDto> Recipients { get; set; } = new();

    // New attachments to add; existing attachments remain unless explicitly removed.
    public List<IFormFile> Attachments { get; set; } = new();

    // IDs of existing attachments the user wants to remove.
    public List<int> RemoveAttachmentIds { get; set; } = new();
}