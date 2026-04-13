using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
namespace AbhaTop.Infrastructure.Data;
using AbhaTop.Domain.Entities;

public partial class ApplicationDbContext : IdentityDbContext<ApplicationUser>
{
    public ApplicationDbContext()
    {
    }

    public virtual DbSet<RefreshToken> RefreshTokens { get; set; }

    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Activity> Activities { get; set; }

    public virtual DbSet<Booking> Bookings { get; set; }

    public virtual DbSet<BookingDetail> BookingDetails { get; set; }

    public virtual DbSet<BookingStatus> BookingStatuses { get; set; }

    public virtual DbSet<Cart> Carts { get; set; }

    public virtual DbSet<CartItem> CartItems { get; set; }

    public virtual DbSet<ChatRoom> ChatRooms { get; set; }

    public virtual DbSet<Destination> Destinations { get; set; }

    public virtual DbSet<EntitiesPhoto> EntitiesPhotos { get; set; }

    public virtual DbSet<Equipment> Equipments { get; set; }

    public virtual DbSet<Event> Events { get; set; }

    public virtual DbSet<Festival> Festivals { get; set; }

    public virtual DbSet<Guide> Guides { get; set; }

    public virtual DbSet<GuideLanguage> GuideLanguages { get; set; }

    public virtual DbSet<HeritageStay> HeritageStays { get; set; }

    public virtual DbSet<Invoice> Invoices { get; set; }

    public virtual DbSet<Language> Languages { get; set; }

    public virtual DbSet<Message> Messages { get; set; }

    public virtual DbSet<Order> Orders { get; set; }

    public virtual DbSet<OrderItem> OrderItems { get; set; }

    public virtual DbSet<RefreshToken> RefreshToken { get; set; }

    public virtual DbSet<Review> Reviews { get; set; }

    public virtual DbSet<Souvenir> Souvenirs { get; set; }

    public virtual DbSet<SystemSetting> SystemSettings { get; set; }

    public virtual DbSet<TourPhoto> TourPhotos { get; set; }

    public virtual DbSet<Transaction> Transactions { get; set; }

    public virtual DbSet<Transportation> Transportations { get; set; }

