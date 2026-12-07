
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backendApi.Migrations
{
    public partial class FixDepartmentIdIdentity : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                -- Remove all foreign keys involving Departments.
                ALTER TABLE dbo.Courses
                DROP CONSTRAINT FK_Courses_Departments_DepartmentId;

                ALTER TABLE dbo.Teachers
                DROP CONSTRAINT FK_Teachers_Departments_DepartmentId;

                ALTER TABLE dbo.Sections
                DROP CONSTRAINT FK_Sections_Departments_DepartmentId;

                ALTER TABLE dbo.Departments
                DROP CONSTRAINT FK_Departments_Teachers_HODTeacherId_DepartmentId;

                -- Create the replacement table with IDENTITY.
                CREATE TABLE dbo.Departments_New
                (
                    DepartmentId int IDENTITY(1,1) NOT NULL,
                    DepartmentName nvarchar(max) NOT NULL,
                    DepartmentCode nvarchar(450) NOT NULL,
                    Description nvarchar(max) NULL,
                    HODTeacherId int NULL,
                    IsActive bit NOT NULL,

                    CONSTRAINT PK_Departments_New
                        PRIMARY KEY CLUSTERED (DepartmentId)
                );

                -- Preserve existing DepartmentId values.
                SET IDENTITY_INSERT dbo.Departments_New ON;

                INSERT INTO dbo.Departments_New
                (
                    DepartmentId,
                    DepartmentName,
                    DepartmentCode,
                    Description,
                    HODTeacherId,
                    IsActive
                )
                SELECT
                    DepartmentId,
                    DepartmentName,
                    DepartmentCode,
                    Description,
                    HODTeacherId,
                    IsActive
                FROM dbo.Departments;

                SET IDENTITY_INSERT dbo.Departments_New OFF;

                -- Next generated ID will be 2.
                DBCC CHECKIDENT ('dbo.Departments_New', RESEED, 1);

                -- Replace the original table.
                DROP TABLE dbo.Departments;

                EXEC sp_rename
                    'dbo.Departments_New',
                    'Departments';

                EXEC sp_rename
                    'dbo.PK_Departments_New',
                    'PK_Departments',
                    'OBJECT';

                -- Restore Department indexes.
                CREATE UNIQUE NONCLUSTERED INDEX
                    IX_Departments_DepartmentCode
                ON dbo.Departments (DepartmentCode);

                CREATE UNIQUE NONCLUSTERED INDEX
                    IX_Departments_HODTeacherId
                ON dbo.Departments (HODTeacherId)
                WHERE HODTeacherId IS NOT NULL;

                CREATE UNIQUE NONCLUSTERED INDEX
                    IX_Departments_HODTeacherId_DepartmentId
                ON dbo.Departments (HODTeacherId, DepartmentId)
                WHERE HODTeacherId IS NOT NULL;

                -- Restore Department foreign keys.
                ALTER TABLE dbo.Courses
                ADD CONSTRAINT FK_Courses_Departments_DepartmentId
                FOREIGN KEY (DepartmentId)
                REFERENCES dbo.Departments (DepartmentId)
                ON DELETE NO ACTION;

                ALTER TABLE dbo.Teachers
                ADD CONSTRAINT FK_Teachers_Departments_DepartmentId
                FOREIGN KEY (DepartmentId)
                REFERENCES dbo.Departments (DepartmentId)
                ON DELETE NO ACTION;

                ALTER TABLE dbo.Sections
                ADD CONSTRAINT FK_Sections_Departments_DepartmentId
                FOREIGN KEY (DepartmentId)
                REFERENCES dbo.Departments (DepartmentId)
                ON DELETE NO ACTION;

                -- Restore the composite HOD relationship.
                ALTER TABLE dbo.Departments
                ADD CONSTRAINT FK_Departments_Teachers_HODTeacherId_DepartmentId
                FOREIGN KEY (HODTeacherId, DepartmentId)
                REFERENCES dbo.Teachers (Id, DepartmentId)
                ON DELETE NO ACTION;
            ");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
                -- Remove foreign keys involving Departments.
                ALTER TABLE dbo.Courses
                DROP CONSTRAINT FK_Courses_Departments_DepartmentId;

                ALTER TABLE dbo.Teachers
                DROP CONSTRAINT FK_Teachers_Departments_DepartmentId;

                ALTER TABLE dbo.Sections
                DROP CONSTRAINT FK_Sections_Departments_DepartmentId;

                ALTER TABLE dbo.Departments
                DROP CONSTRAINT FK_Departments_Teachers_HODTeacherId_DepartmentId;

                -- Recreate the original non-identity table.
                CREATE TABLE dbo.Departments_Old
                (
                    DepartmentId int NOT NULL,
                    DepartmentName nvarchar(max) NOT NULL,
                    DepartmentCode nvarchar(450) NOT NULL,
                    Description nvarchar(max) NULL,
                    HODTeacherId int NULL,
                    IsActive bit NOT NULL,

                    CONSTRAINT PK_Departments_Old
                        PRIMARY KEY CLUSTERED (DepartmentId)
                );

                INSERT INTO dbo.Departments_Old
                (
                    DepartmentId,
                    DepartmentName,
                    DepartmentCode,
                    Description,
                    HODTeacherId,
                    IsActive
                )
                SELECT
                    DepartmentId,
                    DepartmentName,
                    DepartmentCode,
                    Description,
                    HODTeacherId,
                    IsActive
                FROM dbo.Departments;

                DROP TABLE dbo.Departments;

                EXEC sp_rename
                    'dbo.Departments_Old',
                    'Departments';

                EXEC sp_rename
                    'dbo.PK_Departments_Old',
                    'PK_Departments',
                    'OBJECT';

                -- Restore indexes.
                CREATE UNIQUE NONCLUSTERED INDEX
                    IX_Departments_DepartmentCode
                ON dbo.Departments (DepartmentCode);

                CREATE UNIQUE NONCLUSTERED INDEX
                    IX_Departments_HODTeacherId
                ON dbo.Departments (HODTeacherId)
                WHERE HODTeacherId IS NOT NULL;

                CREATE UNIQUE NONCLUSTERED INDEX
                    IX_Departments_HODTeacherId_DepartmentId
                ON dbo.Departments (HODTeacherId, DepartmentId)
                WHERE HODTeacherId IS NOT NULL;

                -- Restore foreign keys.
                ALTER TABLE dbo.Courses
                ADD CONSTRAINT FK_Courses_Departments_DepartmentId
                FOREIGN KEY (DepartmentId)
                REFERENCES dbo.Departments (DepartmentId)
                ON DELETE NO ACTION;

                ALTER TABLE dbo.Teachers
                ADD CONSTRAINT FK_Teachers_Departments_DepartmentId
                FOREIGN KEY (DepartmentId)
                REFERENCES dbo.Departments (DepartmentId)
                ON DELETE NO ACTION;

                ALTER TABLE dbo.Sections
                ADD CONSTRAINT FK_Sections_Departments_DepartmentId
                FOREIGN KEY (DepartmentId)
                REFERENCES dbo.Departments (DepartmentId)
                ON DELETE NO ACTION;

                ALTER TABLE dbo.Departments
                ADD CONSTRAINT FK_Departments_Teachers_HODTeacherId_DepartmentId
                FOREIGN KEY (HODTeacherId, DepartmentId)
                REFERENCES dbo.Teachers (Id, DepartmentId)
                ON DELETE NO ACTION;
            ");
        }
    }
}
