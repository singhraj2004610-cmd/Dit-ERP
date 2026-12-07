
namespace backendApi.Models;

public class AttendanceRecord
{
    public int Id { get; set; }

    public int AttendanceSessionId { get; set; }
    public AttendanceSession AttendanceSession { get; set; } = null!;

    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    public bool IsPresent { get; set; }
}
