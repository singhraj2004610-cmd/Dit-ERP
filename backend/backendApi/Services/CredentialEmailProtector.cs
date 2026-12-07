using System.Text.Json;
using Microsoft.AspNetCore.DataProtection;
using backendApi.Models;

namespace backendApi.Services;

public class CredentialEmailProtector
{
    private readonly IDataProtector _protector;

    public CredentialEmailProtector(
        IDataProtectionProvider dataProtectionProvider)
    {
        _protector = dataProtectionProvider.CreateProtector(
            "DITUniversityERP.CredentialEmail.v1"
        );
    }

    public string Protect(CredentialEmailPayload payload)
    {
        string json = JsonSerializer.Serialize(payload);

        return _protector.Protect(json);
    }

    public CredentialEmailPayload Unprotect(string encryptedPayload)
    {
        string json = _protector.Unprotect(encryptedPayload);

        return JsonSerializer.Deserialize<CredentialEmailPayload>(json)
            ?? throw new InvalidOperationException(
                "Unable to deserialize credential email payload."
            );
    }
}