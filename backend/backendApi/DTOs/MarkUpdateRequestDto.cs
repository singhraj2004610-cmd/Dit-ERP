
using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class MarkUpdateRequestDto
{
    [Range(typeof(decimal), "0", "999999999")]
    public decimal ObtainedMarks { get; set; }
}
