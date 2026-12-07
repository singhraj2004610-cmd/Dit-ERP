
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class MarkRequestDto
{
    [Required]
    [MinLength(1)]
    public List<StudentMarkDto> Records { get; set; } = new();
}

public class StudentMarkDto
{
    [Range(1, int.MaxValue)]
    public int StudentId { get; set; }

    [Range(typeof(decimal), "0", "999999999")]
    public decimal ObtainedMarks { get; set; }
}
