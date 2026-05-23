using AbhaTop.API.DashboardService;
using AbhaTop.Application.DTOs.Dashboard;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.Infrastructure.Services;

public class DashboardService(
    ApplicationDbContext context,
    UserManager<ApplicationUser> userManager) : IDashboardService
{
    // ================================================================
    // ADMIN
    // ================================================================
    public async Task<AdminDashboardDto> GetAdminDashboardAsync()
    {
        var now = DateTime.UtcNow;
        var startOfMonth = new DateTime(now.Year, now.Month, 1);
        var startOfLastMonth = startOfMonth.AddMonths(-1);
        var startOfWeek = now.AddDays(-7);

        // --- Users ---
        var allUsers = await userManager.Users.ToListAsync();
        var tourists = await userManager.GetUsersInRoleAsync("Tourist");
        var tourGuides = await userManager.GetUsersInRoleAsync("TourGuide");
        var employees = await userManager.GetUsersInRoleAsync("Employee");
        var pendingGuides = await userManager.GetUsersInRoleAsync("Pending");

        var newUsersThisMonth = allUsers.Count(u => u.CreatedAt >= startOfMonth);
        var newUsersLastMonth = allUsers.Count(u => u.CreatedAt >= startOfLastMonth
                                                 && u.CreatedAt < startOfMonth);

        // --- Bookings ---
        var bookings = await context.Bookings.ToListAsync();
        var completedBookings = bookings.Where(b => b.Status == BookingStatuses.Completed).ToList();

        var revenueThisMonth = completedBookings
            .Where(b => b.BookingDate >= DateOnly.FromDateTime(startOfMonth))
            .Sum(b => b.TotalAmount);
        var revenueLastMonth = completedBookings
            .Where(b => b.BookingDate >= DateOnly.FromDateTime(startOfLastMonth) && b.BookingDate < DateOnly.FromDateTime(startOfMonth))
            .Sum(b => b.TotalAmount);

        // --- Monthly Revenue (آخر 6 شهور) ---
        var monthlyRevenue = Enumerable.Range(0, 6)
            .Select(i =>
            {
                var month = startOfMonth.AddMonths(-i);
                var rev = completedBookings
                    .Where(b => b.BookingDate.Year == month.Year
                             && b.BookingDate.Month == month.Month)
                    .Sum(b => b.TotalAmount);
                return new MonthlyRevenueDto { Month = month.ToString("MMM yyyy"), Revenue = rev };
            })
            .Reverse()
            .ToList();

        // --- Orders ---
        var orders = await context.Orders.ToListAsync();

        // --- Top Destinations ---
        var topDestStats = await context.BookingDetails
            .Where(bd => bd.EntityType == BookingEntityType.Destination)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new
            {
                EntityId = g.Key,
                BookingsCount = g.Count(),
                TotalRevenue = g.Sum(bd => bd.PriceAtBooking)
            })
            .OrderByDescending(x => x.BookingsCount)
            .Take(5)
            .ToListAsync();

        var topDestIds = topDestStats.Select(x => x.EntityId).ToList();
        var topDestEntities = await context.Destinations
            .Where(d => topDestIds.Contains(d.Id))
            .ToListAsync();

        var topDestinations = topDestStats.Select(x =>
        {
            var d = topDestEntities.FirstOrDefault(e => e.Id == x.EntityId);
            return new TopDestinationDto
            {
                Id = x.EntityId,
                TitleEn = d?.TitleEn ?? "—",
                TitleAr = d?.TitleAr ?? "—",
                MainPhoto = d?.MainPhoto,
                BookingsCount = x.BookingsCount,
                TotalRevenue = x.TotalRevenue
            };
        }).ToList();

        // --- Top TourGuides ---
        var allGuides = await context.Guides
            .Where(g => !g.IsDeleted)
            .ToListAsync();

        var guideIds = allGuides.Select(g => g.GuideId).ToList();

        var guideTripsCount = await context.BookingDetails
            .Where(bd => bd.GuideId.HasValue && guideIds.Contains(bd.GuideId.Value))
            .GroupBy(bd => bd.GuideId!.Value)
            .Select(g => new { GuideId = g.Key, Count = g.Select(bd => bd.BookingNumber).Distinct().Count() })
            .ToListAsync();

        var guideReviews = await context.Reviews
            .Where(r => r.GuideRate.HasValue)
            .Include(r => r.BookingNumberNavigation)
                .ThenInclude(b => b.BookingDetails)
            .ToListAsync();

        var topGuides = allGuides.Select(g =>
        {
            var trips = guideTripsCount.FirstOrDefault(x => x.GuideId == g.GuideId);
            var reviews = guideReviews
                .Where(r => r.BookingNumberNavigation.BookingDetails.Any(bd => bd.GuideId == g.GuideId))
                .ToList();
            return new TopTourGuideDto
            {
                Id = g.GuideId,
                NameEn = g.NameEn ?? "—",
                NameAr = g.NameAr ?? "—",
                ProfilePhoto = g.ProfilePhoto,
                AverageRate = reviews.Any() ? Math.Round((double)reviews.Average(r => r.GuideRate!.Value), 1) : 0,
                TotalReviews = reviews.Count,
                TotalTrips = trips?.Count ?? 0
            };
        })
        .OrderByDescending(g => g.AverageRate)
        .Take(5)
        .ToList();

        // --- Most Booked HeritageStay ---
        var heritageStats = await context.BookingDetails
            .Where(bd => bd.EntityType == BookingEntityType.HeritageStay)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new { EntityId = g.Key, Count = g.Count() })
            .OrderByDescending(x => x.Count)
            .FirstOrDefaultAsync();

        TopBookedEntityDto? mostBookedHeritage = null;
        if (heritageStats != null)
        {
            var stay = await context.HeritageStays.FindAsync(heritageStats.EntityId);
            if (stay != null)
                mostBookedHeritage = new TopBookedEntityDto
                {
                    Id = stay.Id,
                    TitleEn = stay.TitleEn,
                    TitleAr = stay.TitleAr,
                    BookingsCount = heritageStats.Count
                };
        }

        
        // --- System Alerts ---
        var systemAlerts = new List<SystemSettingAlertDto>();
        var systemSetting = await context.SystemSettings.FirstOrDefaultAsync();

        if (systemSetting == null)
        {
            systemAlerts.Add(new SystemSettingAlertDto
            {
                Key = "SystemSettings",
                Message = "No system settings found — please configure the system",
                Severity = "error"
            });
        }
        else
        {
            if (systemSetting.CommissionRate <= 0)
                systemAlerts.Add(new SystemSettingAlertDto
                {
                    Key = "CommissionRate",
                    Message = "Commission rate is 0 — please review",
                    Severity = "warning"
                });

            if (systemSetting.VatPercentage <= 0)
                systemAlerts.Add(new SystemSettingAlertDto
                {
                    Key = "VatPercentage",
                    Message = "VAT percentage is 0 — please review",
                    Severity = "warning"
                });

            if (string.IsNullOrWhiteSpace(systemSetting.StartScreen))
                systemAlerts.Add(new SystemSettingAlertDto
                {
                    Key = "StartScreen",
                    Message = "Start screen is not configured",
                    Severity = "info"
                });
        }

        // --- Recent Bookings ---
        var recentBookings = await context.Bookings
            .Include(b => b.User)
            .Include(b => b.BookingDetails)
            .OrderByDescending(b => b.BookingDate)
            .Take(10)
            .Select(b => new RecentBookingDto
            {
                BookingNumber = b.BookingNumber.ToString(),
                TouristName = b.User.FullName,
                EntityType = b.BookingDetails.FirstOrDefault()!.EntityType.ToString(),
                BookingDate = b.BookingDate,
                Status = b.Status,
                TotalAmount = b.TotalAmount
            })
            .ToListAsync();

        return new AdminDashboardDto
        {
            TotalUsers = allUsers.Count,
            TotalTourists = tourists.Count,
            TotalTourGuides = tourGuides.Count,
            TotalEmployees = employees.Count,
            PendingTourGuides = pendingGuides.Count,
            NewUsersThisMonth = newUsersThisMonth,
            NewUsersLastMonth = newUsersLastMonth,

            TotalBookings = bookings.Count,
            ActiveBookings = bookings.Count(b => b.Status == BookingStatuses.Confirmed),
            CancelledBookings = bookings.Count(b => b.Status == BookingStatuses.Cancelled),
            CompletedBookings = completedBookings.Count,

            TotalOrders = orders.Count,
            PendingOrders = orders.Count(o => o.Status == "Pending"),
            CompletedOrders = orders.Count(o => o.Status == "Completed"),
            CancelledOrders = orders.Count(o => o.Status == "Cancelled"),
            TotalOrdersRevenue = orders.Where(o => o.Status == "Completed").Sum(o => o.GrandTotal),

            TotalRevenue = completedBookings.Sum(b => b.TotalAmount),
            RevenueThisMonth = revenueThisMonth,
            RevenueLastMonth = revenueLastMonth,

            TotalDestinations = await context.Destinations.CountAsync(d => !d.IsDeleted),
            TotalFestivals = await context.Festivals.CountAsync(f => !f.IsDeleted),
            TotalHeritageStays = await context.HeritageStays.CountAsync(h => !h.IsDeleted),
            TotalSouvenirs = await context.Souvenirs.CountAsync(s => !s.IsDeleted),
            TotalTransportations = await context.Transportations.CountAsync(t => !t.IsDeleted),
            TotalEquipments = await context.Equipments.CountAsync(e => !e.IsDeleted),

            TopDestinations = topDestinations,
            TopTourGuides = topGuides,
            MostBookedHeritageStay = mostBookedHeritage,

            SystemAlerts = systemAlerts,
            RecentBookings = recentBookings,
            MonthlyRevenue = monthlyRevenue
        };
    }

    // ================================================================
    // EMPLOYEE
    // ================================================================
    public async Task<EmployeeDashboardDto> GetEmployeeDashboardAsync(int userId)
    {
        var now = DateTime.UtcNow;
        var todayOnly = DateOnly.FromDateTime(now);
        var next7DaysOnly = DateOnly.FromDateTime(now.AddDays(7));
        var startOfWeek = DateOnly.FromDateTime(now.AddDays(-7));

        var bookings = await context.Bookings.ToListAsync();
        var tourists = await userManager.GetUsersInRoleAsync("Tourist");
        var tourGuides = await userManager.GetUsersInRoleAsync("TourGuide");
        var pendingGuides = await userManager.GetUsersInRoleAsync("Pending");

        var wallet = await context.Wallets
            .FirstOrDefaultAsync(w => w.OwnerId == userId);

        // --- Attention Bookings (Pending + Upcoming 7 days) ---
        var attentionBookings = await context.Bookings
            .Include(b => b.User)
            .Include(b => b.BookingDetails)
            .Where(b => b.Status == "Pending"
                     || (b.StartDate >= todayOnly
                      && b.StartDate <= next7DaysOnly
                      && b.Status == "Confirmed"))
            .OrderBy(b => b.StartDate)
            .Take(10)
            .Select(b => new AttentionBookingDto
            {
                BookingNumber = b.BookingNumber.ToString(),
                TouristName = b.User.FullName,
                EntityType = b.BookingDetails.FirstOrDefault()!.EntityType.ToString(),
                StartDate = b.StartDate,
                Status = b.Status,
                Reason = b.Status == "Pending" ? "Pending" : "UpcomingSoon"
            })
            .ToListAsync();

        // --- Recent Reviews ---
        var recentReviews = await context.Reviews
            .Include(r => r.User)
            .OrderByDescending(r => r.CreatedAt)
            .Take(5)
            .Select(r => new RecentReviewDto
            {
                TouristName = r.User.FullName,
                Rate = (double)r.Rate,
                ReviewText = r.ReviewText,
                CreatedAt = r.CreatedAt
            })
            .ToListAsync();

        var newReviewsThisWeek = await context.Reviews
            .CountAsync(r => r.CreatedAt >= startOfWeek);

        // --- Recent Bookings ---
        var recentBookings = await context.Bookings
            .Include(b => b.User)
            .Include(b => b.BookingDetails)
            .OrderByDescending(b => b.BookingDate)
            .Take(10)
            .Select(b => new RecentBookingDto
            {
                BookingNumber = b.BookingNumber.ToString(),
                TouristName = b.User.FullName,
                EntityType = b.BookingDetails.FirstOrDefault()!.EntityType.ToString(),
                BookingDate = b.BookingDate,
                Status = b.Status,
                TotalAmount = b.TotalAmount
            })
            .ToListAsync();

        return new EmployeeDashboardDto
        {
            TotalDestinations = await context.Destinations.CountAsync(d => !d.IsDeleted),
            TotalFestivals = await context.Festivals.CountAsync(f => !f.IsDeleted),
            TotalHeritageStays = await context.HeritageStays.CountAsync(h => !h.IsDeleted),
            TotalSouvenirs = await context.Souvenirs.CountAsync(s => !s.IsDeleted),
            TotalTransportations = await context.Transportations.CountAsync(t => !t.IsDeleted),
            TotalEquipments = await context.Equipments.CountAsync(e => !e.IsDeleted),

            TotalBookings = bookings.Count,
            ActiveBookings = bookings.Count(b => b.Status == BookingStatuses.Confirmed),
            CancelledBookings = bookings.Count(b => b.Status == BookingStatuses.Cancelled),
            CompletedBookings = bookings.Count(b => b.Status == BookingStatuses.Completed),
            PendingBookings = bookings.Count(b => b.Status == BookingStatuses.Pending),
            UpcomingBookingsNext7Days = bookings.Count(b =>
                                            b.StartDate >= todayOnly &&
                                            b.StartDate <= next7DaysOnly &&
                                            b.Status == BookingStatuses.Confirmed),
            TotalTourists = tourists.Count,
            TotalTourGuides = tourGuides.Count,
            PendingTourGuides = pendingGuides.Count,

            WalletBalance = wallet?.Balance ?? 0,
            PendingBalance = wallet?.PendingBalance ?? 0,

            NewReviewsThisWeek = newReviewsThisWeek,
            RecentReviews = recentReviews,
            AttentionBookings = attentionBookings,
            RecentBookings = recentBookings
        };
    }

    // ================================================================
    // TOURGUIDE
    // ================================================================
    public async Task<TourGuideDashboardDto> GetTourGuideDashboardAsync(int userId)
    {
        var guide = await context.Guides
            .Include(g => g.TourPhotos)
            .FirstOrDefaultAsync(g => g.UserId == userId && !g.IsDeleted);

        if (guide is null)
            return new TourGuideDashboardDto();

        var now = DateTime.UtcNow;
        var todayOnly = DateOnly.FromDateTime(now);
        var startOfMonth = new DateTime(now.Year, now.Month, 1);
        var in30Days = DateOnly.FromDateTime(now.AddDays(30));


        // --- Profile Completion ---
        var missingFields = new List<string>();
        if (string.IsNullOrEmpty(guide.ProfilePhoto)) missingFields.Add("Profile Photo");
        if (string.IsNullOrEmpty(guide.SpecializationsEn) || string.IsNullOrEmpty(guide.SpecializationsAr)) missingFields.Add("Specialization");
        if (string.IsNullOrEmpty(guide.Tourismlicense)) missingFields.Add("Tourism License PDF");
        if (string.IsNullOrEmpty(guide.BioEn) || string.IsNullOrEmpty(guide.BioAr)) missingFields.Add("Bio");
        if (string.IsNullOrEmpty(guide.CoverageAreaEn) || string.IsNullOrEmpty(guide.CoverageAreaAr)) missingFields.Add("Coverage Area");
        if (string.IsNullOrEmpty(guide.LanguagesEn) || string.IsNullOrEmpty(guide.LanguagesAr)) missingFields.Add("Languages");
        if (string.IsNullOrEmpty(guide.IDnumber)) missingFields.Add("ID Number");
        if (string.IsNullOrEmpty(guide.NameEn) || string.IsNullOrEmpty(guide.NameAr)) missingFields.Add("Name");
        if ( string.IsNullOrEmpty(guide.Tourismlicense)) missingFields.Add("Tourismlicense");

        var totalFields = 9;
        var completedFields = totalFields - missingFields.Count;
        var profilePercent = (int)Math.Round((double)completedFields / totalFields * 100);

        // --- Languages ---
        var languagesEn = guide.LanguagesEn;
        var languagesAr = guide.LanguagesAr;

        // --- BookingDetails الخاصة بالمرشد ---
        var guideBookingDetails = await context.BookingDetails
            
            .Include(bd => bd.BookingNumberNavigation)
                .ThenInclude(b => b.User)
                .Where(bd => bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled) // استبعاد الملغية من الحسبة
            .Where(bd => bd.GuideId == guide.GuideId)
            .ToListAsync();

        var guideBookings = guideBookingDetails
            .Select(bd => bd.BookingNumberNavigation)
            .DistinctBy(b => b.BookingNumber)
            .ToList();

        // --- Destination IDs بتاعته (للعرض) ---
        var guideDestinationIds = await context.Destinations
            .Where(d => d.GuideId == guide.GuideId && !d.IsDeleted)
            .Select(d => d.Id)
            .ToListAsync();

        // --- Destination entities للـ upcoming trips ---
        var destinationEntities = await context.Destinations
            .Where(d => guideDestinationIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id);

        // --- Upcoming Trips ---
        var upcomingTrips = guideBookingDetails
            .Where(bd => bd.BookingNumberNavigation.StartDate > todayOnly
                      && bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled)
            .OrderBy(bd => bd.BookingNumberNavigation.StartDate)
            .Take(5)
            .Select(bd =>
            {
                var b = bd.BookingNumberNavigation;
                destinationEntities.TryGetValue(bd.EntityId, out var dest);
                return new UpcomingTripDto
                {
                    EntityId = bd.EntityId,
                    EntityType = bd.EntityType.ToString(),
                    TitleEn = dest?.TitleEn ?? "—",
                    TitleAr = dest?.TitleAr ?? "—",
                    MainPhoto = dest?.MainPhoto,
                    StartDate = b.StartDate,
                    EndDate = b.EndDate,
                    TouristName = b.User.FullName,
                    Status = b.Status
                };
            })
            .ToList();

        // --- Trips Needing Confirmation ---
        var tripsNeedingConfirmation = guideBookings
            .Where(b => b.Status == BookingStatuses.Pending)
            .Take(5)
            .Select(b =>
            {
                var detail = guideBookingDetails.First(bd => bd.BookingNumber == b.BookingNumber);
                destinationEntities.TryGetValue(detail.EntityId, out var dest);
                return new ConfirmationTripDto
                {
                    BookingNumber = b.BookingNumber.ToString(),
                    TouristName = b.User.FullName,
                    TitleEn = dest?.TitleEn ?? "—",
                    TitleAr = dest?.TitleAr ?? "—",
                    StartDate = b.StartDate
                };
            })
            .ToList();

        // --- Reviews على الـ Guide ---
        var reviews = await context.Reviews
            .Include(r => r.User)
            .Where(r => r.GuideRate.HasValue
                     && r.BookingNumberNavigation.BookingDetails
                            .Any(bd => bd.GuideId == guide.GuideId))
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        // --- ChatRooms ---
        var activeChatRooms = await context.ChatRooms
            .CountAsync(cr => cr.GuideId == userId);

        // --- Wallet ---
        var wallet = await context.Wallets
            .FirstOrDefaultAsync(w => w.OwnerId == userId);

        var totalEarnings = guideBookings
            .Where(b => b.Status == BookingStatuses.Completed)
            .Sum(b => b.TotalAmount);

        var earningsThisMonth = guideBookings
            .Where(b => b.Status == BookingStatuses.Completed && b.BookingDate >= DateOnly.FromDateTime(startOfMonth))
            .Sum(b => b.TotalAmount);


        return new TourGuideDashboardDto
        {
            NameEn = guide.NameEn ?? "—",
            NameAr = guide.NameAr ?? "—",
            ProfilePhoto = guide.ProfilePhoto,
            ProfileCompletionPercentage = profilePercent,
            MissingProfileFields = missingFields,
            LanguagesEn = languagesEn,
            LanguagesAr = languagesAr,

            TotalTrips = guideBookings.Count,
            UpcomingTrips = guideBookings.Count(b => b.StartDate > todayOnly
                                                                  && b.Status != BookingStatuses.Cancelled),
            CompletedTrips = guideBookings.Count(b => b.Status == BookingStatuses.Completed),
            ActiveTrips = guideBookings.Count(b => b.Status == BookingStatuses.Confirmed),
            TripsNeedingConfirmation = guideBookings.Count(b => b.Status == BookingStatuses.Pending),

            TotalEarnings = totalEarnings,
            EarningsThisMonth = earningsThisMonth,
            WalletBalance = wallet?.Balance ?? 0,
            PendingBalance = wallet?.PendingBalance ?? 0,
            
            // في الـ return
            SubscriptionExpiry = guide.SubscriptionExpiry,
            IsSubscriptionActive = guide.SubscriptionExpiry.HasValue && guide.SubscriptionExpiry >= todayOnly,
            IsSubscriptionExpiringSoon = guide.SubscriptionExpiry.HasValue
                             && guide.SubscriptionExpiry >= todayOnly
                             && guide.SubscriptionExpiry <= in30Days,
            AverageGuideRate = reviews.Any()
                                           ? Math.Round((double)reviews.Average(r => r.GuideRate!.Value), 1)
                                           : 0,
            TotalReviews = reviews.Count,

            TotalDestinations = guideDestinationIds.Count,
            TotalTourPhotos = guide.TourPhotos.Count,

            ActiveChatRooms = activeChatRooms,

            UpcomingTripsList = upcomingTrips,
            TripsNeedingConfirmationList = tripsNeedingConfirmation,
            RecentReviews = reviews.Take(5).Select(r => new RecentReviewDto
            {
                TouristName = r.User.FullName,
                Rate = (double)r.GuideRate!.Value,
                ReviewText = r.ReviewText,
                CreatedAt = r.CreatedAt
            }).ToList()
        };
    }
}