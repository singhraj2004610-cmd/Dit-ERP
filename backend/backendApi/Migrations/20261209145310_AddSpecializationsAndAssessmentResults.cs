using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backendApi.Migrations
{
    /// <inheritdoc />
    public partial class AddSpecializationsAndAssessmentResults : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "SpecializationId",
                table: "Students",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "BucketName",
                table: "CurriculumCourses",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SpecializationId",
                table: "CurriculumCourses",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "CourseAssessmentComponentId",
                table: "Assessments",
                type: "int",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "CourseAssessmentSchemes",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseId = table.Column<int>(type: "int", nullable: false),
                    AcademicTermId = table.Column<int>(type: "int", nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false),
                    IsResultsPublished = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CourseAssessmentSchemes", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CourseAssessmentSchemes_AcademicTerms_AcademicTermId",
                        column: x => x.AcademicTermId,
                        principalTable: "AcademicTerms",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CourseAssessmentSchemes_Courses_CourseId",
                        column: x => x.CourseId,
                        principalTable: "Courses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Specializations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ProgramId = table.Column<int>(type: "int", nullable: false),
                    Code = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(150)", maxLength: 150, nullable: false),
                    IsActive = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Specializations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Specializations_Programs_ProgramId",
                        column: x => x.ProgramId,
                        principalTable: "Programs",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "StudentCourseEnrollments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    StudentId = table.Column<int>(type: "int", nullable: false),
                    ClassAssignmentId = table.Column<int>(type: "int", nullable: false),
                    RegistrationDate = table.Column<DateOnly>(type: "date", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_StudentCourseEnrollments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_StudentCourseEnrollments_ClassAssignments_ClassAssignmentId",
                        column: x => x.ClassAssignmentId,
                        principalTable: "ClassAssignments",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_StudentCourseEnrollments_Students_StudentId",
                        column: x => x.StudentId,
                        principalTable: "Students",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CourseAssessmentComponents",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseAssessmentSchemeId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ConductedMarks = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    Weightage = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    DisplayOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CourseAssessmentComponents", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CourseAssessmentComponents_CourseAssessmentSchemes_CourseAssessmentSchemeId",
                        column: x => x.CourseAssessmentSchemeId,
                        principalTable: "CourseAssessmentSchemes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "GradeCutoffs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CourseAssessmentSchemeId = table.Column<int>(type: "int", nullable: false),
                    MinimumPercentage = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    MaximumPercentage = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    Grade = table.Column<string>(type: "nvarchar(5)", maxLength: 5, nullable: false),
                    GradePoint = table.Column<decimal>(type: "decimal(4,2)", precision: 4, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GradeCutoffs", x => x.Id);
                    table.ForeignKey(
                        name: "FK_GradeCutoffs_CourseAssessmentSchemes_CourseAssessmentSchemeId",
                        column: x => x.CourseAssessmentSchemeId,
                        principalTable: "CourseAssessmentSchemes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Students_SpecializationId",
                table: "Students",
                column: "SpecializationId");

            migrationBuilder.CreateIndex(
                name: "IX_CurriculumCourses_SpecializationId",
                table: "CurriculumCourses",
                column: "SpecializationId");

            migrationBuilder.CreateIndex(
                name: "IX_Assessments_CourseAssessmentComponentId",
                table: "Assessments",
                column: "CourseAssessmentComponentId");

            migrationBuilder.CreateIndex(
                name: "IX_CourseAssessmentComponents_CourseAssessmentSchemeId",
                table: "CourseAssessmentComponents",
                column: "CourseAssessmentSchemeId");

            migrationBuilder.CreateIndex(
                name: "IX_CourseAssessmentSchemes_AcademicTermId",
                table: "CourseAssessmentSchemes",
                column: "AcademicTermId");

            migrationBuilder.CreateIndex(
                name: "IX_CourseAssessmentSchemes_CourseId_AcademicTermId",
                table: "CourseAssessmentSchemes",
                columns: new[] { "CourseId", "AcademicTermId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_GradeCutoffs_CourseAssessmentSchemeId",
                table: "GradeCutoffs",
                column: "CourseAssessmentSchemeId");

            migrationBuilder.CreateIndex(
                name: "IX_Specializations_ProgramId_Code",
                table: "Specializations",
                columns: new[] { "ProgramId", "Code" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourseEnrollments_ClassAssignmentId",
                table: "StudentCourseEnrollments",
                column: "ClassAssignmentId");

            migrationBuilder.CreateIndex(
                name: "IX_StudentCourseEnrollments_StudentId_ClassAssignmentId",
                table: "StudentCourseEnrollments",
                columns: new[] { "StudentId", "ClassAssignmentId" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Assessments_CourseAssessmentComponents_CourseAssessmentComponentId",
                table: "Assessments",
                column: "CourseAssessmentComponentId",
                principalTable: "CourseAssessmentComponents",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_CurriculumCourses_Specializations_SpecializationId",
                table: "CurriculumCourses",
                column: "SpecializationId",
                principalTable: "Specializations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Students_Specializations_SpecializationId",
                table: "Students",
                column: "SpecializationId",
                principalTable: "Specializations",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Assessments_CourseAssessmentComponents_CourseAssessmentComponentId",
                table: "Assessments");

            migrationBuilder.DropForeignKey(
                name: "FK_CurriculumCourses_Specializations_SpecializationId",
                table: "CurriculumCourses");

            migrationBuilder.DropForeignKey(
                name: "FK_Students_Specializations_SpecializationId",
                table: "Students");

            migrationBuilder.DropTable(
                name: "CourseAssessmentComponents");

            migrationBuilder.DropTable(
                name: "GradeCutoffs");

            migrationBuilder.DropTable(
                name: "Specializations");

            migrationBuilder.DropTable(
                name: "StudentCourseEnrollments");

            migrationBuilder.DropTable(
                name: "CourseAssessmentSchemes");

            migrationBuilder.DropIndex(
                name: "IX_Students_SpecializationId",
                table: "Students");

            migrationBuilder.DropIndex(
                name: "IX_CurriculumCourses_SpecializationId",
                table: "CurriculumCourses");

            migrationBuilder.DropIndex(
                name: "IX_Assessments_CourseAssessmentComponentId",
                table: "Assessments");

            migrationBuilder.DropColumn(
                name: "SpecializationId",
                table: "Students");

            migrationBuilder.DropColumn(
                name: "BucketName",
                table: "CurriculumCourses");

            migrationBuilder.DropColumn(
                name: "SpecializationId",
                table: "CurriculumCourses");

            migrationBuilder.DropColumn(
                name: "CourseAssessmentComponentId",
                table: "Assessments");
        }
    }
}
