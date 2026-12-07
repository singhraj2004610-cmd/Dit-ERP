using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class TimetableRequestDto
{
    [Range(1, int.MaxValue)]
    public int ClassAssignmentId { get; set; }

    [Required]
    [RegularExpression(
        "^(Monday|Tuesday|Wednesday|Thursday|Friday)$",
        ErrorMessage = "Day must be Monday to Friday.")]
    public string DayOfWeek { get; set; } = string.Empty;

    public TimeOnly StartTime { get; set; }

    public TimeOnly EndTime { get; set; }

    [Required]
    [MaxLength(30)]
    public string Room { get; set; } = string.Empty;
}