
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MarksController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public MarksController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/marks/assessment/1
    [HttpGet("assessment/{assessmentId:int}")]
    public async Task<ActionResult<IEnumerable<MarkResponseDto>>>
        GetByAssessment(int assessmentId)
    {
        var assessmentExists = await _context.Assessments
            .AnyAsync(a => a.Id == assessmentId);

        if (!assessmentExists)
            return NotFound(new { message = "Assessment not found." });

        var marks = await _context.Marks
            .AsNoTracking()
            .Where(m => m.AssessmentId == assessmentId)
            .OrderBy(m => m.Student.RollNumber)
            .Select(m => new MarkResponseDto
            {
                Id = m.Id,
                AssessmentId = m.AssessmentId,
                AssessmentName = m.Assessment.Name,
                MaximumMarks = m.Assessment.MaximumMarks,
                StudentId = m.StudentId,
                RollNumber = m.Student.RollNumber,
                StudentName = m.Student.FullName,
                ObtainedMarks = m.ObtainedMarks
            })
            .ToListAsync();

        return Ok(marks);
    }

    // GET: api/marks/assessment/1/students
    // Returns all eligible students and their existing marks, if entered.
    [HttpGet("assessment/{assessmentId:int}/students")]
    public async Task<IActionResult> GetEligibleStudents(int assessmentId)
    {
        var assessment = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.Id == assessmentId)
            .Select(a => new
            {
                a.Id,
                a.MaximumMarks,
                SectionId = a.ClassAssignment.SectionId
            })
            .FirstOrDefaultAsync();

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        var students = await _context.Students
            .AsNoTracking()
            .Where(s => s.SectionId == assessment.SectionId)
            .OrderBy(s => s.RollNumber)
            .Select(s => new
            {
                s.Id,
                s.RollNumber,
                s.FullName,
                MarkId = s.Marks
                    .Where(m => m.AssessmentId == assessmentId)
                    .Select(m => (int?)m.Id)
                    .FirstOrDefault(),
                ObtainedMarks = s.Marks
                    .Where(m => m.AssessmentId == assessmentId)
                    .Select(m => (decimal?)m.ObtainedMarks)
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(new
        {
            assessmentId = assessment.Id,
            maximumMarks = assessment.MaximumMarks,
            students
        });
    }

    // GET: api/marks/student/1
    [HttpGet("student/{studentId:int}")]
    public async Task<ActionResult<IEnumerable<MarkResponseDto>>>
        GetByStudent(int studentId)
    {
        var studentExists = await _context.Students
            .AnyAsync(s => s.Id == studentId);

        if (!studentExists)
            return NotFound(new { message = "Student not found." });

        var marks = await _context.Marks
            .AsNoTracking()
            .Where(m => m.StudentId == studentId)
            .OrderBy(m => m.Assessment.Name)
            .Select(m => new MarkResponseDto
            {
                Id = m.Id,
                AssessmentId = m.AssessmentId,
                AssessmentName = m.Assessment.Name,
                MaximumMarks = m.Assessment.MaximumMarks,
                StudentId = m.StudentId,
                RollNumber = m.Student.RollNumber,
                StudentName = m.Student.FullName,
                ObtainedMarks = m.ObtainedMarks
            })
            .ToListAsync();

        return Ok(marks);
    }

    // POST: api/marks/assessment/1
    // Submit marks for multiple students.
    [HttpPost("assessment/{assessmentId:int}")]
    public async Task<IActionResult> SubmitMarks(
        int assessmentId,
        MarkRequestDto request)
    {
        var assessment = await _context.Assessments
            .AsNoTracking()
            .FirstOrDefaultAsync(a => a.Id == assessmentId);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (request.Records == null || request.Records.Count == 0)
            return BadRequest(new { message = "At least one student mark is required." });

        var duplicateIds = request.Records
            .GroupBy(r => r.StudentId)
            .Where(g => g.Count() > 1)
            .Select(g => g.Key)
            .ToList();

        if (duplicateIds.Count > 0)
            return BadRequest(new
            {
                message = "Duplicate student IDs found in the request.",
                studentIds = duplicateIds
            });

        var invalidMarks = request.Records
            .Where(r =>
                r.ObtainedMarks < 0 ||
                r.ObtainedMarks > assessment.MaximumMarks)
            .Select(r => new
            {
                r.StudentId,
                r.ObtainedMarks
            })
            .ToList();

        if (invalidMarks.Count > 0)
            return BadRequest(new
            {
                message = $"Obtained marks must be between 0 and {assessment.MaximumMarks}.",
                invalidMarks
            });

        var studentIds = request.Records
            .Select(r => r.StudentId)
            .ToList();

        var eligibleStudentIds = await _context.Students
            .Where(s => s.SectionId ==
                _context.Assessments
                    .Where(a => a.Id == assessmentId)
                    .Select(a => a.ClassAssignment.SectionId)
                    .FirstOrDefault())
            .Select(s => s.Id)
            .ToListAsync();

        var invalidStudentIds = studentIds
            .Except(eligibleStudentIds)
            .ToList();

        if (invalidStudentIds.Count > 0)
            return BadRequest(new
            {
                message = "Some students do not belong to the section assigned to this assessment.",
                studentIds = invalidStudentIds
            });

        var existingStudentIds = await _context.Marks
            .Where(m =>
                m.AssessmentId == assessmentId &&
                studentIds.Contains(m.StudentId))
            .Select(m => m.StudentId)
            .ToListAsync();

        if (existingStudentIds.Count > 0)
            return Conflict(new
            {
                message = "Marks have already been entered for some students. Use the update endpoint to correct existing marks.",
                studentIds = existingStudentIds
            });

        var marks = request.Records.Select(r => new Mark
        {
            AssessmentId = assessmentId,
            StudentId = r.StudentId,
            ObtainedMarks = r.ObtainedMarks
        }).ToList();

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            _context.Marks.AddRange(marks);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (DbUpdateException)
        {
            await transaction.RollbackAsync();

            return Conflict(new
            {
                message = "Marks could not be submitted. A duplicate mark record may already exist."
            });
        }

        return Ok(new
        {
            message = "Marks submitted successfully.",
            assessmentId,
            totalRecords = marks.Count
        });
    }

    // PUT: api/marks/1
    // Correct an individual student's marks.
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateMark(
        int id,
        MarkUpdateRequestDto request)
    {
        var mark = await _context.Marks
            .Include(m => m.Assessment)
            .FirstOrDefaultAsync(m => m.Id == id);

        if (mark == null)
            return NotFound(new { message = "Mark record not found." });

        if (request.ObtainedMarks < 0 ||
            request.ObtainedMarks > mark.Assessment.MaximumMarks)
        {
            return BadRequest(new
            {
                message = $"Obtained marks must be between 0 and {mark.Assessment.MaximumMarks}."
            });
        }

        mark.ObtainedMarks = request.ObtainedMarks;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Marks updated successfully.",
            mark.Id,
            mark.AssessmentId,
            mark.StudentId,
            mark.ObtainedMarks,
            mark.Assessment.MaximumMarks
        });
    }
}
