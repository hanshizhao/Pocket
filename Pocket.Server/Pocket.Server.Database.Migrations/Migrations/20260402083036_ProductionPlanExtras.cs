using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Pocket.Server.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class ProductionPlanExtras : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "IsDeleted",
                table: "ProductionPlan",
                type: "tinyint(1)",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "SchedulingStatus",
                table: "ContractColor",
                type: "varchar(20)",
                maxLength: 20,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IsDeleted",
                table: "ProductionPlan");

            migrationBuilder.DropColumn(
                name: "SchedulingStatus",
                table: "ContractColor");
        }
    }
}
