
namespace backendApi.Models;

public class NoticeReadStatus
{
    public int Id { get; set; }

    public int NoticeId { get; set; }
    public Notice Notice { get; set; } = null!;

    // One of these must identify the recipient.
    public int? TeacherId { get; set; }
    public Teacher? Teacher { get; set; }

    public int? StudentId { get; set; }
    public Student? Student { get; set; }

    public bool IsRead { get; set; } = false;

    public DateTime? ReadAt { get; set; }
}
