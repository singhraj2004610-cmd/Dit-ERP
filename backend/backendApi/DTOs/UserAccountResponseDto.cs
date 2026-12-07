
namespace backendApi.DTOs;

public class UserAccountResponseDto
{
    public int Id { get; set; }

    public string LoginEmail { get; set; } = string.Empty;

    public string Role { get; set; } = string.Empty;

    public int? ProfileId { get; set; }

    public string FullName { get; set; } = string.Empty;

    public string DisplayId { get; set; } = string.Empty;

    public bool IsActive { get; set; }

    public DateTime CreatedAt { get; set; }
}
