<<<<<<< Updated upstream
﻿using AbhaTop.Application.DTOs.Dashboard;
=======
using AbhaTop.Application.DTOs.Dashboard;
>>>>>>> Stashed changes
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
<<<<<<< Updated upstream
    // 1️⃣ ADMIN STATS: العدادات والكاردات الفوقية الشاملة بالملي
=======
    // 1️⃣ ADMIN STATS: العدادات والكاردات الفوقية الشاملة بالملي (مصحح لإظهار المهرجانات)
>>>>>>> Stashed changes
    // ================================================================
    public async Task<object> GetAdminStatsAsync()
    {
        // سحب العدادات مباشرة وبأعلى كفاءة لعدم تهنيج السيرفر
        var bookingsQuery = context.Bookings.AsNoTracking();
        var ordersQuery = context.Orders.AsNoTracking();

        var bookingsCount = await bookingsQuery.CountAsync();
        var activeCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Confirmed);
        var cancelledCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Cancelled);
        var completedCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Completed);
<<<<<<< Updated upstream

        // 🎯 إصلاح الحجوزات المعلقة (تنتظر تأكيد السائح أو الحجز الفعلي المعلق)
=======
>>>>>>> Stashed changes
        var pendingCount = await bookingsQuery.CountAsync(b => b.Status == "Pending" || b.Status == BookingStatuses.Pending);

        // عدادات المتجر والطلبات
        var totalOrders = await ordersQuery.CountAsync();
        var pendingOrders = await ordersQuery.CountAsync(o => o.Status == "Pending");
        var completedOrders = await ordersQuery.CountAsync(o => o.Status == "Completed");
        var cancelledOrders = await ordersQuery.CountAsync(o => o.Status == "Cancelled");
        var totalOrdersRevenue = await ordersQuery.Where(o => o.Status == "Completed").SumAsync(o => (decimal?)o.GrandTotal) ?? 0.0m;

        // إجمالي الإيرادات المالية للحجوزات المكتملة
        var totalRevenue = await bookingsQuery.Where(b => b.Status == BookingStatuses.Completed).SumAsync(b => (decimal?)b.TotalAmount) ?? 0.0m;

        // عداد المستخدمين حسب الأدوار
        var totalUsers = await context.Users.AsNoTracking().CountAsync();
        var touristRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Tourist").Select(r => r.Id).FirstOrDefaultAsync();
        var touristsCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == touristRoleId);

        var guideRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "TourGuide" || r.Name == "ApprovedGuide").Select(r => r.Id).FirstOrDefaultAsync();
        var guidesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == guideRoleId);

        var employeeRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Employee").Select(r => r.Id).FirstOrDefaultAsync();
        var employeesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == employeeRoleId);

<<<<<<< Updated upstream
        // 💥 إضافة العدادات الناقصة والمطلوبة للسيستم بالكامل:
=======
        // جلب عدادات المحتوى بما فيها المهرجانات التي تم إصلاحها 🎯
>>>>>>> Stashed changes
        var totalDestinations = await context.Destinations.AsNoTracking().CountAsync(d => !d.IsDeleted);
        var totalFestivals = await context.Festivals.AsNoTracking().CountAsync(f => !f.IsDeleted); // تعديل الإصلاح هنا
        var totalHeritageStays = await context.HeritageStays.AsNoTracking().CountAsync(h => !h.IsDeleted);
        var totalEquipments = await context.Equipments.AsNoTracking().CountAsync(e => !e.IsDeleted); // الأدوات
        var totalTransportations = await context.Transportations.AsNoTracking().CountAsync(t => !t.IsDeleted); // السيارات والاتوبيسات
        var totalSouvenirs = await context.Souvenirs.AsNoTracking().CountAsync(s => !s.IsDeleted); // منتجات المتجر

        return new
        {
            TotalUsers = totalUsers,
            TotalTourists = touristsCount,
            TotalTourGuides = guidesCount,
            TotalEmployees = employeesCount,

            TotalBookings = bookingsCount,
            ActiveBookings = activeCount,
            CancelledBookings = cancelledCount,
            CompletedBookings = completedCount,
            PendingBookings = pendingCount, // الكارد المطلوب

            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            CompletedOrders = completedOrders,
            CancelledOrders = cancelledOrders,
            TotalOrdersRevenue = totalOrdersRevenue,
            TotalRevenue = totalRevenue,

            // المعطيات المضافة المتبقية
            TotalDestinations = totalDestinations,
            TotalFestivals = totalFestivals, // إرسالها للفرونت إند
            TotalHeritageStays = totalHeritageStays,
            TotalEquipments = totalEquipments,
            TotalTransportations = totalTransportations,
            TotalSouvenirs = totalSouvenirs
        };
    }

    // ================================================================
