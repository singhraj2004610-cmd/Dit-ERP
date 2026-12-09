
using Microsoft.EntityFrameworkCore;
using backendApi.Models;
using AcademicProgram = backendApi.Models.Program;

namespace backendApi.Data;

public class CollegeERPDbContext : DbContext
{
    public CollegeERPDbContext(
        DbContextOptions<CollegeERPDbContext> options)
        : base(options)
    {
    }

    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Teacher> Teachers => Set<Teacher>();
    public DbSet<Section> Sections => Set<Section>();
    public DbSet<Student> Students => Set<Student>();
    public DbSet<Course> Courses => Set<Course>();
    // Academic Structure
    public DbSet<AcademicProgram> Programs => Set<AcademicProgram>();

    public DbSet<AdmissionBatch> AdmissionBatches => Set<AdmissionBatch>();

    public DbSet<Specialization> Specializations => Set<Specialization>();

    public DbSet<AcademicYear> AcademicYears => Set<AcademicYear>();

    public DbSet<AcademicTerm> AcademicTerms => Set<AcademicTerm>();

    public DbSet<Curriculum> Curricula => Set<Curriculum>();

    public DbSet<CurriculumCourse> CurriculumCourses => Set<CurriculumCourse>();
    public DbSet<ClassAssignment> ClassAssignments => Set<ClassAssignment>();
    public DbSet<AttendanceSession> AttendanceSessions => Set<AttendanceSession>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<Assessment> Assessments => Set<Assessment>();
    public DbSet<Mark> Marks => Set<Mark>();

    public DbSet<CourseAssessmentScheme> CourseAssessmentSchemes
        => Set<CourseAssessmentScheme>();

    public DbSet<CourseAssessmentComponent> CourseAssessmentComponents
        => Set<CourseAssessmentComponent>();

    public DbSet<GradeCutoff> GradeCutoffs => Set<GradeCutoff>();
    public DbSet<StudentCourseEnrollment> StudentCourseEnrollments
        => Set<StudentCourseEnrollment>();
    public DbSet<Timetable> Timetables => Set<Timetable>();
    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<EmailOutbox> EmailOutbox => Set<EmailOutbox>();

    public DbSet<Notice> Notices => Set<Notice>();
    public DbSet<NoticeRecipient> NoticeRecipients => Set<NoticeRecipient>();
    public DbSet<NoticeReadStatus> NoticeReadStatuses => Set<NoticeReadStatus>();
    public DbSet<NoticeAttachment> NoticeAttachments => Set<NoticeAttachment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Department identity configuration
        modelBuilder.Entity<Department>()
            .Property(d => d.DepartmentId)
            .UseIdentityColumn();

        // Unique identifiers
        modelBuilder.Entity<Teacher>()
            .HasIndex(t => t.EmployeeId)
            .IsUnique();

        modelBuilder.Entity<Section>()
            .HasIndex(s => s.Code)
            .IsUnique();

        modelBuilder.Entity<Student>()
            .HasIndex(s => s.RollNumber)
            .IsUnique();

        modelBuilder.Entity<Student>()
          .HasIndex(s => s.SapId)
           .IsUnique()
          .HasFilter("[SapId] IS NOT NULL");

        modelBuilder.Entity<Student>()
  .HasIndex(s => s.AdmissionNumber)
  .IsUnique()
  .HasFilter("[AdmissionNumber] IS NOT NULL");

        modelBuilder.Entity<Course>()
            .HasIndex(c => c.Code)
            .IsUnique();

        modelBuilder.Entity<Department>()
            .HasIndex(d => d.DepartmentCode)
            .IsUnique();

