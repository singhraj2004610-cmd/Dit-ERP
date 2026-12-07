
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using backendApi.Data;
using backendApi.Services;
using Scalar.AspNetCore;
using Microsoft.AspNetCore.DataProtection;
using backendApi.Models;
using System.IdentityModel.Tokens.Jwt;

var builder = WebApplication.CreateBuilder(args);

// Register controllers
builder.Services.AddControllers(options =>
{
    options.Filters.Add(
        new Microsoft.AspNetCore.Mvc.Authorization.AuthorizeFilter()
    );
});

// SQL Server database connection
builder.Services.AddDbContext<CollegeERPDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

builder.Services.AddScoped<INoticeService, NoticeService>();

// Encrypt sensitive credential-email payloads stored in the outbox.
builder.Services
    .AddDataProtection()
    .SetApplicationName("DITUniversityERP");

    // Register credential email encryption service.
builder.Services.AddSingleton<CredentialEmailProtector>();

// Email configuration
builder.Services.Configure<EmailSettings>(
    builder.Configuration.GetSection("EmailSettings")
);

// SMTP email sender
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
// Background service for processing credential emails.
builder.Services.AddHostedService<CredentialEmailBackgroundService>();

// JWT configuration
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT signing key is missing.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("JWT issuer is missing.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("JWT audience is missing.");

var signingKey = new SymmetricSecurityKey(
    Encoding.UTF8.GetBytes(jwtKey)
);

// Authentication
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,

            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,

            ValidateAudience = true,
            ValidAudience = jwtAudience,

            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),

            NameClaimType = ClaimTypes.Name,
            RoleClaimType = ClaimTypes.Role
        };

        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var userIdClaim = context.Principal?
                    .FindFirst(ClaimTypes.NameIdentifier)?.Value;

                if (!int.TryParse(userIdClaim, out var userId))
                {
                    context.Fail("Invalid user account.");
                    return;
                }

                var dbContext = context.HttpContext.RequestServices
                    .GetRequiredService<CollegeERPDbContext>();

                var isActive = await dbContext.UserAccounts
                    .AsNoTracking()
                    .AnyAsync(u => u.Id == userId && u.IsActive);

                if (!isActive)
                {
                    context.Fail("User account is inactive.");
                }
            }
        };
    });

// Authorization
builder.Services.AddAuthorization();

// CORS configuration for React frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("ReactFrontend", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5173",
                "http://localhost:5174"
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// OpenAPI
builder.Services.AddOpenApi();

var app = builder.Build();

// Seed the initial Admin account
await AdminSeeder.SeedAsync(app.Services, app.Configuration);

// Development documentation
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

// Middleware
app.UseCors("ReactFrontend");

app.UseHttpsRedirection();

app.UseAuthentication();

app.UseAuthorization();

// API controllers
app.MapControllers();

// Root endpoint
app.MapGet("/", () =>
    "College ERP Backend is running!"
);

// Database health check
app.MapGet("/api/health/database", async (
    CollegeERPDbContext db) =>
{
    var canConnect = await db.Database.CanConnectAsync();

    return canConnect
        ? Results.Ok(new
        {
            message = "Connected to CollegeERP database!"
        })
        : Results.Problem("Database connection failed.");
});

app.Run();
