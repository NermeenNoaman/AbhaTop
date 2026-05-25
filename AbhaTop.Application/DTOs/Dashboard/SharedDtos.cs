namespace AbhaTop.Application.DTOs.Dashboard;

public class RecentBookingDto
{
    public string BookingNumber { get; set; } = string.Empty;
    public string TouristName { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public DateOnly BookingDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public decimal TotalAmount { get; set; }
}

public class MonthlyRevenueDto
{
    public string Month { get; set; } = string.Empty;
    public decimal Revenue { get; set; }
}

public class TopDestinationDto
{
    public int Id { get; set; }
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? MainPhoto { get; set; }
    public int BookingsCount { get; set; }
    public decimal TotalRevenue { get; set; }
}

public class TopTourGuideDto
{
    public int Id { get; set; }
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? ProfilePhoto { get; set; }
    public double AverageRate { get; set; }
    public int TotalReviews { get; set; }
    public int TotalTrips { get; set; }
}

public class TopBookedEntityDto
{
    public int Id { get; set; }
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public int BookingsCount { get; set; }
}

public class SystemSettingAlertDto
{
    public string Key { get; set; } = string.Empty;
    public string Message { get; set; } = string.Empty;
    public string Severity { get; set; } = string.Empty; // "warning" | "error" | "info"
}

public class AttentionBookingDto
{
    public string BookingNumber { get; set; } = string.Empty;
    public string TouristName { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
    public string Status { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty; // "Pending" | "UpcomingSoon"
}

public class UpcomingTripDto
{
    public int EntityId { get; set; }
    public string EntityType { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public string? MainPhoto { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string TouristName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
}

public class ConfirmationTripDto
{
    public string BookingNumber { get; set; } = string.Empty;
    public string TouristName { get; set; } = string.Empty;
    public string TitleEn { get; set; } = string.Empty;
    public string TitleAr { get; set; } = string.Empty;
    public DateOnly StartDate { get; set; }
}

public class RecentReviewDto
{
    public string TouristName { get; set; } = string.Empty;
    public double Rate { get; set; }
    public string ReviewText { get; set; } = string.Empty;
    public DateOnly CreatedAt { get; set; }
}