<<<<<<< Updated upstream
    // 2️⃣ ADMIN CHARTS: سحب بيانات الرسم البياني منفصلاً
=======
    // 2️⃣ ADMIN CHARTS: سحب بيانات الرسم البياني
>>>>>>> Stashed changes
    // ================================================================
    public async Task<object> GetAdminChartsAsync()
    {
        var now = DateTime.UtcNow;
        var startOfMonth = new DateTime(now.Year, now.Month, 1);
        var startOfLastMonth = startOfMonth.AddMonths(-1);
        var startOfWeek = now.AddDays(-7);

        // --- Users ---
        var allUsers = await userManager.Users.ToListAsync();
        var tourists = await userManager.GetUsersInRoleAsync("Tourist");
        var tourGuides = await context.Guides
            .Where(g => !g.IsDeleted)
            .Include(g => g.User)
            .ToListAsync();
        var employees = await userManager.GetUsersInRoleAsync("Employee");
        
        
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
                var rev = completedBookingsQuery
                    .Where(b => b.BookingDate.Year == month.Year && b.BookingDate.Month == month.Month)
                    .Sum(b => (decimal?)b.TotalAmount) ?? 0.0m;

                return new MonthlyRevenueDto { Month = month.ToString("MMM yyyy"), Revenue = rev };
            })
            .Reverse()
            .ToList();

        return new { MonthlyRevenue = monthlyRevenue };
    }

    // ================================================================
    // 3️⃣ ADMIN TOP LISTINGS: سحب القوائم والـ Top ريتينج منفصلاً
    // ================================================================
    public async Task<object> GetAdminTopListingsAsync()
    {
        // أفضل 5 وجهات
        var topDestStats = await context.BookingDetails.AsNoTracking()
            .Where(bd => bd.EntityType == BookingEntityType.Destination)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new { EntityId = g.Key, BookingsCount = g.Count(), TotalRevenue = g.Sum(bd => bd.PriceAtBooking) })
            .OrderByDescending(x => x.BookingsCount).Take(5).ToListAsync();

        var topDestIds = topDestStats.Select(x => x.EntityId).ToList();
        var topDestEntities = await context.Destinations.AsNoTracking().Where(d => topDestIds.Contains(d.Id)).ToListAsync();
        var topDestinations = topDestStats.Select(x => {
            var d = topDestEntities.FirstOrDefault(e => e.Id == x.EntityId);
            return new TopDestinationDto { Id = x.EntityId, TitleEn = d?.TitleEn ?? "—", TitleAr = d?.TitleAr ?? "—", MainPhoto = d?.MainPhoto, BookingsCount = x.BookingsCount, TotalRevenue = x.TotalRevenue };
        }).ToList();

        // 🎯 إصلاح وجلب النُزل الريفية الأكثر حجزاً بدقة شديدة ومنع اختفائها
        var heritageStats = await context.BookingDetails.AsNoTracking()
            .Where(bd => bd.EntityType == BookingEntityType.HeritageStay)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new { EntityId = g.Key, Count = g.Count() })
            .OrderByDescending(x => x.Count).Take(5).ToListAsync();

        var topHeritageList = new List<TopBookedEntityDto>();
        foreach (var stat in heritageStats)
        {
            var stay = await context.HeritageStays.AsNoTracking().FirstOrDefaultAsync(h => h.Id == stat.EntityId);
            if (stay != null)
            {
                topHeritageList.Add(new TopBookedEntityDto { Id = stay.Id, TitleEn = stay.TitleEn, TitleAr = stay.TitleAr, BookingsCount = stat.Count });
            }
        }

        // أفضل 5 مرشدين
        var allGuides = await context.Guides.AsNoTracking().Where(g => !g.IsDeleted).ToListAsync();
        var guideIds = allGuides.Select(g => g.GuideId).ToList();
        var guideTripsCount = await context.BookingDetails.AsNoTracking().Where(bd => bd.GuideId.HasValue && guideIds.Contains(bd.GuideId.Value)).GroupBy(bd => bd.GuideId!.Value).Select(g => new { GuideId = g.Key, Count = g.Select(bd => bd.BookingNumber).Distinct().Count() }).ToListAsync();
        var guideReviews = await context.Reviews.AsNoTracking().Where(r => r.GuideRate.HasValue).Include(r => r.BookingNumberNavigation).ThenInclude(b => b.BookingDetails).ToListAsync();

        var topGuides = allGuides.Select(g => {
            var trips = guideTripsCount.FirstOrDefault(x => x.GuideId == g.GuideId);
            var reviews = guideReviews.Where(r => r.BookingNumberNavigation.BookingDetails.Any(bd => bd.GuideId == g.GuideId)).ToList();
            return new TopTourGuideDto { Id = g.GuideId, NameEn = g.NameEn ?? "—", NameAr = g.NameAr ?? "—", ProfilePhoto = g.ProfilePhoto, AverageRate = reviews.Any() ? Math.Round((double)reviews.Average(r => r.GuideRate!.Value), 1) : 0, TotalReviews = reviews.Count, TotalTrips = trips?.Count ?? 0 };
        }).OrderByDescending(g => g.AverageRate).Take(5).ToList();

        return new
        {
            TopDestinations = topDestinations,
            TopHeritageStays = topHeritageList, // النزل الأكثر حجزاً أصبحت مصفوفة جاهزة
            TopTourGuides = topGuides
        };
    }

