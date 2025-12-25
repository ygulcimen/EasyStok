using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace StokSync.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddIyzicoPaymentFields : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "IyzicoCustomerReferenceCode",
                table: "Subscriptions",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "IyzicoPaymentId",
                table: "Subscriptions",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "IyzicoSubscriptionReferenceCode",
                table: "Subscriptions",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "IyzicoCustomerReferenceCode",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "IyzicoPaymentId",
                table: "Subscriptions");

            migrationBuilder.DropColumn(
                name: "IyzicoSubscriptionReferenceCode",
                table: "Subscriptions");
        }
    }
}
