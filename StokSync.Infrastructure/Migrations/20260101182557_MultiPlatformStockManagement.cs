using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class MultiPlatformStockManagement : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "AllocatedStock",
                table: "ProductMappings",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.CreateTable(
                name: "ProcessedOrders",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    ProductId = table.Column<int>(type: "integer", nullable: false),
                    PlatformConnectionId = table.Column<int>(type: "integer", nullable: false),
                    PlatformOrderId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    PlatformOrderLineId = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: true),
                    Quantity = table.Column<int>(type: "integer", nullable: false),
                    OrderStatus = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    StockAction = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    AffectedPlatformIds = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: true),
                    ProcessedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    OrderDate = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProcessedOrders", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProcessedOrders_PlatformConnections_PlatformConnectionId",
                        column: x => x.PlatformConnectionId,
                        principalTable: "PlatformConnections",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ProcessedOrders_Products_ProductId",
                        column: x => x.ProductId,
                        principalTable: "Products",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ProcessedOrders_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_ProcessedOrders_OrderStatus",
                table: "ProcessedOrders",
                column: "OrderStatus");

            migrationBuilder.CreateIndex(
                name: "IX_ProcessedOrders_PlatformConnectionId_PlatformOrderId_Produc~",
                table: "ProcessedOrders",
                columns: new[] { "PlatformConnectionId", "PlatformOrderId", "ProductId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ProcessedOrders_ProductId",
                table: "ProcessedOrders",
                column: "ProductId");

            migrationBuilder.CreateIndex(
                name: "IX_ProcessedOrders_UserId_ProcessedAt",
                table: "ProcessedOrders",
                columns: new[] { "UserId", "ProcessedAt" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProcessedOrders");

            migrationBuilder.DropColumn(
                name: "AllocatedStock",
                table: "ProductMappings");
        }
    }
}
