
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backendApi.Migrations
{
    public partial class EnforceOneTeacherPerCourseSection : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Remove old CourseId index if it exists.
            migrationBuilder.Sql(@"
                IF EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_CourseId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                DROP INDEX IX_ClassAssignments_CourseId
                ON dbo.ClassAssignments;
            ");

            // Remove old composite index if it exists.
            migrationBuilder.Sql(@"
                IF EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_TeacherId_CourseId_SectionId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                DROP INDEX IX_ClassAssignments_TeacherId_CourseId_SectionId
                ON dbo.ClassAssignments;
            ");

            // Enforce one teacher per course per section.
            migrationBuilder.Sql(@"
                IF NOT EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_CourseId_SectionId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                CREATE UNIQUE INDEX IX_ClassAssignments_CourseId_SectionId
                ON dbo.ClassAssignments (CourseId, SectionId);
            ");

            // Ensure TeacherId has a supporting index.
            migrationBuilder.Sql(@"
                IF NOT EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_TeacherId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                CREATE INDEX IX_ClassAssignments_TeacherId
                ON dbo.ClassAssignments (TeacherId);
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                IF EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_CourseId_SectionId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                DROP INDEX IX_ClassAssignments_CourseId_SectionId
                ON dbo.ClassAssignments;
            ");

            migrationBuilder.Sql(@"
                IF EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_TeacherId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                DROP INDEX IX_ClassAssignments_TeacherId
                ON dbo.ClassAssignments;
            ");

            migrationBuilder.Sql(@"
                IF NOT EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_CourseId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                CREATE INDEX IX_ClassAssignments_CourseId
                ON dbo.ClassAssignments (CourseId);
            ");

            migrationBuilder.Sql(@"
                IF NOT EXISTS (
                    SELECT 1 FROM sys.indexes
                    WHERE name = 'IX_ClassAssignments_TeacherId_CourseId_SectionId'
                    AND object_id = OBJECT_ID('dbo.ClassAssignments')
                )
                CREATE UNIQUE INDEX IX_ClassAssignments_TeacherId_CourseId_SectionId
                ON dbo.ClassAssignments (TeacherId, CourseId, SectionId);
            ");
        }
    }
}
