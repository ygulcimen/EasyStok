using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddInternalProcessingStatusToOrder : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "InternalStatus",
                table: "Orders",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<DateTime>(
                name: "ProcessedAt",
                table: "Orders",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "ProcessedItemCount",
                table: "Orders",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "ProcessingError",
                table: "Orders",
                type: "character varying(500)",
                maxLength: 500,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "InternalStatus",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "ProcessedAt",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "ProcessedItemCount",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "ProcessingError",
                table: "Orders");
        }
    }
}
