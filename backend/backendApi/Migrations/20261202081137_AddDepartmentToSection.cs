using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace backendApi.Migrations
{
    /// <inheritdoc />
    public partial class AddDepartmentToSection : Migration
    {
        /// <inheritdoc />
      protected override void Up(MigrationBuilder migrationBuilder)
{
    // Initially add DepartmentId as nullable.
    migrationBuilder.AddColumn<int>(
        name: "DepartmentId",
        table: "Sections",
        type: "int",
        nullable: true);

    // Assign existing sections to Computer Science.
    migrationBuilder.Sql(
        "UPDATE [Sections] SET [DepartmentId] = 1;");

    // Make DepartmentId mandatory.
    migrationBuilder.AlterColumn<int>(
        name: "DepartmentId",
        table: "Sections",
        type: "int",
        nullable: false,
        oldClrType: typeof(int),
        oldType: "int",
        oldNullable: true);

    // Create index.
    migrationBuilder.CreateIndex(
        name: "IX_Sections_DepartmentId",
        table: "Sections",
        column: "DepartmentId");

    // Create foreign key.
    migrationBuilder.AddForeignKey(
        name: "FK_Sections_Departments_DepartmentId",
        table: "Sections",
        column: "DepartmentId",
        principalTable: "Departments",
        principalColumn: "DepartmentId",
        onDelete: ReferentialAction.Restrict);
}

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Sections_Departments_DepartmentId",
                table: "Sections");

            migrationBuilder.DropIndex(
                name: "IX_Sections_DepartmentId",
                table: "Sections");

            migrationBuilder.DropColumn(
                name: "DepartmentId",
                table: "Sections");
        }
    }
}