<<<<<<< Updated upstream
    // (تظل ميثود كود الـ EmployeeDashboard و الـ TourGuideDashboard التابعة كما هي بالملي...)
    public async Task<EmployeeDashboardDto> GetEmployeeDashboardAsync(int userId)
=======
    // ================================================================
    // 💼 EMPLOYEE - 1️⃣ STATS: العدادات الفوقية والمحتوى (مصحح لإظهار المهرجانات)
    // ================================================================
    public async Task<object> GetEmployeeStatsAsync()
>>>>>>> Stashed changes
    {
        var bookingsCount = await context.Bookings.AsNoTracking().CountAsync();
        var activeCount = await context.Bookings.AsNoTracking().CountAsync(b => b.Status == BookingStatuses.Confirmed);
        var cancelledCount = await context.Bookings.AsNoTracking().CountAsync(b => b.Status == BookingStatuses.Cancelled);
        var completedCount = await context.Bookings.AsNoTracking().CountAsync(b => b.Status == BookingStatuses.Completed);
        var pendingCount = await context.Bookings.AsNoTracking().CountAsync(b => b.Status == BookingStatuses.Pending);
        var wallet = await context.Wallets.AsNoTracking().FirstOrDefaultAsync(w => w.OwnerId == userId);

<<<<<<< Updated upstream
        return new EmployeeDashboardDto
=======
        var bookingsCount = await bookingsQuery.CountAsync();
        var activeCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Confirmed);
        var cancelledCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Cancelled);
        var completedCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Completed);
        var pendingCount = await bookingsQuery.CountAsync(b => b.Status == "Pending" || b.Status == BookingStatuses.Pending);

        var totalOrders = await ordersQuery.CountAsync();
        var pendingOrders = await ordersQuery.CountAsync(o => o.Status == "Pending");
        var completedOrders = await ordersQuery.CountAsync(o => o.Status == "Completed");
        var cancelledOrders = await ordersQuery.CountAsync(o => o.Status == "Cancelled");

        var totalUsers = await context.Users.AsNoTracking().CountAsync();

        var touristRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Tourist").Select(r => r.Id).FirstOrDefaultAsync();
        var touristsCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == touristRoleId);

        var guideRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "TourGuide" || r.Name == "ApprovedGuide").Select(r => r.Id).FirstOrDefaultAsync();
        var guidesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == guideRoleId);

        var employeeRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Employee").Select(r => r.Id).FirstOrDefaultAsync();
        var employeesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == employeeRoleId);

        // جلب عدادات المحتوى الكلي بما فيها المهرجانات للموظف 🎯
        var totalDestinations = await context.Destinations.AsNoTracking().CountAsync(d => !d.IsDeleted);
        var totalFestivals = await context.Festivals.AsNoTracking().CountAsync(f => !f.IsDeleted); // تعديل الإصلاح هنا
        var totalHeritageStays = await context.HeritageStays.AsNoTracking().CountAsync(h => !h.IsDeleted);
        var totalEquipments = await context.Equipments.AsNoTracking().CountAsync(e => !e.IsDeleted);
        var totalTransportations = await context.Transportations.AsNoTracking().CountAsync(t => !t.IsDeleted);
        var totalSouvenirs = await context.Souvenirs.AsNoTracking().CountAsync(s => !s.IsDeleted);

        return new
