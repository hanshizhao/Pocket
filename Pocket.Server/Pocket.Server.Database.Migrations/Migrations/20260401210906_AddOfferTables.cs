using System;
using Microsoft.EntityFrameworkCore.Migrations;
using MySql.EntityFrameworkCore.Metadata;

#nullable disable

namespace Pocket.Server.Database.Migrations.Migrations
{
    /// <inheritdoc />
    public partial class AddOfferTables : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Offer",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    OrderNo = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: false),
                    CustomerName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: false),
                    Breadth = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    LightSource = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    Remark = table.Column<string>(type: "varchar(500)", maxLength: 500, nullable: true),
                    Status = table.Column<int>(type: "int", nullable: false),
                    LabPriceUserId = table.Column<long>(type: "bigint", nullable: true),
                    LabPriceUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    LabPriceTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    SalerPriceUserId = table.Column<long>(type: "bigint", nullable: true),
                    SalerPriceUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    SalerPriceTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    TechReviewUserId = table.Column<long>(type: "bigint", nullable: true),
                    TechReviewUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    TechReviewTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    SalerReviewUserId = table.Column<long>(type: "bigint", nullable: true),
                    SalerReviewUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    SalerReviewTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    BossReviewUserId = table.Column<long>(type: "bigint", nullable: true),
                    BossReviewUser = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    BossReviewTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    IsDeleted = table.Column<bool>(type: "tinyint(1)", nullable: false),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Offer", x => x.Id);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "OfferComment",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    OfferId = table.Column<long>(type: "bigint", nullable: false),
                    Type = table.Column<int>(type: "int", nullable: false),
                    Content = table.Column<string>(type: "varchar(1000)", maxLength: 1000, nullable: true),
                    UserId = table.Column<long>(type: "bigint", nullable: true),
                    UserName = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OfferComment", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OfferComment_Offer_OfferId",
                        column: x => x.OfferId,
                        principalTable: "Offer",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateTable(
                name: "OfferItem",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    OfferId = table.Column<long>(type: "bigint", nullable: false),
                    ColorName = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: true),
                    ColorSpec = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    ColorQuantity = table.Column<string>(type: "varchar(50)", maxLength: 50, nullable: true),
                    ColorExample = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: true),
                    LabPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    SalerPrice = table.Column<decimal>(type: "decimal(18,2)", precision: 18, scale: 2, nullable: true),
                    CreatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedTime = table.Column<DateTimeOffset>(type: "datetime", nullable: true),
                    CreatedBy = table.Column<long>(type: "bigint", nullable: true),
                    UpdatedBy = table.Column<long>(type: "bigint", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_OfferItem", x => x.Id);
                    table.ForeignKey(
                        name: "FK_OfferItem_Offer_OfferId",
                        column: x => x.OfferId,
                        principalTable: "Offer",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_Offer_OrderNo",
                table: "Offer",
                column: "OrderNo",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_OfferComment_OfferId",
                table: "OfferComment",
                column: "OfferId");

            migrationBuilder.CreateIndex(
                name: "IX_OfferItem_OfferId",
                table: "OfferItem",
                column: "OfferId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "OfferComment");

            migrationBuilder.DropTable(
                name: "OfferItem");

            migrationBuilder.DropTable(
                name: "Offer");
        }
    }
}
