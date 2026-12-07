
using System.Text.Encodings.Web;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using backendApi.Data;
using backendApi.Models;

namespace backendApi.Services;

public class CredentialEmailBackgroundService : BackgroundService
{
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly IOptionsMonitor<EmailSettings> _emailSettings;
    private readonly ILogger<CredentialEmailBackgroundService> _logger;

    private static readonly TimeSpan PollingInterval =
        TimeSpan.FromSeconds(30);

    private static readonly int[] RetryDelayMinutes =
    {
        1, 5, 15, 60, 240, 720, 1440, 1440
    };

    private const int MaxAttempts = 8;

    public CredentialEmailBackgroundService(
        IServiceScopeFactory scopeFactory,
        IOptionsMonitor<EmailSettings> emailSettings,
        ILogger<CredentialEmailBackgroundService> logger)
    {
        _scopeFactory = scopeFactory;
        _emailSettings = emailSettings;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(
        CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                if (_emailSettings.CurrentValue.Enabled)
                {
                    await ProcessPendingEmailsAsync(stoppingToken);
                }

                await Task.Delay(PollingInterval, stoppingToken);
            }
            catch (OperationCanceledException)
                when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(
                    "Credential email worker encountered an error: {ErrorType}",
                    ex.GetType().Name
                );

                await Task.Delay(PollingInterval, stoppingToken);
            }
        }
    }

    private async Task ProcessPendingEmailsAsync(
        CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();

        var db = scope.ServiceProvider
            .GetRequiredService<CollegeERPDbContext>();

        var now = DateTime.UtcNow;

        var pendingIds = await db.EmailOutbox
            .AsNoTracking()
            .Where(e =>
                e.Status == "Pending" &&
                (e.NextAttemptAtUtc == null ||
                 e.NextAttemptAtUtc <= now))
            .OrderBy(e => e.CreatedAtUtc)
            .Select(e => e.Id)
            .Take(10)
            .ToListAsync(cancellationToken);

        foreach (var emailId in pendingIds)
        {
            cancellationToken.ThrowIfCancellationRequested();

            await ProcessSingleEmailAsync(
                emailId,
                cancellationToken
            );
        }
    }

    private async Task ProcessSingleEmailAsync(
        int emailId,
        CancellationToken cancellationToken)
    {
        using var scope = _scopeFactory.CreateScope();

        var db = scope.ServiceProvider
            .GetRequiredService<CollegeERPDbContext>();

        var email = await db.EmailOutbox
            .FirstOrDefaultAsync(
                e => e.Id == emailId &&
                     e.Status == "Pending",
                cancellationToken
            );

        if (email == null)
        {
            return;
        }

        try
        {
            var protector = scope.ServiceProvider
                .GetRequiredService<CredentialEmailProtector>();

            var sender = scope.ServiceProvider
                .GetRequiredService<IEmailSender>();

            var payload = protector.Unprotect(
                email.EncryptedPayload
            );

            string htmlBody = BuildEmailBody(payload);

            await sender.SendAsync(
                email.RecipientEmail,
                "Your DIT University ERP Login Credentials",
                htmlBody,
                cancellationToken
            );

            email.Status = "Sent";
            email.SentAtUtc = DateTime.UtcNow;
            email.NextAttemptAtUtc = null;
            email.LastError = null;

            // Remove the encrypted password payload after successful delivery.
            email.EncryptedPayload = string.Empty;

            await db.SaveChangesAsync(cancellationToken);
        }
        catch (OperationCanceledException)
            when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex)
{
    email.AttemptCount++;

    // Log exception details for diagnosis, but never log credentials or email content.
    _logger.LogError(
        ex,
        "Credential email {EmailId} failed. Exception type: {ExceptionType}. Attempt: {AttemptCount}.",
        email.Id,
        ex.GetType().Name,
        email.AttemptCount
    );

    email.LastError =
        $"Email delivery failed: {ex.GetType().Name}";

            if (email.AttemptCount >= MaxAttempts)
            {
                email.Status = "Failed";
                email.NextAttemptAtUtc = null;
            }
            else
            {
                int delayIndex = Math.Min(
                    email.AttemptCount - 1,
                    RetryDelayMinutes.Length - 1
                );

                email.NextAttemptAtUtc = DateTime.UtcNow.AddMinutes(
                    RetryDelayMinutes[delayIndex]
                );
            }

            await db.SaveChangesAsync(cancellationToken);

            _logger.LogWarning(
                "Credential email {EmailId} failed. Attempt {AttemptCount}.",
                email.Id,
                email.AttemptCount
            );
        }
    }

    private static string BuildEmailBody(
        CredentialEmailPayload payload)
    {
        string name = HtmlEncoder.Default.Encode(
            payload.RecipientName
        );

        string collegeEmail = HtmlEncoder.Default.Encode(
            payload.CollegeEmail
        );

        string password = HtmlEncoder.Default.Encode(
            payload.InitialPassword
        );

        string role = HtmlEncoder.Default.Encode(
            payload.AccountRole
        );

        return $"""
            <!DOCTYPE html>
            <html>
            <body style="font-family: Arial, sans-serif; color: #333;">
                <h2>Welcome to DIT University ERP</h2>

                <p>Hello {name},</p>

                <p>
                    Your {role} account has been created.
                    Use the following credentials to log in:
                </p>

                <p><strong>College Email:</strong> {collegeEmail}</p>
                <p><strong>Initial Password:</strong> {password}</p>

                <p>
                    Keep these credentials private and do not share
                    your password with anyone.
                </p>

                <p>
                    Regards,<br />
                    DIT University ERP Team
                </p>
            </body>
            </html>
            """;
    }
}
