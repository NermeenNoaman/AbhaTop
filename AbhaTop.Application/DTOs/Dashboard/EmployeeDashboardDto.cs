namespace AbhaTop.Application.DTOs.Dashboard;

public class EmployeeDashboardDto
{
    // === المحتوى الكلي ===
    public int TotalDestinations { get; set; }
    public int TotalFestivals { get; set; }
    public int TotalHeritageStays { get; set; }
    public int TotalSouvenirs { get; set; }
    public int TotalTransportations { get; set; }
    public int TotalEquipments { get; set; }
    public List<TopDestinationDto> TopDestinations { get; set; } = [];

    // === الحجوزات (بدون مالية) ===
    public int TotalBookings { get; set; }
    public int ActiveBookings { get; set; }
    public int CancelledBookings { get; set; }
    public int CompletedBookings { get; set; }
    public int PendingBookings { get; set; }
    public int UpcomingBookingsNext7Days { get; set; }

    // === المستخدمون ===
    public int TotalTourists { get; set; }
    public int TotalTourGuides { get; set; }

    // === محفظته هو بس ===
    public decimal WalletBalance { get; set; }
    public decimal PendingBalance { get; set; }

    // === Reviews ===
    public int NewReviewsThisWeek { get; set; }
    public List<RecentReviewDto> RecentReviews { get; set; } = [];

    // === Attention Bookings ===
    public List<AttentionBookingDto> AttentionBookings { get; set; } = [];

    // === آخر الحجوزات ===
    public List<RecentBookingDto> RecentBookings { get; set; } = [];
}