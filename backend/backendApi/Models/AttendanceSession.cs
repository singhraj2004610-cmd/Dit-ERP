
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class AttendanceSession
{
    public int Id { get; set; }

    public int ClassAssignmentId { get; set; }
    public ClassAssignment ClassAssignment { get; set; } = null!;

    public DateOnly AttendanceDate { get; set; }

    [Required, MaxLength(30)]
    public string Period { get; set; } = string.Empty;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<AttendanceRecord> AttendanceRecords { get; set; }
        = new List<AttendanceRecord>();
}
