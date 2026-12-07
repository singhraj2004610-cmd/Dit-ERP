
using Microsoft.EntityFrameworkCore;
using backendApi.Models;

namespace backendApi.Data;

public static class AdminSeeder
{
    public static async Task SeedAsync(
        IServiceProvider serviceProvider,
        IConfiguration configuration)
    {
        using var scope = serviceProvider.CreateScope();

        var dbContext = scope.ServiceProvider
            .GetRequiredService<CollegeERPDbContext>();

        var email = configuration["AdminSeed:Email"]?.Trim();
        var password = configuration["AdminSeed:Password"];

        if (string.IsNullOrWhiteSpace(email) ||
            string.IsNullOrWhiteSpace(password))
        {
            throw new InvalidOperationException(
                "AdminSeed:Email and AdminSeed:Password must be configured.");
        }

        var normalizedEmail = email.ToUpperInvariant();

        var existingAdmin = await dbContext.UserAccounts
            .AnyAsync(u => u.Role == "Admin");

        if (existingAdmin)
        {
            return;
        }

        var emailAlreadyUsed = await dbContext.UserAccounts
            .AnyAsync(u => u.NormalizedEmail == normalizedEmail);

        if (emailAlreadyUsed)
        {
            throw new InvalidOperationException(
                "The configured Admin email is already assigned to another account.");
        }

        var admin = new UserAccount
        {
            LoginEmail = email,
            NormalizedEmail = normalizedEmail,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(password),
            Role = "Admin",
            TeacherId = null,
            StudentId = null,
            IsActive = true,
            CreatedAt = DateTime.UtcNow
        };

        dbContext.UserAccounts.Add(admin);
        await dbContext.SaveChangesAsync();
    }
}
