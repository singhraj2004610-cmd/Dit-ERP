
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using backendApi.Data;
using backendApi.Models;
using backendApi.DTOs;

namespace backendApi.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AssessmentsController : ControllerBase
{
    private readonly CollegeERPDbContext _context;

    public AssessmentsController(CollegeERPDbContext context)
    {
        _context = context;
    }

    // GET: api/assessments
    [HttpGet]
    public async Task<ActionResult<IEnumerable<AssessmentResponseDto>>> GetAll()
    {
        var assessments = await _context.Assessments
            .AsNoTracking()
            .OrderBy(a => a.Name)
            .Select(a => new AssessmentResponseDto
            {
                Id = a.Id,
                ClassAssignmentId = a.ClassAssignmentId,
                CourseCode = a.ClassAssignment.Course.Code,
                CourseName = a.ClassAssignment.Course.Name,
                SectionId = a.ClassAssignment.SectionId,
                SectionCode = a.ClassAssignment.Section.Code,
                TeacherName = a.ClassAssignment.Teacher.FullName,
                Name = a.Name,
                MaximumMarks = a.MaximumMarks,
                TotalStudents = a.ClassAssignment.Section.Students.Count,
                MarksEntered = a.Marks.Count
            })
            .ToListAsync();

        return Ok(assessments);
    }