        // Department relationships
        modelBuilder.Entity<Teacher>()
            .HasOne(t => t.Department)
            .WithMany(d => d.Teachers)
            .HasForeignKey(t => t.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Course>()
            .HasOne(c => c.Department)
            .WithMany(d => d.Courses)
            .HasForeignKey(c => c.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Section>()
            .HasOne(s => s.Department)
            .WithMany(d => d.Sections)
            .HasForeignKey(s => s.DepartmentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Ensure the HOD belongs to the same department.
        modelBuilder.Entity<Teacher>()
            .HasAlternateKey(t => new { t.Id, t.DepartmentId });

        modelBuilder.Entity<Department>()
            .HasOne(d => d.HODTeacher)
            .WithOne(t => t.HeadedDepartment)
            .HasForeignKey<Department>(
                d => new { d.HODTeacherId, d.DepartmentId })
            .HasPrincipalKey<Teacher>(
                t => new { t.Id, t.DepartmentId })
            .OnDelete(DeleteBehavior.Restrict);

        // A teacher can be HOD of only one department.
        modelBuilder.Entity<Department>()
            .HasIndex(d => d.HODTeacherId)
            .IsUnique()
            .HasFilter("[HODTeacherId] IS NOT NULL");

        // One teacher per course per section
        // Prevent duplicate course assignments within the same section and term.
        modelBuilder.Entity<ClassAssignment>()
            .HasIndex(a => new
            {
                a.CourseId,
                a.SectionId,
                a.AcademicTermId
            })
            .IsUnique()
            .HasFilter(null);

        // Attendance session uniqueness
        modelBuilder.Entity<AttendanceSession>()
            .HasIndex(a => new
            {
                a.ClassAssignmentId,
                a.AttendanceDate,
                a.Period
            })
            .IsUnique();

        // One attendance record per student per session
        modelBuilder.Entity<AttendanceRecord>()
            .HasIndex(a => new
            {
                a.AttendanceSessionId,
                a.StudentId
            })
            .IsUnique();

        // One assessment name per class assignment
        modelBuilder.Entity<Assessment>()
            .HasIndex(a => new
            {
                a.ClassAssignmentId,
                a.Name
            })
            .IsUnique();

        // One mark per student per assessment
        modelBuilder.Entity<Mark>()
            .HasIndex(m => new
            {
                m.AssessmentId,
                m.StudentId
            })
            .IsUnique();

        // Decimal precision
        modelBuilder.Entity<Assessment>()
            .Property(a => a.MaximumMarks)
            .HasPrecision(8, 2);

        modelBuilder.Entity<Mark>()
            .Property(m => m.ObtainedMarks)
            .HasPrecision(8, 2);

        // Student current semester defaults to Semester 1
        modelBuilder.Entity<Student>()
            .Property(s => s.CurrentSemester)
            .HasDefaultValue(1);

        // Student relationship
        modelBuilder.Entity<Student>()
            .HasOne(s => s.Section)
            .WithMany(s => s.Students)
            .HasForeignKey(s => s.SectionId)
            .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Student>()
    .Property(s => s.PreviousEducationScore)
    .HasPrecision(5, 2);

        // ClassAssignment relationships
        modelBuilder.Entity<ClassAssignment>()
            .HasOne(a => a.Teacher)
            .WithMany(t => t.ClassAssignments)
            .HasForeignKey(a => a.TeacherId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<ClassAssignment>()
            .HasOne(a => a.Course)
            .WithMany(c => c.ClassAssignments)
            .HasForeignKey(a => a.CourseId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<ClassAssignment>()
            .HasOne(a => a.Section)
            .WithMany(s => s.ClassAssignments)
            .HasForeignKey(a => a.SectionId)
            .OnDelete(DeleteBehavior.Restrict);

        // Timetable relationship
        modelBuilder.Entity<Timetable>()
            .HasOne(t => t.ClassAssignment)
            .WithMany(a => a.Timetables)
            .HasForeignKey(t => t.ClassAssignmentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Timetable time validation
        modelBuilder.Entity<Timetable>()
            .ToTable(t => t.HasCheckConstraint(
                "CK_Timetable_EndTime_After_StartTime",
                "[EndTime] > [StartTime]"));

        // Prevent duplicate timetable entries for the same assignment
        modelBuilder.Entity<Timetable>()
            .HasIndex(t => new
            {
                t.ClassAssignmentId,
                t.DayOfWeek,
                t.StartTime
            })
            .IsUnique();

        // AttendanceSession relationship
        modelBuilder.Entity<AttendanceSession>()
            .HasOne(a => a.ClassAssignment)
            .WithMany(c => c.AttendanceSessions)
            .HasForeignKey(a => a.ClassAssignmentId)
            .OnDelete(DeleteBehavior.Restrict);

        // AttendanceRecord relationships
        modelBuilder.Entity<AttendanceRecord>()
            .HasOne(a => a.AttendanceSession)
            .WithMany(s => s.AttendanceRecords)
            .HasForeignKey(a => a.AttendanceSessionId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<AttendanceRecord>()
            .HasOne(a => a.Student)
            .WithMany(s => s.AttendanceRecords)
            .HasForeignKey(a => a.StudentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Course assessment scheme relationships
        modelBuilder.Entity<CourseAssessmentScheme>()
            .HasOne(s => s.Course)
            .WithMany()
            .HasForeignKey(s => s.CourseId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<CourseAssessmentScheme>()
            .HasOne(s => s.AcademicTerm)
            .WithMany()
            .HasForeignKey(s => s.AcademicTermId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<CourseAssessmentScheme>()
            .HasIndex(s => new { s.CourseId, s.AcademicTermId })
            .IsUnique();

        modelBuilder.Entity<CourseAssessmentComponent>()
            .HasOne(c => c.CourseAssessmentScheme)
            .WithMany(s => s.Components)
            .HasForeignKey(c => c.CourseAssessmentSchemeId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<CourseAssessmentComponent>()
            .Property(c => c.ConductedMarks)
            .HasPrecision(8, 2);

        modelBuilder.Entity<CourseAssessmentComponent>()
            .Property(c => c.Weightage)
            .HasPrecision(5, 2);

        modelBuilder.Entity<GradeCutoff>()
            .HasOne(g => g.CourseAssessmentScheme)
            .WithMany(s => s.GradeCutoffs)
            .HasForeignKey(g => g.CourseAssessmentSchemeId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<GradeCutoff>()
            .Property(g => g.MinimumPercentage)
            .HasPrecision(5, 2);

        modelBuilder.Entity<GradeCutoff>()
            .Property(g => g.MaximumPercentage)
            .HasPrecision(5, 2);

        modelBuilder.Entity<GradeCutoff>()
            .Property(g => g.GradePoint)
            .HasPrecision(4, 2);

        // Assessment relationship
        modelBuilder.Entity<Assessment>()
            .HasOne(a => a.ClassAssignment)
            .WithMany(c => c.Assessments)
            .HasForeignKey(a => a.ClassAssignmentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Student course enrollment relationships
        modelBuilder.Entity<StudentCourseEnrollment>()
            .HasOne(e => e.Student)
            .WithMany(s => s.CourseEnrollments)
            .HasForeignKey(e => e.StudentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<StudentCourseEnrollment>()
            .HasOne(e => e.ClassAssignment)
            .WithMany(a => a.StudentEnrollments)
            .HasForeignKey(e => e.ClassAssignmentId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<StudentCourseEnrollment>()
            .HasIndex(e => new { e.StudentId, e.ClassAssignmentId })
            .IsUnique();

        // Assessment -> optional course assessment component
        modelBuilder.Entity<Assessment>()
            .HasOne(a => a.CourseAssessmentComponent)
            .WithMany(c => c.Assessments)
            .HasForeignKey(a => a.CourseAssessmentComponentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Mark relationships
        modelBuilder.Entity<Mark>()
            .HasOne(m => m.Assessment)
            .WithMany(a => a.Marks)
            .HasForeignKey(m => m.AssessmentId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Mark>()
            .HasOne(m => m.Student)
            .WithMany(s => s.Marks)
            .HasForeignKey(m => m.StudentId)
            .OnDelete(DeleteBehavior.Restrict);


        // Notice: Teacher who created the notice
        modelBuilder.Entity<Notice>()
            .HasOne(n => n.CreatedByTeacher)
            .WithMany()
            .HasForeignKey(n => n.CreatedByTeacherId)
            .OnDelete(DeleteBehavior.Restrict);

        // NoticeRecipient relationship
        modelBuilder.Entity<NoticeRecipient>()
            .HasOne(r => r.Notice)
            .WithMany(n => n.Recipients)
            .HasForeignKey(r => r.NoticeId)
            .OnDelete(DeleteBehavior.Cascade);

        // Prevent duplicate recipient targets for the same notice
        modelBuilder.Entity<NoticeRecipient>()
            .HasIndex(r => new
            {
                r.NoticeId,
                r.RecipientType,
                r.RecipientReferenceId
            })
            .IsUnique();

        // Prevent duplicate general audience targets.
        modelBuilder.Entity<NoticeRecipient>()
            .HasIndex(r => new
            {
                r.NoticeId,
                r.RecipientType
            })
            .IsUnique()
            .HasFilter("[RecipientReferenceId] IS NULL");

        // NoticeReadStatus: Notice relationship
        modelBuilder.Entity<NoticeReadStatus>()
            .HasOne(r => r.Notice)
            .WithMany(n => n.ReadStatuses)
            .HasForeignKey(r => r.NoticeId)
            .OnDelete(DeleteBehavior.Cascade);

        // NoticeReadStatus: Teacher relationship
        modelBuilder.Entity<NoticeReadStatus>()
            .HasOne(r => r.Teacher)
            .WithMany()
            .HasForeignKey(r => r.TeacherId)
            .OnDelete(DeleteBehavior.Restrict);

        // NoticeReadStatus: Student relationship
        modelBuilder.Entity<NoticeReadStatus>()
            .HasOne(r => r.Student)
            .WithMany()
            .HasForeignKey(r => r.StudentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Each read-status record must belong to exactly one recipient.
        modelBuilder.Entity<NoticeReadStatus>()
            .ToTable(t => t.HasCheckConstraint(
                "CK_NoticeReadStatuses_ExactlyOneRecipient",
                "(CASE WHEN [TeacherId] IS NOT NULL THEN 1 ELSE 0 END + " +
                "CASE WHEN [StudentId] IS NOT NULL THEN 1 ELSE 0 END) = 1"));

        // Prevent duplicate teacher read-status records.
        modelBuilder.Entity<NoticeReadStatus>()
            .HasIndex(r => new { r.NoticeId, r.TeacherId })
            .IsUnique()
            .HasFilter("[TeacherId] IS NOT NULL");

        // Prevent duplicate student read-status records.
        modelBuilder.Entity<NoticeReadStatus>()
            .HasIndex(r => new { r.NoticeId, r.StudentId })
            .IsUnique()
            .HasFilter("[StudentId] IS NOT NULL");

        // NoticeAttachment relationship
        modelBuilder.Entity<NoticeAttachment>()
            .HasOne(a => a.Notice)
            .WithMany(n => n.Attachments)
            .HasForeignKey(a => a.NoticeId)
            .OnDelete(DeleteBehavior.Cascade);

        // Validate attachment size: maximum 10 MB.
        modelBuilder.Entity<NoticeAttachment>()
            .ToTable(t => t.HasCheckConstraint(
                "CK_NoticeAttachments_FileSize",
                "[FileSize] > 0 AND [FileSize] <= 10485760"));

        // UserAccount configuration
        modelBuilder.Entity<UserAccount>()
            .HasIndex(u => u.NormalizedEmail)
            .IsUnique();

        // EmailOutbox configuration
        modelBuilder.Entity<EmailOutbox>()
            .HasIndex(e => new
            {
                e.Status,
                e.NextAttemptAtUtc
            });

        modelBuilder.Entity<UserAccount>()
            .HasIndex(u => u.TeacherId)
            .IsUnique()
            .HasFilter("[TeacherId] IS NOT NULL");

        modelBuilder.Entity<UserAccount>()
            .HasIndex(u => u.StudentId)
            .IsUnique()
            .HasFilter("[StudentId] IS NOT NULL");

        // Teacher account relationship
        modelBuilder.Entity<UserAccount>()
            .HasOne(u => u.Teacher)
            .WithMany()
            .HasForeignKey(u => u.TeacherId)
            .OnDelete(DeleteBehavior.Restrict);

        // Student account relationship
        modelBuilder.Entity<UserAccount>()
            .HasOne(u => u.Student)
            .WithMany()
            .HasForeignKey(u => u.StudentId)
            .OnDelete(DeleteBehavior.Restrict);

        // Validate account role and linked profile.
        modelBuilder.Entity<UserAccount>()
            .ToTable(t => t.HasCheckConstraint(
                "CK_UserAccounts_RoleProfile",
                "([Role] = 'Admin' AND [TeacherId] IS NULL AND [StudentId] IS NULL) OR " +
                "([Role] = 'Teacher' AND [TeacherId] IS NOT NULL AND [StudentId] IS NULL) OR " +
                "([Role] = 'Student' AND [TeacherId] IS NULL AND [StudentId] IS NOT NULL)"
            ));


        // ==========================================
        // ACADEMIC STRUCTURE RELATIONSHIPS
        // ==========================================

        // Program -> Department
        modelBuilder.Entity<AcademicProgram>()
             .HasOne(p => p.Department)
             .WithMany()
             .HasForeignKey(p => p.DepartmentId)
             .OnDelete(DeleteBehavior.Restrict);

        // Specialization -> Program
        modelBuilder.Entity<Specialization>()
            .HasOne(s => s.Program)
            .WithMany()
            .HasForeignKey(s => s.ProgramId)
            .OnDelete(DeleteBehavior.Restrict);

        // Student -> Specialization (optional)
        modelBuilder.Entity<Student>()
            .HasOne(s => s.Specialization)
            .WithMany(s => s.Students)
            .HasForeignKey(s => s.SpecializationId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        // CurriculumCourse -> Specialization (optional)
        modelBuilder.Entity<CurriculumCourse>()
            .HasOne(cc => cc.Specialization)
            .WithMany(s => s.CurriculumCourses)
            .HasForeignKey(cc => cc.SpecializationId)
            .IsRequired(false)
            .OnDelete(DeleteBehavior.Restrict);

        // AdmissionBatch -> Program
        modelBuilder.Entity<AdmissionBatch>()
            .HasOne(b => b.Program)
            .WithMany(p => p.AdmissionBatches)
            .HasForeignKey(b => b.ProgramId)
            .OnDelete(DeleteBehavior.Restrict);

        // AdmissionBatch -> Curriculum
        modelBuilder.Entity<AdmissionBatch>()
            .HasOne(b => b.Curriculum)
            .WithMany(c => c.AdmissionBatches)
            .HasForeignKey(b => b.CurriculumId)
            .OnDelete(DeleteBehavior.Restrict);

        // AcademicTerm -> AcademicYear
        modelBuilder.Entity<AcademicTerm>()
            .HasOne(t => t.AcademicYear)
            .WithMany(y => y.AcademicTerms)
            .HasForeignKey(t => t.AcademicYearId)
            .OnDelete(DeleteBehavior.Restrict);

        // Curriculum -> Program
        modelBuilder.Entity<Curriculum>()
            .HasOne(c => c.Program)
            .WithMany()
            .HasForeignKey(c => c.ProgramId)
            .OnDelete(DeleteBehavior.Restrict);

        // CurriculumCourse -> Curriculum
        modelBuilder.Entity<CurriculumCourse>()
            .HasOne(cc => cc.Curriculum)
            .WithMany(c => c.CurriculumCourses)
            .HasForeignKey(cc => cc.CurriculumId)
            .OnDelete(DeleteBehavior.Restrict);

        // CurriculumCourse -> Course
        modelBuilder.Entity<CurriculumCourse>()
            .HasOne(cc => cc.Course)
            .WithMany()
            .HasForeignKey(cc => cc.CourseId)
            .OnDelete(DeleteBehavior.Restrict);

        // Student -> AdmissionBatch
        modelBuilder.Entity<Student>()
            .HasOne(s => s.AdmissionBatch)
            .WithMany(b => b.Students)
            .HasForeignKey(s => s.AdmissionBatchId)
            .OnDelete(DeleteBehavior.Restrict);

        // ClassAssignment -> AcademicTerm
        modelBuilder.Entity<ClassAssignment>()
            .HasOne(a => a.AcademicTerm)
            .WithMany(t => t.ClassAssignments)
            .HasForeignKey(a => a.AcademicTermId)
            .OnDelete(DeleteBehavior.Restrict);


        // ==========================================
        // ACADEMIC STRUCTURE UNIQUE INDEXES
        // ==========================================

        modelBuilder.Entity<AcademicProgram>()
            .HasIndex(p => p.Code)
            .IsUnique();

        modelBuilder.Entity<Specialization>()
            .HasIndex(s => new { s.ProgramId, s.Code })
            .IsUnique();

        modelBuilder.Entity<AdmissionBatch>()
            .HasIndex(b => new { b.ProgramId, b.AdmissionYear })
            .IsUnique();

        modelBuilder.Entity<AcademicYear>()
            .HasIndex(y => y.Name)
            .IsUnique();

        modelBuilder.Entity<AcademicTerm>()
            .HasIndex(t => new { t.AcademicYearId, t.TermType })
            .IsUnique();

        modelBuilder.Entity<Curriculum>()
            .HasIndex(c => new { c.ProgramId, c.Version })
            .IsUnique();

        modelBuilder.Entity<CurriculumCourse>()
            .HasIndex(cc => new { cc.CurriculumId, cc.CourseId })
            .IsUnique();



    }

}
