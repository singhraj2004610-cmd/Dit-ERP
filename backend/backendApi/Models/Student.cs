
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Student
{
    public int Id { get; set; }

    // Student identifiers
    [MaxLength(30)]
    public string? SapId { get; set; }

    [MaxLength(30)]
    public string? AdmissionNumber { get; set; }

    [Required, MaxLength(30)]
    public string RollNumber { get; set; } = string.Empty;

    // Personal information
    [Required, MaxLength(150)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(150)]
    public string? FatherName { get; set; }

    public DateOnly? DateOfBirth { get; set; }

    [MaxLength(20)]
    public string? Gender { get; set; }

    [MaxLength(20)]
    public string? MobileNumber { get; set; }

    [MaxLength(500)]
    public string? PermanentAddress { get; set; }

    [MaxLength(150)]
    public string? PersonalEmail { get; set; }

    [MaxLength(500)]
    public string? ProfilePhotoPath { get; set; }

    // College account email
    [MaxLength(150)]
    public string? Email { get; set; }

    // Admission information
    public DateOnly? AdmissionDate { get; set; }

    public int SectionId { get; set; }

    public Section Section { get; set; } = null!;

    [Range(1, 8)]
    public int CurrentSemester { get; set; } = 1;

    public int? AdmissionBatchId { get; set; }

    public AdmissionBatch? AdmissionBatch { get; set; }

    public int? SpecializationId { get; set; }

    public Specialization? Specialization { get; set; }

    // Previous qualifying education
    [MaxLength(100)]
    public string? PreviousQualification { get; set; }

    [MaxLength(150)]
    public string? PreviousInstitution { get; set; }

    [MaxLength(150)]
    public string? PreviousBoardUniversity { get; set; }

    public decimal? PreviousEducationScore { get; set; }

    [MaxLength(20)]
    public string? PreviousEducationScoreType { get; set; }

    // Student account status
    [Required, MaxLength(20)]
    public string Status { get; set; } = "Active";

    // Academic records
    public ICollection<AttendanceRecord> AttendanceRecords { get; set; }
        = new List<AttendanceRecord>();

    public ICollection<Mark> Marks { get; set; }
        = new List<Mark>();

    public ICollection<StudentCourseEnrollment> CourseEnrollments { get; set; }
        = new List<StudentCourseEnrollment>();
}
