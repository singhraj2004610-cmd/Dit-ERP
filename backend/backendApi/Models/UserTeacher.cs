using System.ComponentModel.DataAnnotations;

namespace backendApi.Models;

public class UserTeacher
{
    public int Sap { get; set; }
    [Required]
    public string FullName { get; set; } = "";
    [Required]
    public string Email { get; set; } = "";
    [Required]
    public string Password { get; set; } = "";
    [Required]
    public string Department { get; set; } = "";
}