
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;
using backendApi.Models;

namespace backendApi.Services;

public class SmtpEmailSender : IEmailSender
{
    private readonly EmailSettings _settings;

    public SmtpEmailSender(IOptions<EmailSettings> options)
    {
        _settings = options.Value;
    }

    public async Task SendAsync(
        string recipientEmail,
        string subject,
        string htmlBody,
        CancellationToken cancellationToken = default)
    {
        if (!_settings.Enabled)
        {
            throw new InvalidOperationException(
                "Email delivery is not enabled."
            );
        }

        if (string.IsNullOrWhiteSpace(_settings.Host) ||
            string.IsNullOrWhiteSpace(_settings.SenderEmail) ||
            string.IsNullOrWhiteSpace(_settings.Username) ||
            string.IsNullOrWhiteSpace(_settings.Password))
        {
            throw new InvalidOperationException(
                "SMTP configuration is incomplete."
            );
        }

        var message = new MimeMessage();

        message.From.Add(new MailboxAddress(
            _settings.SenderName,
            _settings.SenderEmail
        ));

        message.To.Add(MailboxAddress.Parse(recipientEmail));
        message.Subject = subject;

        message.Body = new BodyBuilder
        {
            HtmlBody = htmlBody
        }.ToMessageBody();

       using var client = new SmtpClient();

// Work around incomplete certificate revocation checks on macOS.
// Normal TLS certificate validation remains enabled.
client.CheckCertificateRevocation = false;

        var socketOption = _settings.UseStartTls
            ? SecureSocketOptions.StartTls
            : SecureSocketOptions.Auto;

        await client.ConnectAsync(
            _settings.Host,
            _settings.Port,
            socketOption,
            cancellationToken
        );

        await client.AuthenticateAsync(
            _settings.Username,
            _settings.Password,
            cancellationToken
        );

        await client.SendAsync(
    new SmtpSendRequest(message),
    cancellationToken
);

        await client.DisconnectAsync(
            true,
            cancellationToken
        );
    }
}
