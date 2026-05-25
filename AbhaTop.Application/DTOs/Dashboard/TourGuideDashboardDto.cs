namespace AbhaTop.Application.DTOs.Dashboard;

public class TourGuideDashboardDto
{
    // === معلومات المرشد ===
    public string NameEn { get; set; } = string.Empty;
    public string NameAr { get; set; } = string.Empty;
    public string? ProfilePhoto { get; set; }
    public int ProfileCompletionPercentage { get; set; }
    public List<string> MissingProfileFields { get; set; } = [];

    // === اللغات ===
    public string LanguagesEn { get; set; } = null!;
    public string LanguagesAr { get; set; } = null!;
    // === الرحلات ===
    public int TotalTrips { get; set; }
    public int UpcomingTrips { get; set; }
    public int CompletedTrips { get; set; }
    public int ActiveTrips { get; set; }
    public int TripsNeedingConfirmation { get; set; }

    // === مالية ===
    public decimal TotalEarnings { get; set; }
    public decimal EarningsThisMonth { get; set; }
    public decimal WalletBalance { get; set; }
    public decimal PendingBalance { get; set; }
    public DateOnly? SubscriptionExpiry { get; set; }
    public bool IsSubscriptionActive { get; set; }
    public bool IsSubscriptionExpiringSoon { get; set; } // خلال 30 يوم

    // === التقييم ===
    public double AverageGuideRate { get; set; }
    public int TotalReviews { get; set; }

    // === المحتوى ===
    public int TotalDestinations { get; set; }
    public int TotalTourPhotos { get; set; }

    // === Chat ===
    public int ActiveChatRooms { get; set; }

    // === Lists ===
    public List<UpcomingTripDto> UpcomingTripsList { get; set; } = [];
    public List<RecentReviewDto> RecentReviews { get; set; } = [];
    public List<ConfirmationTripDto> TripsNeedingConfirmationList { get; set; } = [];
}