>>>>>>> Stashed changes
        {
            TotalDestinations = await context.Destinations.AsNoTracking().CountAsync(d => !d.IsDeleted),
            TotalHeritageStays = await context.HeritageStays.AsNoTracking().CountAsync(h => !h.IsDeleted),
            TotalBookings = bookingsCount,
            ActiveBookings = activeCount,
            CancelledBookings = cancelledCount,
            CompletedBookings = completedCount,
            PendingBookings = pendingCount,
<<<<<<< Updated upstream
            WalletBalance = wallet?.Balance ?? 0,
            PendingBalance = wallet?.PendingBalance ?? 0,
            AttentionBookings = new List<AttentionBookingDto>(),
            RecentBookings = new List<RecentBookingDto>(),
            RecentReviews = new List<RecentReviewDto>()
        };
    }

    public async Task<TourGuideDashboardDto> GetTourGuideDashboardAsync(int userId)
    {
        var guide = await context.Guides.Include(g => g.TourPhotos).FirstOrDefaultAsync(g => g.UserId == userId && !g.IsDeleted);
        if (guide is null) return new TourGuideDashboardDto();
=======

            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            CompletedOrders = completedOrders,
            CancelledOrders = cancelledOrders,

            TotalDestinations = totalDestinations,
            TotalFestivals = totalFestivals, // إرسالها للفرونت إند الخاص بالموظف
            TotalHeritageStays = totalHeritageStays,
            TotalEquipments = totalEquipments,
            TotalTransportations = totalTransportations,
            TotalSouvenirs = totalSouvenirs
        };
    }

    // ================================================================
    // 💼 EMPLOYEE - 2️⃣ TOP LISTINGS: القوائم والترتيب الجداول
    // ================================================================
    public async Task<object> GetEmployeeTopListingsAsync()
    {
        var topDestStats = await context.BookingDetails.AsNoTracking()
            .Where(bd => bd.EntityType == BookingEntityType.Destination)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new { EntityId = g.Key, BookingsCount = g.Count() })
            .OrderByDescending(x => x.BookingsCount).Take(5).ToListAsync();

        var topDestIds = topDestStats.Select(x => x.EntityId).ToList();
        var topDestEntities = await context.Destinations.AsNoTracking().Where(d => topDestIds.Contains(d.Id)).ToListAsync();
        var topDestinations = topDestStats.Select(x => {
            var d = topDestEntities.FirstOrDefault(e => e.Id == x.EntityId);
            return new { Id = x.EntityId, TitleEn = d?.TitleEn ?? "—", TitleAr = d?.TitleAr ?? "—", MainPhoto = d?.MainPhoto, BookingsCount = x.BookingsCount };
        }).ToList();

        var heritageStats = await context.BookingDetails.AsNoTracking()
            .Where(bd => bd.EntityType == BookingEntityType.HeritageStay)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new { EntityId = g.Key, Count = g.Count() })
            .OrderByDescending(x => x.Count).Take(5).ToListAsync();

        var topHeritageList = new List<TopBookedEntityDto>();
        foreach (var stat in heritageStats)
        {
            var stay = await context.HeritageStays.AsNoTracking().FirstOrDefaultAsync(h => h.Id == stat.EntityId);
            if (stay != null)
            {
                topHeritageList.Add(new TopBookedEntityDto { Id = stay.Id, TitleEn = stay.TitleEn, TitleAr = stay.TitleAr, BookingsCount = stat.Count });
            }
        }

        var allGuides = await context.Guides.AsNoTracking().Where(g => !g.IsDeleted).ToListAsync();
        var guideIds = allGuides.Select(g => g.GuideId).ToList();
        var guideTripsCount = await context.BookingDetails.AsNoTracking().Where(bd => bd.GuideId.HasValue && guideIds.Contains(bd.GuideId.Value)).GroupBy(bd => bd.GuideId!.Value).Select(g => new { GuideId = g.Key, Count = g.Select(bd => bd.BookingNumber).Distinct().Count() }).ToListAsync();
        var guideReviews = await context.Reviews.AsNoTracking().Where(r => r.GuideRate.HasValue).Include(r => r.BookingNumberNavigation).ThenInclude(b => b.BookingDetails).ToListAsync();

        var topGuides = allGuides.Select(g => {
            var trips = guideTripsCount.FirstOrDefault(x => x.GuideId == g.GuideId);
            var reviews = guideReviews.Where(r => r.BookingNumberNavigation.BookingDetails.Any(bd => bd.GuideId == g.GuideId)).ToList();
            return new { Id = g.GuideId, NameEn = g.NameEn ?? "—", NameAr = g.NameAr ?? "—", ProfilePhoto = g.ProfilePhoto, AverageRate = reviews.Any() ? Math.Round((double)reviews.Average(r => r.GuideRate!.Value), 1) : 0, TotalReviews = reviews.Count, TotalTrips = trips?.Count ?? 0 };
        }).OrderByDescending(g => g.AverageRate).Take(5).ToList();

        return new
        {
            TopDestinations = topDestinations,
            TopHeritageStays = topHeritageList,
            TopTourGuides = topGuides
        };
    }

    // ================================================================
    // 🗺️ TOURGUIDE - 1️⃣ STATS: الـ 3 كاردات العلوية لمرشد محدد
    // ================================================================
    public async Task<object> GetTourGuideStatsAsync(int userId)
    {
        var guide = await context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId && !g.IsDeleted);
        if (guide is null) return new { };
