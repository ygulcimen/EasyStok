using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SetNotificationDefaults : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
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

        }
    }
}
