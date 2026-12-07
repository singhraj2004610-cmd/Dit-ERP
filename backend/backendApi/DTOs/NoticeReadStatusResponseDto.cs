namespace backendApi.DTOs;

public class NoticeReadStatusResponseDto
{
    public int Id { get; set; }

    public int? TeacherId { get; set; }

    public int? StudentId { get; set; }

    public bool IsRead { get; set; }

    public DateTime? ReadAt { get; set; }
}