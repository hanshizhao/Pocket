using System;
using Microsoft.EntityFrameworkCore.Migrations;
using MySql.EntityFrameworkCore.Metadata;

#nullable disable

namespace Pocket.Server.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class Production : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Formula",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    ColorId = table.Column<long>(type: "bigint", nullable: false),
                    OrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Customer = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Spec = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    Shade = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    LightSource = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    BatchCount = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    GreyFabric = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Equipment = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Speed = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Type = table.Column<int>(type: "int", nullable: false),
                    Volume = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    SemiContinuous = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    LevelingAgentTime = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    MotherAlkali = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    InsurancePowder = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    FluePowder = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Catalyst = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    FixingAgentTime = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    AntiWrinkle = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    WhiteningAgent = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    SampleRemark = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true),
                    Rework = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    SampleApproval = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    PostDate = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false, defaultValue: false),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Formula", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Formula_ContractColor_ColorId",
                        column: x => x.ColorId,
                        principalTable: "ContractColor",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "ProductionPlan",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    PlanDate = table.Column<DateTimeOffset>(type: "datetime", nullable: false),
                    ContractId = table.Column<long>(type: "bigint", nullable: false),
                    ColorId = table.Column<long>(type: "bigint", nullable: false),
                    CustomerName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    OrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Spec = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    ColorName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    DemandQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    InputQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    Remark = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProductionPlan", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProductionPlan_ContractColor_ColorId",
                        column: x => x.ColorId,
                        principalTable: "ContractColor",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ProductionPlan_Contract_ContractId",
                        column: x => x.ContractId,
                        principalTable: "Contract",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "WeighingTask",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    WorkId = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    OrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    ColorId = table.Column<long>(type: "bigint", nullable: false),
                    ColorName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    EquipmentName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    PlanQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    BinQuantities = table.Column<string>(type: "longtext", nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    OperatorId = table.Column<long>(type: "bigint", nullable: true),
                    OperatorName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    PrintCount = table.Column<int>(type: "int", nullable: false),
                    SubmitTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WeighingTask", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WeighingTask_ContractColor_ColorId",
                        column: x => x.ColorId,
                        principalTable: "ContractColor",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "FormulaAuxiliary",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    FormulaId = table.Column<long>(type: "bigint", nullable: false),
                    MaterialId = table.Column<long>(type: "bigint", nullable: false),
                    Usage = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FormulaAuxiliary", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FormulaAuxiliary_Formula_FormulaId",
                        column: x => x.FormulaId,
                        principalTable: "Formula",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FormulaAuxiliary_Material_MaterialId",
                        column: x => x.MaterialId,
                        principalTable: "Material",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "FormulaDye",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    FormulaId = table.Column<long>(type: "bigint", nullable: false),
                    MaterialId = table.Column<long>(type: "bigint", nullable: false),
                    Usage = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    Concentration = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    OriginalConc = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FormulaDye", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FormulaDye_Formula_FormulaId",
                        column: x => x.FormulaId,
                        principalTable: "Formula",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FormulaDye_Material_MaterialId",
                        column: x => x.MaterialId,
                        principalTable: "Material",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "ProcessExecutionSheet",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    FormulaId = table.Column<long>(type: "bigint", nullable: false),
                    VacuumTemp = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    PHValue = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    MaterialQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    CombinedQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    LiquidQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    PostTreat1 = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    PostTreat2 = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    PostTreat3 = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    EmptyMethod = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Level = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    WaterPressure = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    OperatorName = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    OperationDate = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProcessExecutionSheet", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProcessExecutionSheet_Formula_FormulaId",
                        column: x => x.FormulaId,
                        principalTable: "Formula",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "WeighingRecord",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    DocumentNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false),
                    FormulaId = table.Column<long>(type: "bigint", nullable: false),
                    ColorId = table.Column<long>(type: "bigint", nullable: false),
                    DisplayQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    ActualQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    OperatorId = table.Column<long>(type: "bigint", nullable: true),
                    OperatorName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    SubmitTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CompleteTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WeighingRecord", x => x.Id);
                    table.UniqueConstraint("AK_WeighingRecord_DocumentNo", x => x.DocumentNo);
                    table.ForeignKey(
                        name: "FK_WeighingRecord_ContractColor_ColorId",
                        column: x => x.ColorId,
                        principalTable: "ContractColor",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WeighingRecord_Formula_FormulaId",
                        column: x => x.FormulaId,
                        principalTable: "Formula",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "FormulaCorrection",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    FormulaDyeId = table.Column<long>(type: "bigint", nullable: false),
                    MaterialId = table.Column<long>(type: "bigint", nullable: false),
                    Coefficient = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    CorrectedConc = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    Status = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FormulaCorrection", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FormulaCorrection_FormulaDye_FormulaDyeId",
                        column: x => x.FormulaDyeId,
                        principalTable: "FormulaDye",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_FormulaCorrection_Material_MaterialId",
                        column: x => x.MaterialId,
                        principalTable: "Material",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "WeighingDetail",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    DocumentNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    MaterialId = table.Column<long>(type: "bigint", nullable: false),
                    Concentration = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    PlannedQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: false),
                    ActualQty = table.Column<decimal>(type: "decimal(18,4)", precision: 18, scale: 4, nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_WeighingDetail", x => x.Id);
                    table.ForeignKey(
                        name: "FK_WeighingDetail_Material_MaterialId",
                        column: x => x.MaterialId,
                        principalTable: "Material",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_WeighingDetail_WeighingRecord_DocumentNo",
                        column: x => x.DocumentNo,
                        principalTable: "WeighingRecord",
                        principalColumn: "DocumentNo",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Formula_ColorId",
                table: "Formula",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_Formula_Status",
                table: "Formula",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_FormulaAuxiliary_FormulaId",
                table: "FormulaAuxiliary",
                column: "FormulaId");

            migrationBuilder.CreateIndex(
                name: "IX_FormulaAuxiliary_MaterialId",
                table: "FormulaAuxiliary",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "IX_FormulaCorrection_FormulaDyeId",
                table: "FormulaCorrection",
                column: "FormulaDyeId");

            migrationBuilder.CreateIndex(
                name: "IX_FormulaCorrection_MaterialId",
                table: "FormulaCorrection",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "IX_FormulaDye_FormulaId",
                table: "FormulaDye",
                column: "FormulaId");

            migrationBuilder.CreateIndex(
                name: "IX_FormulaDye_MaterialId",
                table: "FormulaDye",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "IX_ProcessExecutionSheet_FormulaId",
                table: "ProcessExecutionSheet",
                column: "FormulaId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProductionPlan_ColorId",
                table: "ProductionPlan",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_ProductionPlan_ContractId_ColorId",
                table: "ProductionPlan",
                columns: new[] { "ContractId", "ColorId" });

            migrationBuilder.CreateIndex(
                name: "IX_ProductionPlan_PlanDate",
                table: "ProductionPlan",
                column: "PlanDate");

            migrationBuilder.CreateIndex(
                name: "IX_WeighingDetail_DocumentNo",
                table: "WeighingDetail",
                column: "DocumentNo");

            migrationBuilder.CreateIndex(
                name: "IX_WeighingDetail_MaterialId",
                table: "WeighingDetail",
                column: "MaterialId");

            migrationBuilder.CreateIndex(
                name: "IX_WeighingRecord_ColorId",
                table: "WeighingRecord",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_WeighingRecord_DocumentNo",
                table: "WeighingRecord",
                column: "DocumentNo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_WeighingRecord_FormulaId",
                table: "WeighingRecord",
                column: "FormulaId");

            migrationBuilder.CreateIndex(
                name: "IX_WeighingTask_ColorId",
                table: "WeighingTask",
                column: "ColorId");

            migrationBuilder.CreateIndex(
                name: "IX_WeighingTask_WorkId",
                table: "WeighingTask",
                column: "WorkId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "FormulaAuxiliary");

            migrationBuilder.DropTable(
                name: "FormulaCorrection");

            migrationBuilder.DropTable(
                name: "ProcessExecutionSheet");

            migrationBuilder.DropTable(
                name: "ProductionPlan");

            migrationBuilder.DropTable(
                name: "WeighingDetail");

            migrationBuilder.DropTable(
                name: "WeighingTask");

            migrationBuilder.DropTable(
                name: "FormulaDye");

            migrationBuilder.DropTable(
                name: "WeighingRecord");

            migrationBuilder.DropTable(
                name: "Formula");
        }
    }
}