    // GET: api/assessments/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<AssessmentResponseDto>> GetById(int id)
    {
        var assessment = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.Id == id)
            .Select(a => new AssessmentResponseDto
            {
                Id = a.Id,
                ClassAssignmentId = a.ClassAssignmentId,
                CourseCode = a.ClassAssignment.Course.Code,
                CourseName = a.ClassAssignment.Course.Name,
                SectionId = a.ClassAssignment.SectionId,
                SectionCode = a.ClassAssignment.Section.Code,
                TeacherName = a.ClassAssignment.Teacher.FullName,
                Name = a.Name,
                MaximumMarks = a.MaximumMarks,
                TotalStudents = a.ClassAssignment.Section.Students.Count,
                MarksEntered = a.Marks.Count
            })
            .FirstOrDefaultAsync();

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        return Ok(assessment);
    }

    // GET: api/assessments/assignment/1
    [HttpGet("assignment/{assignmentId:int}")]
    public async Task<ActionResult<IEnumerable<AssessmentResponseDto>>>
        GetByAssignment(int assignmentId)
    {
        var assignmentExists = await _context.ClassAssignments
            .AnyAsync(a => a.Id == assignmentId);

        if (!assignmentExists)
            return NotFound(new { message = "Class assignment not found." });

        var assessments = await _context.Assessments
            .AsNoTracking()
            .Where(a => a.ClassAssignmentId == assignmentId)
            .OrderBy(a => a.Name)
            .Select(a => new AssessmentResponseDto
            {
                Id = a.Id,
                ClassAssignmentId = a.ClassAssignmentId,
                CourseCode = a.ClassAssignment.Course.Code,
                CourseName = a.ClassAssignment.Course.Name,
                SectionId = a.ClassAssignment.SectionId,
                SectionCode = a.ClassAssignment.Section.Code,
                TeacherName = a.ClassAssignment.Teacher.FullName,
                Name = a.Name,
                MaximumMarks = a.MaximumMarks,
                TotalStudents = a.ClassAssignment.Section.Students.Count,
                MarksEntered = a.Marks.Count
            })
            .ToListAsync();

        return Ok(assessments);
    }

    // POST: api/assessments
    [HttpPost]
    public async Task<ActionResult<AssessmentResponseDto>> Create(
        AssessmentRequestDto request)
    {
        var assignment = await _context.ClassAssignments
            .Include(a => a.Teacher)
            .Include(a => a.Course)
            .Include(a => a.Section)
            .FirstOrDefaultAsync(a => a.Id == request.ClassAssignmentId);

        if (assignment == null)
            return NotFound(new { message = "Class assignment not found." });

        if (!assignment.Teacher.IsActive)
            return BadRequest(new { message = "The assigned teacher is inactive." });

        if (!assignment.Section.IsActive)
            return BadRequest(new { message = "The assigned section is inactive." });

        var name = request.Name.Trim();

        if (string.IsNullOrWhiteSpace(name))
            return BadRequest(new { message = "Assessment name is required." });

        var duplicate = await _context.Assessments.AnyAsync(a =>
            a.ClassAssignmentId == request.ClassAssignmentId &&
            a.Name == name);

        if (duplicate)
            return Conflict(new
            {
                message = "An assessment with this name already exists for this class assignment."
            });

        var assessment = new Assessment
        {
            ClassAssignmentId = request.ClassAssignmentId,
            Name = name,
            MaximumMarks = request.MaximumMarks
        };

        _context.Assessments.Add(assessment);
        await _context.SaveChangesAsync();

        var response = new AssessmentResponseDto
        {
            Id = assessment.Id,
            ClassAssignmentId = assignment.Id,
            CourseCode = assignment.Course.Code,
            CourseName = assignment.Course.Name,
            SectionId = assignment.SectionId,
            SectionCode = assignment.Section.Code,
            TeacherName = assignment.Teacher.FullName,
            Name = assessment.Name,
            MaximumMarks = assessment.MaximumMarks,
            TotalStudents = await _context.Students.CountAsync(
                s => s.SectionId == assignment.SectionId),
            MarksEntered = 0
        };

        return CreatedAtAction(
            nameof(GetById),
            new { id = assessment.Id },
            response);
    }

    // PUT: api/assessments/1
    [HttpPut("{id:int}")]
    public async Task<ActionResult<AssessmentResponseDto>> Update(
        int id,
        AssessmentRequestDto request)
    {
        var assessment = await _context.Assessments
            .Include(a => a.Marks)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (assessment.ClassAssignmentId != request.ClassAssignmentId)
            return BadRequest(new
            {
                message = "An assessment cannot be moved to a different class assignment."
            });

        var name = request.Name.Trim();

        if (string.IsNullOrWhiteSpace(name))
            return BadRequest(new { message = "Assessment name is required." });

        var duplicate = await _context.Assessments.AnyAsync(a =>
            a.Id != id &&
            a.ClassAssignmentId == request.ClassAssignmentId &&
            a.Name == name);

        if (duplicate)
            return Conflict(new
            {
                message = "Another assessment with this name already exists for this class assignment."
            });

        var highestObtainedMarks = assessment.Marks
            .Select(m => m.ObtainedMarks)
            .DefaultIfEmpty(0)
            .Max();

        if (request.MaximumMarks < highestObtainedMarks)
            return BadRequest(new
            {
                message = $"Maximum marks cannot be lower than the highest marks already awarded ({highestObtainedMarks})."
            });

        assessment.Name = name;
        assessment.MaximumMarks = request.MaximumMarks;

        await _context.SaveChangesAsync();

        var assignment = await _context.ClassAssignments
            .Where(a => a.Id == assessment.ClassAssignmentId)
            .Select(a => new
            {
                a.Id,
                a.Course.Code,
                a.Course.Name,
                a.SectionId,
                SectionCode = a.Section.Code,
                TeacherName = a.Teacher.FullName,
                TotalStudents = a.Section.Students.Count
            })
            .FirstAsync();

        var response = new AssessmentResponseDto
        {
            Id = assessment.Id,
            ClassAssignmentId = assignment.Id,
            CourseCode = assignment.Code,
            CourseName = assignment.Name,
            SectionId = assignment.SectionId,
            SectionCode = assignment.SectionCode,
            TeacherName = assignment.TeacherName,
            Name = assessment.Name,
            MaximumMarks = assessment.MaximumMarks,
            TotalStudents = assignment.TotalStudents,
            MarksEntered = assessment.Marks.Count
        };

        return Ok(response);
    }

    // DELETE: api/assessments/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var assessment = await _context.Assessments
            .Include(a => a.Marks)
            .FirstOrDefaultAsync(a => a.Id == id);

        if (assessment == null)
            return NotFound(new { message = "Assessment not found." });

        if (assessment.Marks.Any())
            return Conflict(new
            {
                message = "Cannot delete this assessment because student marks already exist."
            });

        _context.Assessments.Remove(assessment);
        await _context.SaveChangesAsync();

        return Ok(new { message = "Assessment deleted successfully." });
    }
}
