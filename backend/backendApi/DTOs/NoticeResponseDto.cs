namespace backendApi.DTOs;

public class NoticeResponseDto
{
    public int Id { get; set; }

    public string Title { get; set; } = string.Empty;

    public string Message { get; set; } = string.Empty;

    public int? CreatedByTeacherId { get; set; }

    public string SenderRole { get; set; } = string.Empty;

    public string TargetAudience { get; set; } = string.Empty;

    public string Status { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; }

    public DateTime? PublishedAt { get; set; }

    public DateTime? ScheduledAt { get; set; }

    public DateTime? ExpiresAt { get; set; }

    public List<NoticeRecipientDto> Recipients { get; set; } = new();

    public List<NoticeAttachmentResponseDto> Attachments { get; set; } = new();

    public List<NoticeReadStatusResponseDto> ReadStatuses { get; set; } = new();
}