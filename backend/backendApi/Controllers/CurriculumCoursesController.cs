
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs.CurriculumCourses;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]
public class CurriculumCoursesController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public CurriculumCoursesController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/CurriculumCourses/curriculum/1
    [HttpGet("curriculum/{curriculumId:int}")]
    public async Task<ActionResult<IEnumerable<CurriculumCourseResponseDto>>>
        GetCurriculumCourses(int curriculumId)
    {
        bool curriculumExists = await _context.Curricula
            .AnyAsync(c => c.Id == curriculumId);

        if (!curriculumExists)
        {
            return NotFound(new { message = "Curriculum not found." });
        }

        var courses = await GetResponseQuery()
            .Where(cc => cc.CurriculumId == curriculumId)
            .OrderBy(cc => cc.SemesterNumber)
            .ThenBy(cc => cc.CourseCode)
            .ToListAsync();

        return Ok(courses);
    }

    // POST: api/CurriculumCourses/1
    [HttpPost("{curriculumId:int}")]
    public async Task<ActionResult<CurriculumCourseResponseDto>>
        AddCourse(int curriculumId, [FromBody] CurriculumCourseRequestDto dto)
    {
        var curriculum = await _context.Curricula
            .Include(c => c.Program)
            .FirstOrDefaultAsync(c => c.Id == curriculumId);

        if (curriculum == null)
        {
            return NotFound(new { message = "Curriculum not found." });
        }

        string? specializationError = await ValidateSpecializationAsync(
            curriculumId, dto.SemesterNumber, dto.SpecializationId);

        if (specializationError != null)
        {
            return BadRequest(new { message = specializationError });
        }

        var course = await _context.Courses
            .FirstOrDefaultAsync(c => c.Id == dto.CourseId);

        if (course == null)
        {
            return BadRequest(new { message = "Course not found." });
        }

        if (course.DepartmentId != curriculum.Program.DepartmentId)
        {
            return BadRequest(new
            {
                message = "Course must belong to the same department as the curriculum program."
            });
        }

        bool alreadyAssigned = await _context.CurriculumCourses
            .AnyAsync(cc =>
                cc.CurriculumId == curriculumId &&
                cc.CourseId == dto.CourseId);

        if (alreadyAssigned)
        {
            return Conflict(new
            {
                message = "This course is already assigned to this curriculum."
            });
        }

        var curriculumCourse = new CurriculumCourse
        {
            CurriculumId = curriculumId,
            CourseId = dto.CourseId,
            SemesterNumber = dto.SemesterNumber,
            BucketName = dto.BucketName?.Trim(),
            SpecializationId = dto.SpecializationId,
            IsMandatory = dto.IsMandatory
        };

        _context.CurriculumCourses.Add(curriculumCourse);
        await _context.SaveChangesAsync();

        var response = await GetResponseQuery()
            .FirstAsync(cc => cc.Id == curriculumCourse.Id);

        return Ok(response);
    }

    // PUT: api/CurriculumCourses/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<CurriculumCourseResponseDto>>
        UpdateCourse(int id, [FromBody] CurriculumCourseRequestDto dto)
    {
        var curriculumCourse = await _context.CurriculumCourses
            .FirstOrDefaultAsync(cc => cc.Id == id);

        if (curriculumCourse == null)
        {
            return NotFound(new
            {
                message = "Curriculum course assignment not found."
            });
        }

        bool duplicate = await _context.CurriculumCourses
            .AnyAsync(cc =>
                cc.CurriculumId == curriculumCourse.CurriculumId &&
                cc.CourseId == dto.CourseId &&
                cc.Id != id);

        if (duplicate)
        {
            return Conflict(new
            {
                message = "This course is already assigned to this curriculum."
            });
        }

        var course = await _context.Courses
            .FirstOrDefaultAsync(c => c.Id == dto.CourseId);

        if (course == null)
        {
            return BadRequest(new { message = "Course not found." });
        }

        var curriculum = await _context.Curricula
            .Include(c => c.Program)
            .FirstAsync(c => c.Id == curriculumCourse.CurriculumId);

        if (course.DepartmentId != curriculum.Program.DepartmentId)
        {
            return BadRequest(new
            {
                message = "Course must belong to the same department as the curriculum program."
            });
        }

        string? specializationError = await ValidateSpecializationAsync(
            curriculumCourse.CurriculumId,
            dto.SemesterNumber,
            dto.SpecializationId);

        if (specializationError != null)
        {
            return BadRequest(new { message = specializationError });
        }

        curriculumCourse.CourseId = dto.CourseId;
        curriculumCourse.SemesterNumber = dto.SemesterNumber;
        curriculumCourse.BucketName = dto.BucketName?.Trim();
        curriculumCourse.SpecializationId = dto.SpecializationId;
        curriculumCourse.IsMandatory = dto.IsMandatory;

        await _context.SaveChangesAsync();

        var response = await GetResponseQuery()
            .FirstAsync(cc => cc.Id == id);

        return Ok(response);
    }

    // DELETE: api/CurriculumCourses/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> RemoveCourse(int id)
    {
        var curriculumCourse = await _context.CurriculumCourses
            .FirstOrDefaultAsync(cc => cc.Id == id);

        if (curriculumCourse == null)
        {
            return NotFound(new
            {
                message = "Curriculum course assignment not found."
            });
        }

        _context.CurriculumCourses.Remove(curriculumCourse);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Course removed from curriculum successfully."
        });
    }

    private async Task<string?> ValidateSpecializationAsync(
        int curriculumId,
        int semesterNumber,
        int? specializationId)
    {
        if (semesterNumber < 5 && specializationId.HasValue)
        {
            return "Specialization can only be assigned from Semester 5 onward.";
        }

        if (!specializationId.HasValue)
        {
            return null;
        }

        int programId = await _context.Curricula
            .Where(c => c.Id == curriculumId)
            .Select(c => c.ProgramId)
            .FirstAsync();

        bool valid = await _context.Specializations.AnyAsync(s =>
            s.Id == specializationId.Value &&
            s.ProgramId == programId &&
            s.IsActive);

        return valid
            ? null
            : "The selected specialization is inactive or does not belong to this program.";
    }

    private IQueryable<CurriculumCourseResponseDto> GetResponseQuery()
    {
        return _context.CurriculumCourses
            .AsNoTracking()
            .Select(cc => new CurriculumCourseResponseDto
            {
                Id = cc.Id,
                CurriculumId = cc.CurriculumId,
                CourseId = cc.CourseId,
                CourseCode = cc.Course.Code,
                CourseName = cc.Course.Name,
                Credits = cc.Course.Credits,
                SemesterNumber = cc.SemesterNumber,
                BucketName = cc.BucketName,
                SpecializationId = cc.SpecializationId,
                SpecializationName = cc.Specialization != null
                    ? cc.Specialization.Name
                    : null,
                IsMandatory = cc.IsMandatory
            });
    }
}
