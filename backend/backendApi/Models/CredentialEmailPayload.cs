namespace backendApi.Models;

public class CredentialEmailPayload
{
    public string RecipientName { get; set; } = string.Empty;

    public string CollegeEmail { get; set; } = string.Empty;

    public string InitialPassword { get; set; } = string.Empty;

    public string AccountRole { get; set; } = string.Empty;
}