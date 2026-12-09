
namespace backendApi.Models;

public class ClassAssignment
{
    public int Id { get; set; }

    public int TeacherId { get; set; }
    public Teacher Teacher { get; set; } = null!;

    public int CourseId { get; set; }
    public Course Course { get; set; } = null!;

    public int SectionId { get; set; }
    public Section Section { get; set; } = null!;
    public int? AcademicTermId { get; set; }

public AcademicTerm? AcademicTerm { get; set; }

    public ICollection<AttendanceSession> AttendanceSessions { get; set; }
        = new List<AttendanceSession>();

    public ICollection<Assessment> Assessments { get; set; }
        = new List<Assessment>();

    public ICollection<StudentCourseEnrollment> StudentEnrollments { get; set; }
        = new List<StudentCourseEnrollment>();

    public ICollection<Timetable> Timetables { get; set; }
= new List<Timetable>();
}
