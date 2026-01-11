using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class WhatsAppToTelegramMigration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "WhatsAppAlertNotifications",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "WhatsAppNumber",
                table: "Users");

            migrationBuilder.RenameColumn(
                name: "WhatsAppVerified",
                table: "Users",
                newName: "TelegramAlertNotifications");

            migrationBuilder.RenameColumn(
                name: "WhatsAppConnectedAt",
                table: "Users",
                newName: "TelegramLinkCodeExpiry");

            migrationBuilder.AddColumn<long>(
                name: "TelegramChatId",
                table: "Users",
                type: "bigint",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "TelegramConnectedAt",
                table: "Users",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TelegramLinkCode",
                table: "Users",
                type: "character varying(10)",
                maxLength: 10,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TelegramUsername",
                table: "Users",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TelegramChatId",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "TelegramConnectedAt",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "TelegramLinkCode",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "TelegramUsername",
                table: "Users");

            migrationBuilder.RenameColumn(
                name: "TelegramLinkCodeExpiry",
                table: "Users",
                newName: "WhatsAppConnectedAt");

            migrationBuilder.RenameColumn(
                name: "TelegramAlertNotifications",
                table: "Users",
                newName: "WhatsAppVerified");

            migrationBuilder.AddColumn<bool>(
                name: "WhatsAppAlertNotifications",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<string>(
                name: "WhatsAppNumber",
                table: "Users",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);
        }
    }
}
