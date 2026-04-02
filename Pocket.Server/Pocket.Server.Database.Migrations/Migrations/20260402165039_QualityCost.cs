using System;
using Microsoft.EntityFrameworkCore.Migrations;
using MySql.EntityFrameworkCore.Metadata;

#nullable disable

namespace Pocket.Server.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class QualityCost : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<string>(
                name: "CompletionStatus",
                table: "ContractColor",
                type: "varchar(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "Cost",
                table: "ContractColor",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "CumulativeFirstGrade",
                table: "ContractColor",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "CumulativeTotal",
                table: "ContractColor",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: false,
                defaultValue: 0m);

            migrationBuilder.AddColumn<decimal>(
                name: "OtherCost",
                table: "ContractColor",
                type: "decimal(18,2)",
                precision: 18,
                scale: 2,
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "RowVersion",
                table: "ContractColor",
                type: "longblob",
                rowVersion: true,
                nullable: true)
                .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.ComputedColumn);

            migrationBuilder.CreateTable(
                name: "MaterialConsumption",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    ColorId = table.Column<long>(type: "bigint", nullable: false),
                    MaterialId = table.Column<long>(type: "bigint", nullable: false),
                    MaterialPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    ConsumedQty = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    OperatorName = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MaterialConsumption", x => x.Id);
                    table.ForeignKey(
                        name: "FK_MaterialConsumption_ContractColor_ColorId",
                        column: x => x.ColorId,
                        principalTable: "ContractColor",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_MaterialConsumption_Material_MaterialId",
                        column: x => x.MaterialId,
                        principalTable: "Material",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "WarehouseEntry",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    ContractId = table.Column<long>(type: "bigint", nullable: false),
                    OrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    ColorId = table.Column<long>(type: "bigint", nullable: false),
                    ColorName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    RollFirstGrade = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    RollCount = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: false),
                    GradedProduct = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    SeparateFabric = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    Rework = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    InternalTransfer = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    MillDowngrade = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    EdgeFabric = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    PendingRedye = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    RedyeReason = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    GradeReason = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    OperatorName = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    EntryDate = table.Column<DateTimeOffset>(type: "datetime", nullable: false),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WarehouseEntry", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WarehouseEntry_ContractColor_ColorId",
                        column: x => x.ColorId,
                        principalTable: "ContractColor",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WarehouseEntry_Contract_ContractId",
                        column: x => x.ContractId,
                        principalTable: "Contract",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_MaterialConsumption_ColorId",
                table: "MaterialConsumption",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_MaterialConsumption_MaterialId",
                table: "MaterialConsumption",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseEntry_ColorId",
                table: "WarehouseEntry",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseEntry_ContractId_ColorId",
                table: "WarehouseEntry",
                columns: new[] { "ContractId", "ColorId" });

            migrationBuilder.CreateIndex(
                name: "IX_WarehouseEntry_EntryDate",
                table: "WarehouseEntry",
                column: "EntryDate");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "MaterialConsumption");

            migrationBuilder.DropTable(
                name: "WarehouseEntry");

            migrationBuilder.DropColumn(
                name: "Cost",
                table: "ContractColor");

            migrationBuilder.DropColumn(
                name: "CumulativeFirstGrade",
                table: "ContractColor");

            migrationBuilder.DropColumn(
                name: "CumulativeTotal",
                table: "ContractColor");

            migrationBuilder.DropColumn(
                name: "OtherCost",
                table: "ContractColor");

            migrationBuilder.DropColumn(
                name: "RowVersion",
                table: "ContractColor");

            migrationBuilder.AlterColumn<int>(
                name: "CompletionStatus",
                table: "ContractColor",
                type: "int",
                nullable: true,
                oldClrType: typeof(string),
                oldType: "varchar(20)",
                oldMaxLength: 20,
                oldNullable: true);
        }
    }
}
