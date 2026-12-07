
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Notice
{
    public int Id { get; set; }

    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required]
    public string Message { get; set; } = string.Empty;

    // Sender information
    public int? CreatedByTeacherId { get; set; }
    public Teacher? CreatedByTeacher { get; set; }

    [Required, MaxLength(20)]
    public string SenderRole { get; set; } = string.Empty;

    // Teachers, Students, or Both
    [Required, MaxLength(20)]
    public string TargetAudience { get; set; } = string.Empty;

    // Draft, Published, or Cancelled
    [Required, MaxLength(20)]
    public string Status { get; set; } = "Draft";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? PublishedAt { get; set; }

    public DateTime? ScheduledAt { get; set; }

    public DateTime? ExpiresAt { get; set; }

    public ICollection<NoticeRecipient> Recipients { get; set; }
        = new List<NoticeRecipient>();

    public ICollection<NoticeAttachment> Attachments { get; set; }
        = new List<NoticeAttachment>();

    public ICollection<NoticeReadStatus> ReadStatuses { get; set; }
        = new List<NoticeReadStatus>();
}
