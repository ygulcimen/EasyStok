using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class FixUser3ToPro : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Update user 3's subscription to Pro (PlanType = 2)
            migrationBuilder.Sql(@"
                UPDATE ""Subscriptions""
                SET ""PlanType"" = 2, ""MonthlyPrice"" = 349, ""UpdatedAt"" = NOW()
                WHERE ""UserId"" = 3;
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {

        }
    }
}