>>>>>>> Stashed changes

        var now = DateTime.UtcNow;
        var todayOnly = DateOnly.FromDateTime(now);
        var startOfMonth = new DateTime(now.Year, now.Month, 1);

<<<<<<< Updated upstream
        var missingFields = new List<string>();
        var completedFields = 9 - missingFields.Count;
        var profilePercent = (int)Math.Round((double)completedFields / 9 * 100);

        var guideBookingDetails = await context.BookingDetails.Include(bd => bd.BookingNumberNavigation).ThenInclude(b => b.User).Where(bd => bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled && bd.GuideId == guide.GuideId).ToListAsync();
        var guideBookings = guideBookingDetails.Select(bd => bd.BookingNumberNavigation).DistinctBy(b => b.BookingNumber).ToList();
        var guideDestinationIds = await context.Destinations.Where(d => d.GuideId == guide.GuideId && !d.IsDeleted).Select(d => d.Id).ToListAsync();
        var destinationEntities = await context.Destinations.Where(d => guideDestinationIds.Contains(d.Id)).ToDictionaryAsync(d => d.Id);
=======
        var guideBookingDetailsQuery = context.BookingDetails.AsNoTracking()
            .Where(bd => bd.GuideId == guide.GuideId && bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled);

        var totalTrips = await guideBookingDetailsQuery
            .Select(bd => bd.BookingNumber)
            .Distinct()
            .CountAsync();
