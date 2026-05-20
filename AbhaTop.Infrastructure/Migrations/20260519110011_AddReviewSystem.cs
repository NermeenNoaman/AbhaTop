using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AbhaTop.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddReviewSystem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Invoice_Bookings",
                table: "Invoice");

            migrationBuilder.DropForeignKey(
                name: "FK_Invoice_Orders",
                table: "Invoice");

            migrationBuilder.DropIndex(
                name: "IX_Invoice_processID",
                table: "Invoice");

            migrationBuilder.DropColumn(
                name: "EntityID",
                table: "Reviews");

            migrationBuilder.DropColumn(
                name: "EntityType",
                table: "Reviews");

            migrationBuilder.DropColumn(
                name: "processID",
                table: "Invoice");

            migrationBuilder.RenameColumn(
                name: "vatAmount",
                table: "Invoice",
                newName: "VatAmount");

            migrationBuilder.RenameColumn(
                name: "subtotal",
                table: "Invoice",
                newName: "Subtotal");

            migrationBuilder.RenameColumn(
                name: "invoiceType",
                table: "Invoice",
                newName: "InvoiceType");

            migrationBuilder.AlterColumn<decimal>(
                name: "rate",
                table: "Reviews",
                type: "decimal(2,1)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(1,0)");

            migrationBuilder.AddColumn<DateOnly>(
                name: "CreatedAt",
                table: "Reviews",
                type: "date",
                nullable: false,
                defaultValue: new DateOnly(1, 1, 1));

            migrationBuilder.AddColumn<decimal>(
                name: "GuideRate",
                table: "Reviews",
                type: "decimal(2,1)",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CreatedAt",
                table: "Orders",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "Quantity",
                table: "OrderItems",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AlterColumn<decimal>(
                name: "VatAmount",
                table: "Invoice",
                type: "decimal(18,2)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(9,2)",
                oldNullable: true);

            migrationBuilder.AlterColumn<decimal>(
                name: "Subtotal",
                table: "Invoice",
                type: "decimal(18,2)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(9,2)");

            migrationBuilder.AlterColumn<string>(
                name: "InvoiceType",
                table: "Invoice",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(100)",
                oldMaxLength: 100);

            migrationBuilder.AlterColumn<string>(
                name: "ProcessType",
                table: "Invoice",
                type: "nvarchar(max)",
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50);

            migrationBuilder.AlterColumn<decimal>(
                name: "InsuranceAmount",
                table: "Invoice",
                type: "decimal(18,2)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(9,2)",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "id",
                table: "Invoice",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int");
                

            migrationBuilder.AddColumn<int>(
                name: "BookingId",
                table: "Invoice",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "OrderId",
                table: "Invoice",
                type: "int",
                nullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "EntityType",
                table: "EntitiesPhotos",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(10)",
                oldMaxLength: 10);

            migrationBuilder.CreateTable(
                name: "BookingReminders",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BookingNumber = table.Column<int>(type: "int", nullable: false),
                    ReminderType = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    SentToTourist = table.Column<bool>(type: "bit", nullable: false),
                    SentToGuide = table.Column<bool>(type: "bit", nullable: false),
                    SentAt = table.Column<DateTime>(type: "datetime", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BookingReminders", x => x.Id);
                    table.ForeignKey(
                        name: "FK_BookingReminders_Bookings_BookingNumber",
                        column: x => x.BookingNumber,
                        principalTable: "Bookings",
                        principalColumn: "BookingNumber");
                });

            migrationBuilder.CreateTable(
                name: "ReviewTokens",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    BookingNumber = table.Column<int>(type: "int", nullable: false),
                    Token = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    ExpiresAt = table.Column<DateTime>(type: "datetime", nullable: false),
                    IsUsed = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReviewTokens", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ReviewTokens_Bookings_BookingNumber",
                        column: x => x.BookingNumber,
                        principalTable: "Bookings",
                        principalColumn: "BookingNumber");
                });

            migrationBuilder.CreateIndex(
                name: "IX_Invoice_BookingId",
                table: "Invoice",
                column: "BookingId");

            migrationBuilder.CreateIndex(
                name: "IX_Invoice_OrderId",
                table: "Invoice",
                column: "OrderId");

            migrationBuilder.CreateIndex(
                name: "IX_BookingReminders_BookingNumber_ReminderType",
                table: "BookingReminders",
                columns: new[] { "BookingNumber", "ReminderType" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ReviewTokens_BookingNumber",
                table: "ReviewTokens",
                column: "BookingNumber",
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Invoice_Bookings_BookingId",
                table: "Invoice",
                column: "BookingId",
                principalTable: "Bookings",
                principalColumn: "BookingNumber",
                onDelete: ReferentialAction.SetNull);

            migrationBuilder.AddForeignKey(
                name: "FK_Invoice_Orders_OrderId",
                table: "Invoice",
                column: "OrderId",
                principalTable: "Orders",
                principalColumn: "orderNumber",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Invoice_Bookings_BookingId",
                table: "Invoice");

            migrationBuilder.DropForeignKey(
                name: "FK_Invoice_Orders_OrderId",
                table: "Invoice");

            migrationBuilder.DropTable(
                name: "BookingReminders");

            migrationBuilder.DropTable(
                name: "ReviewTokens");

            migrationBuilder.DropIndex(
                name: "IX_Invoice_BookingId",
                table: "Invoice");

            migrationBuilder.DropIndex(
                name: "IX_Invoice_OrderId",
                table: "Invoice");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Reviews");

            migrationBuilder.DropColumn(
                name: "GuideRate",
                table: "Reviews");

            migrationBuilder.DropColumn(
                name: "CreatedAt",
                table: "Orders");

            migrationBuilder.DropColumn(
                name: "Quantity",
                table: "OrderItems");

            migrationBuilder.DropColumn(
                name: "BookingId",
                table: "Invoice");

            migrationBuilder.DropColumn(
                name: "OrderId",
                table: "Invoice");

            migrationBuilder.RenameColumn(
                name: "VatAmount",
                table: "Invoice",
                newName: "vatAmount");

            migrationBuilder.RenameColumn(
                name: "Subtotal",
                table: "Invoice",
                newName: "subtotal");

            migrationBuilder.RenameColumn(
                name: "InvoiceType",
                table: "Invoice",
                newName: "invoiceType");

            migrationBuilder.AlterColumn<decimal>(
                name: "rate",
                table: "Reviews",
                type: "decimal(1,0)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(2,1)");

            migrationBuilder.AddColumn<int>(
                name: "EntityID",
                table: "Reviews",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "EntityType",
                table: "Reviews",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                defaultValue: "");

            migrationBuilder.AlterColumn<decimal>(
                name: "vatAmount",
                table: "Invoice",
                type: "decimal(9,2)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldNullable: true);

            migrationBuilder.AlterColumn<decimal>(
                name: "subtotal",
                table: "Invoice",
                type: "decimal(9,2)",
                nullable: false,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)");

            migrationBuilder.AlterColumn<string>(
                name: "ProcessType",
                table: "Invoice",
                type: "nvarchar(50)",
                maxLength: 50,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<string>(
                name: "invoiceType",
                table: "Invoice",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(max)");

            migrationBuilder.AlterColumn<decimal>(
                name: "InsuranceAmount",
                table: "Invoice",
                type: "decimal(9,2)",
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(18,2)",
                oldNullable: true);

            migrationBuilder.AlterColumn<int>(
                name: "id",
                table: "Invoice",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int")
                .OldAnnotation("SqlServer:Identity", "1, 1");

            migrationBuilder.AddColumn<int>(
                name: "processID",
                table: "Invoice",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AlterColumn<string>(
                name: "EntityType",
                table: "EntitiesPhotos",
                type: "nvarchar(10)",
                maxLength: 10,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "nvarchar(50)",
                oldMaxLength: 50);

            migrationBuilder.CreateIndex(
                name: "IX_Invoice_processID",
                table: "Invoice",
                column: "processID");

            migrationBuilder.AddForeignKey(
                name: "FK_Invoice_Bookings",
                table: "Invoice",
                column: "processID",
                principalTable: "Bookings",
                principalColumn: "BookingNumber");

            migrationBuilder.AddForeignKey(
                name: "FK_Invoice_Orders",
                table: "Invoice",
                column: "processID",
                principalTable: "Orders",
                principalColumn: "orderNumber");
        }
    }
}
