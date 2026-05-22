namespace AbhaTop.Application.DTOs.Dashboard;

public class AdminDashboardDto
{
    // === المستخدمين ===
    public int TotalUsers { get; set; }
    public int TotalTourists { get; set; }
    public int TotalTourGuides { get; set; }
    public int TotalEmployees { get; set; }
    public int PendingTourGuides { get; set; }
    public int NewUsersThisMonth { get; set; }
    public int NewUsersLastMonth { get; set; }

    // === الحجوزات ===
    public int TotalBookings { get; set; }
    public int ActiveBookings { get; set; }
    public int CancelledBookings { get; set; }
    public int CompletedBookings { get; set; }

    // === الأوردرات (السوفينير شوب) ===
    public int TotalOrders { get; set; }
    public int PendingOrders { get; set; }
    public int CompletedOrders { get; set; }
    public int CancelledOrders { get; set; }
    public decimal TotalOrdersRevenue { get; set; }

    // === مالية ===
    public decimal TotalRevenue { get; set; }
    public decimal RevenueThisMonth { get; set; }
    public decimal RevenueLastMonth { get; set; }

    // === المحتوى ===
    public int TotalDestinations { get; set; }
    public int TotalFestivals { get; set; }
    public int TotalHeritageStays { get; set; }
    public int TotalSouvenirs { get; set; }
    public int TotalTransportations { get; set; }
    public int TotalEquipments { get; set; }

    // === Top Lists ===
    public List<TopDestinationDto> TopDestinations { get; set; } = [];
    public List<TopTourGuideDto> TopTourGuides { get; set; } = [];
    public TopBookedEntityDto? MostBookedFestival { get; set; }
    public TopBookedEntityDto? MostBookedHeritageStay { get; set; }

    // === System Alerts ===
    public List<SystemSettingAlertDto> SystemAlerts { get; set; } = [];

    // === Lists ===
    public List<RecentBookingDto> RecentBookings { get; set; } = [];
    public List<MonthlyRevenueDto> MonthlyRevenue { get; set; } = [];
}