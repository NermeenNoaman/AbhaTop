namespace AbhaTop.Application.DTOs.Dashboard;

public class TourGuideDashboardDto
{
    // === الـ 3 كاردات العلوية للرئيسية الحين ===
    public int TotalTrips { get; set; }
    public int UpcomingTrips { get; set; }
    public int TripsNeedingConfirmation { get; set; }

    // === المعروضات المضافة والرحلات الخاصة به شخصياً ===
    public int TotalOffers { get; set; }
    public int TotalBookings { get; set; }
    public int CompletedTrips { get; set; } // حسابه الدقيق لرحلاته هو فقط الحين

    // === مصفوفة أعلى 3 وجهات حجوزات فقط ===
    public List<TopDestinationDto> FamousDestinations { get; set; } = [];
}