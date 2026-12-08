
using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class Program
{
    public int Id { get; set; }

    [Required, MaxLength(20)]
    public string Code { get; set; } = string.Empty;

    [Required, MaxLength(150)]
    public string Name { get; set; } = string.Empty;

    public int DepartmentId { get; set; }

    public Department Department { get; set; } = null!;

    public int DurationYears { get; set; }

    public bool IsActive { get; set; } = true;

    public ICollection<AdmissionBatch> AdmissionBatches { get; set; }
        = new List<AdmissionBatch>();
}
