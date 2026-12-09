using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentSemesterUpdateDto
{
    [Range(1, 8, ErrorMessage = "Current semester must be between 1 and 8.")]
    public int CurrentSemester { get; set; }
}
