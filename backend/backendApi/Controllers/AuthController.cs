
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using backendApi.Data;
using backendApi.DTOs.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly CollegeERPDbContext _dbContext;
    private readonly IConfiguration _configuration;

    public AuthController(
        CollegeERPDbContext dbContext,
        IConfiguration configuration)
    {
        _dbContext = dbContext;
        _configuration = configuration;
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<ActionResult<LoginResponseDto>> Login(
        [FromBody] LoginRequestDto request)
    {
        var normalizedEmail = request.Email.Trim().ToUpperInvariant();

        var user = await _dbContext.UserAccounts
    .Include(u => u.Teacher)
    .Include(u => u.Student)
    .FirstOrDefaultAsync(u =>
        u.NormalizedEmail == normalizedEmail);

        if (user == null ||
            !user.IsActive ||
            !BCrypt.Net.BCrypt.Verify(
                request.Password,
                user.PasswordHash))
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        var jwtKey = _configuration["Jwt:Key"]!;
        var jwtIssuer = _configuration["Jwt:Issuer"]!;
        var jwtAudience = _configuration["Jwt:Audience"]!;

        if (!int.TryParse(
            _configuration["Jwt:ExpiryMinutes"],
            out var expiryMinutes) ||
            expiryMinutes <= 0)
        {
            throw new InvalidOperationException(
                "JWT expiry configuration is invalid.");
        }

        var expiresAt = DateTime.UtcNow.AddMinutes(expiryMinutes);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Name, user.LoginEmail),
            new(ClaimTypes.Email, user.LoginEmail),
            new(ClaimTypes.Role, user.Role)
        };

        if (user.TeacherId.HasValue)
        {
            claims.Add(new Claim(
                "TeacherId",
                user.TeacherId.Value.ToString()));
        }

        if (user.StudentId.HasValue)
        {
            claims.Add(new Claim(
                "StudentId",
                user.StudentId.Value.ToString()));
        }

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey));

        var credentials = new SigningCredentials(
            key,
            SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: jwtIssuer,
            audience: jwtAudience,
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        var tokenString = new JwtSecurityTokenHandler()
            .WriteToken(token);

       return Ok(new LoginResponseDto
{
    Token = tokenString,
    ExpiresAt = expiresAt,
    UserId = user.Id,
    Email = user.LoginEmail,
    Role = user.Role,

    Name = user.Role switch
    {
        "Admin" => "Administrator",
        "Teacher" => user.Teacher?.FullName ?? "Teacher",
        "Student" => user.Student?.FullName ?? "Student",
        _ => "User"
    },

    DisplayId = user.Role switch
    {
        "Admin" => $"ADM{user.Id:D4}",
        "Teacher" => user.Teacher?.EmployeeId ?? "",
        "Student" => user.Student?.RollNumber ?? "",
        _ => ""
    },

    TeacherId = user.TeacherId,
    StudentId = user.StudentId
});
    }

    [Authorize]
[HttpGet("me")]
public async Task<IActionResult> Me()
{
    var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

    if (!int.TryParse(userIdClaim, out var userId))
    {
        return Unauthorized();
    }

    var user = await _dbContext.UserAccounts
        .Include(u => u.Teacher)
        .Include(u => u.Student)
        .FirstOrDefaultAsync(u => u.Id == userId && u.IsActive);

    if (user == null)
    {
        return Unauthorized();
    }

    var name = user.Role switch
    {
        "Admin" => "Administrator",
        "Teacher" => user.Teacher?.FullName ?? "Teacher",
        "Student" => user.Student?.FullName ?? "Student",
        _ => "User"
    };

    var displayId = user.Role switch
    {
        "Admin" => $"ADM{user.Id:D4}",
        "Teacher" => user.Teacher?.EmployeeId ?? "",
        "Student" => user.Student?.RollNumber ?? "",
        _ => ""
    };

    return Ok(new
    {
        UserId = user.Id,
        Email = user.LoginEmail,
        Role = user.Role,
        Name = name,
        DisplayId = displayId,
        TeacherId = user.TeacherId,
        StudentId = user.StudentId
    });
}

}
