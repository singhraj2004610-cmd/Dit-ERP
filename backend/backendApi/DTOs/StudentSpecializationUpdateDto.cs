using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class StudentSpecializationUpdateDto
{
    [Range(1, int.MaxValue, ErrorMessage = "Please select a valid specialization.")]
    public int SpecializationId { get; set; }
}
