
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Student
{
    public int Id { get; set; }

    [MaxLength(30)]
    public string? SapId { get; set; }

    [MaxLength(150)]
    public string? PersonalEmail { get; set; }

    [Required, MaxLength(30)]
    public string RollNumber { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? Email { get; set; }

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";

    public int SectionId { get; set; }

    public Section Section { get; set; } = null!;
    public int? AdmissionBatchId { get; set; }

public AdmissionBatch? AdmissionBatch { get; set; }

    public ICollection<AttendanceRecord> AttendanceRecords { get; set; }
        = new List<AttendanceRecord>();

    public ICollection<Mark> Marks { get; set; }
        = new List<Mark>();
}
