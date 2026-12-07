using System.ComponentModel.DataAnnotations;

namespace backendApi.DTOs;

public class AssignHODRequestDto
{
    [Range(1, int.MaxValue)]
    public int? HODTeacherId { get; set; }
}