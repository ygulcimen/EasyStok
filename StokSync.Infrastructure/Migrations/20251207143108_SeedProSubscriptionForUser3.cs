using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SeedProSubscriptionForUser3 : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "UpdatedAt",
                table: "Subscriptions",
                type: "timestamp with time zone",
                nullable: false,
                defaultValue: new DateTime(1, 1, 1, 0, 0, 0, 0, DateTimeKind.Unspecified));

            // Seed Pro subscription for user ID 3
            // PlanType: 1 = Pro (0 = Temel, 2 = Isletme)
            // Status: 1 = Active (0 = Trial, 2 = Cancelled, 3 = Expired)
            migrationBuilder.Sql(@"
                INSERT INTO ""Subscriptions"" (""UserId"", ""PlanType"", ""Status"", ""StartDate"", ""EndDate"", ""MonthlyPrice"", ""CreatedAt"", ""UpdatedAt"")
                SELECT 3, 1, 1, NOW(), NOW() + INTERVAL '1 year', 349.00, NOW(), NOW()
                WHERE EXISTS (SELECT 1 FROM ""Users"" WHERE ""Id"" = 3)
                AND NOT EXISTS (SELECT 1 FROM ""Subscriptions"" WHERE ""UserId"" = 3 AND ""Status"" IN (0, 1));
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "UpdatedAt",
                table: "Subscriptions");
        }
    }
}
