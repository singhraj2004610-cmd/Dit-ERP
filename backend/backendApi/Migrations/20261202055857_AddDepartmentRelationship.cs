
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backendApi.Migrations
{
    public partial class AddDepartmentRelationship : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1. Create Departments table first
            migrationBuilder.CreateTable(
                name: "Departments",
                columns: table => new
                {
                    DepartmentId = table.Column<int>(
                        type: "int",
                        nullable: false),

                    DepartmentName = table.Column<string>(
                        type: "nvarchar(max)",
                        nullable: false),

                    DepartmentCode = table.Column<string>(
                        type: "nvarchar(450)",
                        nullable: false),

                    Description = table.Column<string>(
                        type: "nvarchar(max)",
                        nullable: true),

                    HODTeacherId = table.Column<int>(
                        type: "int",
                        nullable: true),

                    IsActive = table.Column<bool>(
                        type: "bit",
                        nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey(
                        "PK_Departments",
                        x => x.DepartmentId);
                });

            // 2. Insert the existing department
            migrationBuilder.InsertData(
                table: "Departments",
                columns: new[]
                {
                    "DepartmentId",
                    "DepartmentName",
                    "DepartmentCode",
                    "Description",
                    "HODTeacherId",
                    "IsActive"
                },
                values: new object[]
                {
                    1,
                    "Computer Science",
                    "CSE",
                    "Computer Science Department",
                    null,
                    true
                });

            // 3. Add DepartmentId to Teachers temporarily nullable
            migrationBuilder.AddColumn<int>(
                name: "DepartmentId",
                table: "Teachers",
                type: "int",
                nullable: true);

            // 4. Assign existing teachers to their departments
            migrationBuilder.Sql(@"
                UPDATE Teachers
                SET DepartmentId = Departments.DepartmentId
                FROM Teachers
                INNER JOIN Departments
                    ON Teachers.Department = Departments.DepartmentName;
            ");

            // 5. Make Teachers.DepartmentId required
            migrationBuilder.AlterColumn<int>(
                name: "DepartmentId",
                table: "Teachers",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            // 6. Add DepartmentId to Courses
            migrationBuilder.AddColumn<int>(
    name: "DepartmentId",
    table: "Courses",
    type: "int",
    nullable: false);

            // 7. Create composite unique key for HOD relationship
            migrationBuilder.AddUniqueConstraint(
                name: "AK_Teachers_Id_DepartmentId",
                table: "Teachers",
                columns: new[] { "Id", "DepartmentId" });

            // 8. Create indexes
            migrationBuilder.CreateIndex(
                name: "IX_Teachers_DepartmentId",
                table: "Teachers",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_Courses_DepartmentId",
                table: "Courses",
                column: "DepartmentId");

            migrationBuilder.CreateIndex(
                name: "IX_Departments_DepartmentCode",
                table: "Departments",
                column: "DepartmentCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Departments_HODTeacherId",
                table: "Departments",
                column: "HODTeacherId",
                unique: true,
                filter: "[HODTeacherId] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Departments_HODTeacherId_DepartmentId",
                table: "Departments",
                columns: new[] { "HODTeacherId", "DepartmentId" },
                unique: true,
                filter: "[HODTeacherId] IS NOT NULL");

            // 9. Create department relationships
            migrationBuilder.AddForeignKey(
                name: "FK_Courses_Departments_DepartmentId",
                table: "Courses",
                column: "DepartmentId",
                principalTable: "Departments",
                principalColumn: "DepartmentId",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.AddForeignKey(
                name: "FK_Teachers_Departments_DepartmentId",
                table: "Teachers",
                column: "DepartmentId",
                principalTable: "Departments",
                principalColumn: "DepartmentId",
                onDelete: ReferentialAction.Restrict);

            // 10. Create HOD relationship
            migrationBuilder.AddForeignKey(
                name: "FK_Departments_Teachers_HODTeacherId_DepartmentId",
                table: "Departments",
                columns: new[] { "HODTeacherId", "DepartmentId" },
                principalTable: "Teachers",
                principalColumns: new[] { "Id", "DepartmentId" },
                onDelete: ReferentialAction.Restrict);

            // 11. Remove old Department text column after data migration
            migrationBuilder.DropColumn(
                name: "Department",
                table: "Teachers");
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Restore the old Department column and its data
            migrationBuilder.AddColumn<string>(
                name: "Department",
                table: "Teachers",
                type: "nvarchar(150)",
                maxLength: 150,
                nullable: true);

            migrationBuilder.Sql(@"
                UPDATE Teachers
                SET Department = Departments.DepartmentName
                FROM Teachers
                INNER JOIN Departments
                    ON Teachers.DepartmentId = Departments.DepartmentId;
            ");

            // Remove foreign keys
            migrationBuilder.DropForeignKey(
                name: "FK_Departments_Teachers_HODTeacherId_DepartmentId",
                table: "Departments");

            migrationBuilder.DropForeignKey(
                name: "FK_Teachers_Departments_DepartmentId",
                table: "Teachers");

            migrationBuilder.DropForeignKey(
                name: "FK_Courses_Departments_DepartmentId",
                table: "Courses");

            // Remove indexes
            migrationBuilder.DropIndex(
                name: "IX_Departments_HODTeacherId",
                table: "Departments");

            migrationBuilder.DropIndex(
                name: "IX_Departments_HODTeacherId_DepartmentId",
                table: "Departments");

            migrationBuilder.DropIndex(
                name: "IX_Departments_DepartmentCode",
                table: "Departments");

            migrationBuilder.DropIndex(
                name: "IX_Teachers_DepartmentId",
                table: "Teachers");

            migrationBuilder.DropIndex(
                name: "IX_Courses_DepartmentId",
                table: "Courses");

            migrationBuilder.DropUniqueConstraint(
                name: "AK_Teachers_Id_DepartmentId",
                table: "Teachers");

            // Remove DepartmentId columns
            migrationBuilder.DropColumn(
                name: "DepartmentId",
                table: "Teachers");

            migrationBuilder.DropColumn(
                name: "DepartmentId",
                table: "Courses");

            // Remove Departments table
            migrationBuilder.DropTable(
                name: "Departments");
        }
    }
}
