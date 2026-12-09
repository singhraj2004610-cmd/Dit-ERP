using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class StudentCourseEnrollment
{
    public int Id { get; set; }

    public int StudentId { get; set; }
    public Student Student { get; set; } = null!;

    public int ClassAssignmentId { get; set; }
    public ClassAssignment ClassAssignment { get; set; } = null!;

    public DateOnly RegistrationDate { get; set; }

    [Required, MaxLength(20)]
    public string Status { get; set; } = "Registered";
}