>>>>>>> Stashed changes

        var upcomingTrips = guideBookingDetails.Where(bd => bd.BookingNumberNavigation.StartDate > todayOnly).OrderBy(bd => bd.BookingNumberNavigation.StartDate).Take(5)
            .Select(bd => {
                var b = bd.BookingNumberNavigation; destinationEntities.TryGetValue(bd.EntityId, out var dest);
                return new UpcomingTripDto { EntityId = bd.EntityId, EntityType = bd.EntityType.ToString(), TitleEn = dest?.TitleEn ?? "—", TitleAr = dest?.TitleAr ?? "—", MainPhoto = dest?.MainPhoto, StartDate = b.StartDate, EndDate = b.EndDate, TouristName = b.User.FullName, Status = b.Status };
            }).ToList();

        var reviews = await context.Reviews.Include(r => r.User).Where(r => r.GuideRate.HasValue && r.BookingNumberNavigation.BookingDetails.Any(bd => bd.GuideId == guide.GuideId)).OrderByDescending(r => r.CreatedAt).ToListAsync();
        var activeChatRooms = await context.ChatRooms.CountAsync(cr => cr.GuideId == userId);
        var wallet = await context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == userId);

        return new TourGuideDashboardDto
        {
<<<<<<< Updated upstream
            NameEn = guide.NameEn ?? "—",
            NameAr = guide.NameAr ?? "—",
            ProfilePhoto = guide.ProfilePhoto,
            ProfileCompletionPercentage = profilePercent,
            MissingProfileFields = missingFields,
            TotalTrips = guideBookings.Count,
            UpcomingTrips = guideBookings.Count(b => b.StartDate > todayOnly),
            CompletedTrips = guideBookings.Count(b => b.Status == BookingStatuses.Completed),
            ActiveTrips = guideBookings.Count(b => b.Status == BookingStatuses.Confirmed),
            TripsNeedingConfirmation = guideBookings.Count(b => b.Status == BookingStatuses.Pending),
            TotalEarnings = guideBookings.Where(b => b.Status == BookingStatuses.Completed).Sum(b => b.TotalAmount),
            EarningsThisMonth = guideBookings.Where(b => b.Status == BookingStatuses.Completed && b.BookingDate >= DateOnly.FromDateTime(startOfMonth)).Sum(b => b.TotalAmount),
            WalletBalance = wallet?.Balance ?? 0,
            PendingBalance = wallet?.PendingBalance ?? 0,
            SubscriptionExpiry = guide.SubscriptionExpiry,
            IsSubscriptionActive = guide.SubscriptionExpiry.HasValue && guide.SubscriptionExpiry >= todayOnly,
            AverageGuideRate = reviews.Any() ? Math.Round((double)reviews.Average(r => r.GuideRate!.Value), 1) : 0,
            TotalReviews = reviews.Count,
            TotalDestinations = guideDestinationIds.Count,
            TotalTourPhotos = guide.TourPhotos.Count,
            ActiveChatRooms = activeChatRooms,
            UpcomingTripsList = upcomingTrips,
            RecentReviews = reviews.Take(5).Select(r => new RecentReviewDto { TouristName = r.User.FullName, Rate = (double)r.GuideRate!.Value, ReviewText = r.ReviewText, CreatedAt = r.CreatedAt }).ToList()
        };
    }
=======
            TotalTrips = totalTrips,
            UpcomingTrips = upcomingTrips,
            TripsNeedingConfirmation = pendingConfirmation
        };
    }

    // ================================================================
    // 🗺️ TOURGUIDE - 2️⃣ LISTINGS: حساب دقيق للمنتهية + أعلى 3 وجهات
    // ================================================================
    public async Task<object> GetTourGuideListingsAsync(int userId)
    {
        var guide = await context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId && !g.IsDeleted);
        if (guide is null) return new { };

        var totalOffersCount = await context.Destinations.AsNoTracking()
            .CountAsync(d => d.GuideId == guide.GuideId && !d.IsDeleted);

        var guideBookingDetails = await context.BookingDetails.AsNoTracking()
            .Include(bd => bd.BookingNumberNavigation)
            .Where(bd => bd.GuideId == guide.GuideId && bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled)
            .ToListAsync();

        var totalBookingsCount = guideBookingDetails.Select(bd => bd.BookingNumber).Distinct().Count();

        var endedTripsCount = guideBookingDetails
            .Where(bd => bd.BookingNumberNavigation.Status == BookingStatuses.Completed)
            .Select(bd => bd.BookingNumber)
            .Distinct()
            .Count();

        var topDestStats = guideBookingDetails
            .Where(bd => bd.EntityType == BookingEntityType.Destination)
            .GroupBy(bd => bd.EntityId)
            .Select(g => new { EntityId = g.Key, Count = g.Count() })
            .OrderByDescending(x => x.Count)
            .Take(3)
            .ToList();

        var topDestIds = topDestStats.Select(x => x.EntityId).ToList();
        var destinationEntities = await context.Destinations.AsNoTracking()
            .Where(d => topDestIds.Contains(d.Id))
            .ToDictionaryAsync(d => d.Id);

        var popularDestinations = topDestStats.Select(x => {
            destinationEntities.TryGetValue(x.EntityId, out var dest);
            return new
            {
                Id = x.EntityId,
                TitleAr = dest?.TitleAr ?? "—",
                TitleEn = dest?.TitleEn ?? "—",
                MainPhoto = dest?.MainPhoto,
                BookingsCount = x.Count
            };
        }).ToList();

        return new
        {
            TotalOffers = totalOffersCount,
            TotalBookings = totalBookingsCount,
            CompletedTrips = endedTripsCount,
            FamousDestinations = popularDestinations
        };
    }
>>>>>>> Stashed changes
}