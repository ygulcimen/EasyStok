using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddNotificationPreferences : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "EmailAlertNotifications",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "NotifyCriticalAlerts",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "NotifyInfoAlerts",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "NotifyWarningAlerts",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            migrationBuilder.AddColumn<bool>(
                name: "WhatsAppAlertNotifications",
                table: "Users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            // Set proper defaults for existing users
            migrationBuilder.Sql(@"
                UPDATE ""Users""
                SET ""WhatsAppAlertNotifications"" = true,
                    ""EmailAlertNotifications"" = true,
                    ""NotifyCriticalAlerts"" = true,
                    ""NotifyWarningAlerts"" = true,
                    ""NotifyInfoAlerts"" = false
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EmailAlertNotifications",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "NotifyCriticalAlerts",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "NotifyInfoAlerts",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "NotifyWarningAlerts",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "WhatsAppAlertNotifications",
                table: "Users");
        }
    }
}