    public virtual DbSet<Wallet> Wallets { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Activity>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.ActivityTypeAr).HasMaxLength(50);
            entity.Property(e => e.ActivityTypeEn).HasMaxLength(50);
            entity.Property(e => e.LocationAr).HasMaxLength(50);
            entity.Property(e => e.LocationEn).HasMaxLength(50);
            entity.Property(e => e.NoOfIndividuals).HasColumnName("noOfIndividuals");
            entity.Property(e => e.Price).HasColumnType("decimal(4, 2)");
            entity.Property(e => e.TitleAr).HasMaxLength(50);
            entity.Property(e => e.TitleEn).HasMaxLength(50);
        });

        modelBuilder.Entity<Booking>(entity =>
        {
            entity.HasKey(e => e.BookingNumber);

            entity.Property(e => e.DateCanselled).HasColumnName("dateCanselled");
            entity.Property(e => e.PaymentMethod).HasMaxLength(20);
            entity.Property(e => e.Refund).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.Status).HasMaxLength(20);
            entity.Property(e => e.TotalAmount).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.UserId).HasColumnName("userID");

            entity.HasOne(d => d.User).WithMany(p => p.Bookings)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Bookings_User");
        });

        modelBuilder.Entity<BookingDetail>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EntityId).HasColumnName("EntityID");
            entity.Property(e => e.EntityType).HasMaxLength(50);
            entity.Property(e => e.GuideId).HasColumnName("GuideID");
            entity.Property(e => e.InsuranceAmount).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.PriceAtBooking).HasColumnType("decimal(9, 2)");

            entity.HasOne(d => d.BookingNumberNavigation).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.BookingNumber)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_Bookings");

            entity.HasOne(d => d.Entity).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_Guides");

            entity.HasOne(d => d.EntityNavigation).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_Activities");

            entity.HasOne(d => d.Entity1).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_Destinations");

            entity.HasOne(d => d.Entity2).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_Equipments");

            entity.HasOne(d => d.Entity3).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_Heritage Stays");

            entity.HasOne(d => d.Entity4).WithMany(p => p.BookingDetails)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingDetails_transportations");
        });

        modelBuilder.Entity<BookingStatus>(entity =>
        {
            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnName("id");
            entity.Property(e => e.BookingId).HasColumnName("BookingID");
            entity.Property(e => e.NewStatus).HasMaxLength(20);
            entity.Property(e => e.OldStatus).HasMaxLength(20);
            entity.Property(e => e.UserId).HasColumnName("userID");

            entity.HasOne(d => d.Booking).WithMany(p => p.BookingStatuses)
                .HasForeignKey(d => d.BookingId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingStatuses_Bookings");

            entity.HasOne(d => d.User).WithMany(p => p.BookingStatuses)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_BookingStatuses_User");
        });

        modelBuilder.Entity<Cart>(entity =>
        {
            entity.ToTable("Cart");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CreatedAt).HasColumnName("createdAt");

            entity.HasOne(d => d.User).WithMany(p => p.Carts)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Cart_User");
        });

        modelBuilder.Entity<CartItem>(entity =>
        {
            entity.ToTable("CartItem");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CartId).HasColumnName("cartId");
            entity.Property(e => e.EntityType).HasMaxLength(100);
            entity.Property(e => e.InsuranceAmount)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("insuranceAmount");
            entity.Property(e => e.UnitPrice).HasColumnType("decimal(9, 2)");

            entity.HasOne(d => d.Cart).WithMany(p => p.CartItems)
                .HasForeignKey(d => d.CartId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_CartItem_Cart");
        });

        modelBuilder.Entity<ChatRoom>(entity =>
        {
            entity.HasOne(d => d.Guide).WithMany(p => p.ChatRoomGuides)
                .HasForeignKey(d => d.GuideId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_ChatRooms_User1");

            entity.HasOne(d => d.Tourist).WithMany(p => p.ChatRoomTourists)
                .HasForeignKey(d => d.TouristId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_ChatRooms_User");
        });

        modelBuilder.Entity<Destination>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LocationAr).HasMaxLength(50);
            entity.Property(e => e.LocationEn).HasMaxLength(50);
            entity.Property(e => e.Price).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.TitleAr).HasMaxLength(50);
            entity.Property(e => e.TitleEn).HasMaxLength(50);
        });

        modelBuilder.Entity<EntitiesPhoto>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Description)
                .HasMaxLength(500)
                .HasColumnName("description");
            entity.Property(e => e.EntityId).HasColumnName("EntityID");
            entity.Property(e => e.EntityType).HasMaxLength(100);
            entity.Property(e => e.Title)
                .HasMaxLength(50)
                .HasColumnName("title");

            entity.HasOne(d => d.Entity).WithMany(p => p.EntitiesPhotos)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EntitiesPhotos_Destinations");

            entity.HasOne(d => d.EntityNavigation).WithMany(p => p.EntitiesPhotos)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EntitiesPhotos_Equipments");

            entity.HasOne(d => d.Entity1).WithMany(p => p.EntitiesPhotos)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EntitiesPhotos_Events");

            entity.HasOne(d => d.Entity2).WithMany(p => p.EntitiesPhotos)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EntitiesPhotos_Festivals");

            entity.HasOne(d => d.Entity3).WithMany(p => p.EntitiesPhotos)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EntitiesPhotos_Heritage Stays");

            entity.HasOne(d => d.Entity4).WithMany(p => p.EntitiesPhotos)
                .HasForeignKey(d => d.EntityId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_EntitiesPhotos_Souvenirs");
        });

        modelBuilder.Entity<Equipment>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DailyRate).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.HourlyRate).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.InsuranceAmount).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.IsActive).HasColumnName("isActive");
            entity.Property(e => e.IsDeleted).HasColumnName("isDeleted");
            entity.Property(e => e.TitleAr).HasMaxLength(100);
            entity.Property(e => e.TitleEn).HasMaxLength(100);
            entity.Property(e => e.UsingTypeAr).HasMaxLength(100);
            entity.Property(e => e.UsingTypeEn).HasMaxLength(50);
        });

        modelBuilder.Entity<Event>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgeRange)
                .HasMaxLength(10)
                .IsFixedLength();
            entity.Property(e => e.Emage).HasColumnName("emage");
            entity.Property(e => e.LocationAr).HasMaxLength(50);
            entity.Property(e => e.LocationEn).HasMaxLength(50);
            entity.Property(e => e.TicketPrice).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TitleAr).HasMaxLength(200);
            entity.Property(e => e.TitleEn).HasMaxLength(200);
            entity.Property(e => e.WorkingHours).HasMaxLength(100);
        });

        modelBuilder.Entity<Festival>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.AgeRange).HasMaxLength(50);
            entity.Property(e => e.Emage).HasColumnName("emage");
            entity.Property(e => e.EndDate).HasColumnType("datetime");
            entity.Property(e => e.LocationAr).HasMaxLength(200);
            entity.Property(e => e.LocationEn).HasMaxLength(50);
            entity.Property(e => e.StartDate).HasColumnType("datetime");
            entity.Property(e => e.TicketPrice).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TitleAr).HasMaxLength(100);
            entity.Property(e => e.TitleEn).HasMaxLength(50);
        });

        modelBuilder.Entity<Guide>(entity =>
        {
            entity.Property(e => e.GuideId).HasColumnName("GuideID");
            entity.Property(e => e.BioAr).HasColumnName("bioAr");
            entity.Property(e => e.BioEn).HasColumnName("bioEn");
            entity.Property(e => e.CoverageAreaAr).HasMaxLength(100);
            entity.Property(e => e.CoverageAreaEn).HasMaxLength(100);
            entity.Property(e => e.Idphoto).HasColumnName("IDPhoto");
            entity.Property(e => e.LanguagesAr).HasMaxLength(300);
            entity.Property(e => e.LanguagesEn).HasMaxLength(300);
            entity.Property(e => e.NameAr).HasMaxLength(50);
            entity.Property(e => e.NameEn).HasMaxLength(50);
            entity.Property(e => e.SpecializationsAr).HasMaxLength(200);
            entity.Property(e => e.SpecializationsEn).HasMaxLength(200);
            entity.Property(e => e.StartSubscription).HasColumnName("startSubscription");
            entity.Property(e => e.Status).HasColumnName("status");
            entity.Property(e => e.SubscriptionExpiry).HasColumnName("subscriptionExpiry");
            entity.Property(e => e.Tourismlicense).HasMaxLength(50);
            entity.Property(e => e.UserId).HasColumnName("UserID");

            entity.HasOne(d => d.User).WithMany(p => p.Guides)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Guides_User");
        });

        modelBuilder.Entity<GuideLanguage>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LangId).HasColumnName("LangID");

            entity.HasOne(d => d.Guide).WithMany(p => p.GuideLanguages)
                .HasForeignKey(d => d.GuideId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_GuideLanguages_Guides");

            entity.HasOne(d => d.Lang).WithMany(p => p.GuideLanguages)
                .HasForeignKey(d => d.LangId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_GuideLanguages_Languages");
        });

        modelBuilder.Entity<HeritageStay>(entity =>
        {
            entity.ToTable("Heritage Stays");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.LocationAr).HasMaxLength(50);
            entity.Property(e => e.LocationEn).HasMaxLength(50);
            entity.Property(e => e.PricePerNight).HasColumnType("decimal(18, 2)");
            entity.Property(e => e.TitleAr).HasMaxLength(100);
            entity.Property(e => e.TitleEn).HasMaxLength(100);
        });

        modelBuilder.Entity<Invoice>(entity =>
        {
            entity.ToTable("Invoice");

            entity.Property(e => e.Id)
                .ValueGeneratedNever()
                .HasColumnName("id");
            entity.Property(e => e.InsuranceAmount).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.InvoiceType)
                .HasMaxLength(100)
                .HasColumnName("invoiceType");
            entity.Property(e => e.ProcessId).HasColumnName("processID");
            entity.Property(e => e.ProcessType).HasMaxLength(50);
            entity.Property(e => e.Subtotal)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("subtotal");
            entity.Property(e => e.VatAmount)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("vatAmount");

            entity.HasOne(d => d.Process).WithMany(p => p.Invoices)
                .HasForeignKey(d => d.ProcessId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Invoice_Bookings");

            entity.HasOne(d => d.ProcessNavigation).WithMany(p => p.Invoices)
                .HasForeignKey(d => d.ProcessId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Invoice_Orders");
        });

        modelBuilder.Entity<Language>(entity =>
        {
            entity.Property(e => e.Titel).HasMaxLength(50);
        });

        modelBuilder.Entity<Message>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.RoomId).HasColumnName("roomId");

            entity.HasOne(d => d.Room).WithMany(p => p.Messages)
                .HasForeignKey(d => d.RoomId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Messages_ChatRooms");
        });

        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(e => e.OrderNumber);

            entity.Property(e => e.OrderNumber).HasColumnName("orderNumber");
            entity.Property(e => e.GrandTotal)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("grandTotal");
            entity.Property(e => e.PaymentMethod)
                .HasMaxLength(100)
                .HasColumnName("paymentMethod");
            entity.Property(e => e.PaymentStatus).HasMaxLength(50);
            entity.Property(e => e.Status)
                .HasMaxLength(50)
                .HasColumnName("status");
            entity.Property(e => e.TotalBase)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("totalBase");
            entity.Property(e => e.TotalInsurance).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.TotalVat)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("totalVat");
            entity.Property(e => e.UserId).HasColumnName("userID");

            entity.HasOne(d => d.User).WithMany(p => p.Orders)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Orders_User");
        });

        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.DurationInHours)
                .HasColumnType("decimal(6, 2)")
                .HasColumnName("durationInHours");
            entity.Property(e => e.EntityType).HasMaxLength(50);
            entity.Property(e => e.FinalPrice)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("finalPrice");
            entity.Property(e => e.OrderNumber).HasColumnName("orderNumber");

            entity.HasOne(d => d.OrderNumberNavigation).WithMany(p => p.OrderItems)
                .HasForeignKey(d => d.OrderNumber)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_OrderItems_Orders");
        });

        modelBuilder.Entity<RefreshToken>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Created).HasColumnType("datetime");
            entity.Property(e => e.Expires).HasColumnType("datetime");
            entity.Property(e => e.Revoked).HasColumnType("datetime");

            entity.HasOne(d => d.User).WithMany(p => p.RefreshTokens)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_RefreshTokens_User");
        });

        modelBuilder.Entity<Review>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.EntityId).HasColumnName("EntityID");
            entity.Property(e => e.EntityType).HasMaxLength(100);
            entity.Property(e => e.Rate)
                .HasColumnType("decimal(1, 0)")
                .HasColumnName("rate");
            entity.Property(e => e.ReviewText).HasColumnName("reviewText");
            entity.Property(e => e.UserId).HasColumnName("userID");

            entity.HasOne(d => d.BookingNumberNavigation).WithMany(p => p.Reviews)
                .HasForeignKey(d => d.BookingNumber)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Reviews_Bookings");

            entity.HasOne(d => d.User).WithMany(p => p.Reviews)
                .HasForeignKey(d => d.UserId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Reviews_User");
        });

        modelBuilder.Entity<Souvenir>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.IsDeleted).HasColumnName("isDeleted");
            entity.Property(e => e.MainImage).HasColumnName("mainImage");
            entity.Property(e => e.Price)
                .HasColumnType("decimal(9, 2)")
                .HasColumnName("price");
            entity.Property(e => e.Stock).HasColumnName("stock");
            entity.Property(e => e.TitleAr).HasMaxLength(50);
            entity.Property(e => e.TitleEn).HasMaxLength(50);
            entity.Property(e => e.TypeAr).HasMaxLength(50);
            entity.Property(e => e.TypeEn).HasMaxLength(50);
        });

        modelBuilder.Entity<SystemSetting>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.CommissionRate).HasColumnType("decimal(5, 2)");
            entity.Property(e => e.VatPercentage).HasColumnType("decimal(6, 2)");
        });

        modelBuilder.Entity<TourPhoto>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.GuideId).HasColumnName("GuideID");

            entity.HasOne(d => d.Guide).WithMany(p => p.TourPhotos)
                .HasForeignKey(d => d.GuideId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_TourPhotos_Guides1");
        });

        modelBuilder.Entity<Transaction>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Amount).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.Type)
                .HasMaxLength(50)
                .HasColumnName("type");

            entity.HasOne(d => d.Wallet).WithMany(p => p.Transactions)
                .HasForeignKey(d => d.WalletId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Transactions_Wallets");
        });

        modelBuilder.Entity<Transportation>(entity =>
        {
            entity.ToTable("transportations");

            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.IsAvailable).HasColumnName("isAvailable");
            entity.Property(e => e.IsDeleted).HasColumnName("isDeleted");
            entity.Property(e => e.IsWithDriver).HasColumnName("isWithDriver");
            entity.Property(e => e.TitleAr).HasMaxLength(50);
            entity.Property(e => e.TitleEn).HasMaxLength(50);
            entity.Property(e => e.VehcleTypeAr)
                .HasMaxLength(500)
                .HasColumnName("vehcleTypeAr");
            entity.Property(e => e.VehcleTypeEn)
                .HasMaxLength(500)
                .HasColumnName("vehcleTypeEn");
        });

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("User");

            entity.Property(e => e.UserId).HasColumnName("userId");
            entity.Property(e => e.Email).HasMaxLength(50);
            entity.Property(e => e.Name).HasMaxLength(50);
            entity.Property(e => e.Password).HasMaxLength(50);
            entity.Property(e => e.Phone).HasMaxLength(50);
            entity.Property(e => e.Role).HasMaxLength(50);
        });

        modelBuilder.Entity<Wallet>(entity =>
        {
            entity.Property(e => e.Id).HasColumnName("id");
            entity.Property(e => e.Balance).HasColumnType("decimal(9, 2)");
            entity.Property(e => e.OwnerId).HasColumnName("ownerID");
            entity.Property(e => e.PendingBalance).HasColumnType("decimal(9, 2)");

            entity.HasOne(d => d.Owner).WithMany(p => p.Wallets)
                .HasForeignKey(d => d.OwnerId)
                .OnDelete(DeleteBehavior.ClientSetNull)
                .HasConstraintName("FK_Wallets_User");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
