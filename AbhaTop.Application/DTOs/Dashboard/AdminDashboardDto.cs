namespace AbhaTop.Application.DTOs.Dashboard;

public class AdminDashboardDto
{
    // === المستخدمين ===
    public int TotalUsers { get; set; }
    public int TotalTourists { get; set; }
    public int TotalTourGuides { get; set; }
    public int TotalEmployees { get; set; }
    public int PendingTourGuides { get; set; }

    // === الحجوزات ===
    public int TotalBookings { get; set; }
    public int ActiveBookings { get; set; }
    public int CancelledBookings { get; set; }
    public int CompletedBookings { get; set; }
    public int PendingBookings { get; set; } // العداد المعلق المعدّل

    // === الأوردرات (طلبات المتجر) ===
    public int TotalOrders { get; set; }
    public int PendingOrders { get; set; }
    public int CompletedOrders { get; set; }
    public int CancelledOrders { get; set; }
    public decimal TotalOrdersRevenue { get; set; }

    // === مالية ===
    public decimal TotalRevenue { get; set; }

    // === العدادات المطلوبة بالكامل في كارد المحتوى ===
    public int TotalDestinations { get; set; }
    public int TotalHeritageStays { get; set; } // النُزل الريفية
    public int TotalSouvenirs { get; set; }      // المنتجات في المتجر
    public int TotalTransportations { get; set; } // العربيات والسيارات
    public int TotalEquipments { get; set; }      // أدوات الحجز

    // === Top Lists ===
    public List<TopDestinationDto> TopDestinations { get; set; } = [];
    public List<TopTourGuideDto> TopTourGuides { get; set; } = [];
    public List<TopBookedEntityDto> TopHeritageStays { get; set; } = []; // مصفوفة النزل الاكثر حجزاً
    public List<MonthlyRevenueDto> MonthlyRevenue { get; set; } = [];
}