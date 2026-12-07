
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using backendApi.DTOs;
using backendApi.Services;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NoticesController : ControllerBase
{
    private readonly INoticeService _noticeService;

    public NoticesController(INoticeService noticeService)
    {
        _noticeService = noticeService;
    }

    // Build the notice actor from authenticated JWT claims.
   private NoticeActor GetNoticeActor()
{
    var role = User.FindFirstValue(ClaimTypes.Role);

    if (role == "Admin")
    {
        return new NoticeActor(NoticeActorRole.Admin);
    }

    if (role == "Teacher")
    {
        var teacherIdClaim = User.FindFirstValue("TeacherId");

        if (!int.TryParse(teacherIdClaim, out int teacherId) ||
            teacherId <= 0)
        {
            throw new UnauthorizedAccessException(
                "A valid TeacherId is missing from the login token.");
        }

        return new NoticeActor(
            NoticeActorRole.Teacher,
            teacherId);
    }

    if (role == "Student")
    {
        var studentIdClaim = User.FindFirstValue("StudentId");

        if (!int.TryParse(studentIdClaim, out int studentId) ||
            studentId <= 0)
        {
            throw new UnauthorizedAccessException(
                "A valid StudentId is missing from the login token.");
        }

        return new NoticeActor(
            NoticeActorRole.Student,
            StudentId: studentId);
    }

    throw new UnauthorizedAccessException(
        "You are not authorized to access notices.");
}

    // GET: api/notices
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        try
        {
            var actor = GetNoticeActor();

            var notices = await _noticeService.GetAllAsync(actor);

            return Ok(notices);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // GET: api/notices/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        try
        {
            var actor = GetNoticeActor();

            var notice = await _noticeService.GetByIdAsync(
                id,
                actor);

            if (notice == null)
            {
                return NotFound(new
                {
                    message = "Notice not found."
                });
            }

            return Ok(notice);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // POST: api/notices
    [Authorize(Roles = "Admin,Teacher")]
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromForm] NoticeCreateDto dto)
    {
        try
        {
            var actor = GetNoticeActor();

            var notice = await _noticeService.CreateAsync(
                dto,
                actor);

            return CreatedAtAction(
                nameof(GetById),
                new { id = notice.Id },
                notice);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // PUT: api/notices/1
    [Authorize(Roles = "Admin,Teacher")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromForm] NoticeUpdateDto dto)
    {
        try
        {
            var actor = GetNoticeActor();

            var notice = await _noticeService.UpdateAsync(
                id,
                dto,
                actor);

            if (notice == null)
            {
                return NotFound(new
                {
                    message = "Notice not found."
                });
            }

            return Ok(notice);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // DELETE: api/notices/1
    [Authorize(Roles = "Admin,Teacher")]
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            var actor = GetNoticeActor();

            bool deleted = await _noticeService.DeleteAsync(
                id,
                actor);

            if (!deleted)
            {
                return NotFound(new
                {
                    message = "Notice not found."
                });
            }

            return Ok(new
            {
                message = "Notice deleted successfully."
            });
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
