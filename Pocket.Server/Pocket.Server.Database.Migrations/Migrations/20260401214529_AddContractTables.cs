using System;
using Microsoft.EntityFrameworkCore.Migrations;
using MySql.EntityFrameworkCore.Metadata;

#nullable disable

namespace Pocket.Server.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class AddContractTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Contract",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    CustomerOrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    OrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false),
                    CustomerName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: false),
                    DeliveryDate = table.Column<DateTime>(type: "datetime(6)", nullable: true),
                    OrderType = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Saler = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Spec = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    GreyFabricOrigin = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    GreyFabricWeight = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    FinishedWeight = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    GreyInputQty = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    FinishedPackageQty = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    SafetyStandard = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    DyeingProcess = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    FinishedWidth = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    ColorLightSource = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    BreakingStrength = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    TearStrength = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    WashFastness = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Shrinkage = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Rubbing = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Drying = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    PHValue = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    EdgeDiff = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    PackageMethod = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    PaperTubeThickness = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    TubeInnerDiameter = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    PlasticFilm = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    PackageRollQty = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    MarkContent = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true),
                    MarkAttachment = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true),
                    LabelInfo = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    CutGrade = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Remark = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    SalesApproveUserId = table.Column<long>(type: "bigint", nullable: true),
                    SalesApproveUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    SalesApproveTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    ChiefApproveUserId = table.Column<long>(type: "bigint", nullable: true),
                    ChiefApproveUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    ChiefApproveTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    ProductionApproveUserId = table.Column<long>(type: "bigint", nullable: true),
                    ProductionApproveUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    ProductionApproveTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Contract", x => x.Id);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "ContractColor",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    ContractId = table.Column<long>(type: "bigint", nullable: false),
                    Name = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Assessment = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    DemandQty = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    InputQty = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    PreQuotePrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    OrderPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    AccumulatedInput = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    FirstGradeRate = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    CompletionStatus = table.Column<int>(type: "int", nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ContractColor", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ContractColor_Contract_ContractId",
                        column: x => x.ContractId,
                        principalTable: "Contract",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Contract_OrderNo",
                table: "Contract",
                column: "OrderNo",
                unique: true,
                filter: "`IsDeleted` = 0");

            migrationBuilder.CreateIndex(
                name: "IX_ContractColor_ContractId",
                table: "ContractColor",
                column: "ContractId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ContractColor");

            migrationBuilder.DropTable(
                name: "Contract");
        }
    }
}
