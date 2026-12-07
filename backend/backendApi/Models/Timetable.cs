using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Timetable
{
    public int Id { get; set; }

    public int ClassAssignmentId { get; set; }
    public ClassAssignment ClassAssignment { get; set; } = null!;

    [Required, MaxLength(15)]
    public string DayOfWeek { get; set; } = string.Empty;

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    [Required, MaxLength(30)]
    public string Room { get; set; } = string.Empty;
}