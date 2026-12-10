using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentCourseEnrollmentRequestDto
{
    [Range(1, int.MaxValue)]
    public int StudentId { get; set; }

    [Range(1, int.MaxValue)]
    public int ClassAssignmentId { get; set; }

    public DateOnly? RegistrationDate { get; set; }
}
