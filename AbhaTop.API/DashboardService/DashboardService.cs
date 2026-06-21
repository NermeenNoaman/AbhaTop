using AbhaTop.Application.DTOs.Dashboard;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Services;

public class DashboardService(
    ApplicationDbContext context,
    UserManager<ApplicationUser> userManager) : IDashboardService
{
    // ================================================================
    // 1️⃣ ADMIN STATS: العدادات والكاردات الفوقية الشاملة بالملي
    // ================================================================
    public async Task<object> GetAdminStatsAsync()
    {
        var bookingsQuery = context.Bookings.AsNoTracking();
        var ordersQuery = context.Orders.AsNoTracking();

        var bookingsCount = await bookingsQuery.CountAsync();
        var activeCount   = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Confirmed);
        var cancelledCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Cancelled);

        // الحجوزات المكتملة = حالتها Completed أو انتهى تاريخها (أوتوميشن التواريخ)
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var completedCount = await bookingsQuery.CountAsync(b =>
            b.Status == BookingStatuses.Completed ||
            (b.Status == BookingStatuses.Confirmed && b.EndDate <= today));

        var pendingCount = await bookingsQuery.CountAsync(b => b.Status == "Pending" || b.Status == BookingStatuses.Pending);

        var totalOrders = await ordersQuery.CountAsync();

        // الطلبات المعلقة = سُدّدت أونلاين لكن لم تُشحن / تُسلّم بعد
        var pendingOrders = await ordersQuery.CountAsync(o => o.Status == "Processing" || o.Status == "Pending");

        // الطلبات المكتملة = أكّد الأدمن التسليم
        var completedOrders = await ordersQuery.CountAsync(o => o.Status == "Completed" || o.Status == "Delivered");

        // الطلبات الملغية
        var cancelledOrders = await ordersQuery.CountAsync(o => o.Status == "Cancelled");

        var totalOrdersRevenue = await ordersQuery
            .Where(o => o.Status == "Completed" || o.Status == "Delivered")
            .SumAsync(o => (decimal?)o.GrandTotal) ?? 0.0m;

        var totalRevenue = await bookingsQuery.Where(b => b.Status == BookingStatuses.Completed).SumAsync(b => (decimal?)b.TotalAmount) ?? 0.0m;

        var totalUsers = await context.Users.AsNoTracking().CountAsync();

        var touristRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Tourist").Select(r => r.Id).FirstOrDefaultAsync();
        var touristsCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == touristRoleId);

        var guideRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "TourGuide" || r.Name == "ApprovedGuide").Select(r => r.Id).FirstOrDefaultAsync();
        var guidesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == guideRoleId);

        var employeeRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Employee").Select(r => r.Id).FirstOrDefaultAsync();
        var employeesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == employeeRoleId);

        // جلب عدادات المحتوى بما فيها المهرجانات التي تم إصلاحها 🎯
        var totalDestinations = await context.Destinations.AsNoTracking().CountAsync(d => !d.IsDeleted);
        var totalFestivals = await context.Festivals.AsNoTracking().CountAsync(f => !f.IsDeleted);
        var totalHeritageStays = await context.HeritageStays.AsNoTracking().CountAsync(h => !h.IsDeleted);
        var totalEquipments = await context.Equipments.AsNoTracking().CountAsync(e => !e.IsDeleted);
        var totalTransportations = await context.Transportations.AsNoTracking().CountAsync(t => !t.IsDeleted);
        var totalSouvenirs = await context.Souvenirs.AsNoTracking().CountAsync(s => !s.IsDeleted);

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
            PendingBookings = pendingCount,

            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            CompletedOrders = completedOrders,
            CancelledOrders = cancelledOrders,
            TotalOrdersRevenue = totalOrdersRevenue,
            TotalRevenue = totalRevenue,

            TotalDestinations = totalDestinations,
            TotalFestivals = totalFestivals,
            TotalHeritageStays = totalHeritageStays,
            TotalEquipments = totalEquipments,
            TotalTransportations = totalTransportations,
            TotalSouvenirs = totalSouvenirs
        };
    }

    // ================================================================
    // 2️⃣ ADMIN CHARTS: سحب بيانات الرسم البياني
    // ================================================================
    public async Task<object> GetAdminChartsAsync()
    {
        var now = DateTime.UtcNow;
        var startOfMonth = new DateTime(now.Year, now.Month, 1);

        var completedBookingsQuery = context.Bookings.AsNoTracking().Where(b => b.Status == BookingStatuses.Completed);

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
            return new TopTourGuideDto { Id = g.GuideId, NameEn = g.NameEn ?? "—", NameAr = g.NameAr ?? "—", ProfilePhoto = g.ProfilePhoto, AverageRate = reviews.Any() ? Math.Round((double)reviews.Average(r => r.GuideRate!.Value), 1) : 0, TotalReviews = reviews.Count, TotalTrips = trips?.Count ?? 0 };
        }).OrderByDescending(g => g.AverageRate).Take(5).ToList();

        return new
        {
            TopDestinations = topDestinations,
            TopHeritageStays = topHeritageList,
            TopTourGuides = topGuides
        };
    }

    // ================================================================
    // 💼 EMPLOYEE - 1️⃣ STATS: العدادات الفوقية والمحتوى للموظف
    // ================================================================
    public async Task<object> GetEmployeeStatsAsync()
    {
        var bookingsQuery = context.Bookings.AsNoTracking();
        var ordersQuery = context.Orders.AsNoTracking();

        var bookingsCount = await bookingsQuery.CountAsync();
        var activeCount   = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Confirmed);
        var cancelledCount = await bookingsQuery.CountAsync(b => b.Status == BookingStatuses.Cancelled);

        // الحجوزات المكتملة = حالتها Completed أو انتهى تاريخها
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var completedCount = await bookingsQuery.CountAsync(b =>
            b.Status == BookingStatuses.Completed ||
            (b.Status == BookingStatuses.Confirmed && b.EndDate <= today));

        var pendingCount = await bookingsQuery.CountAsync(b => b.Status == "Pending" || b.Status == BookingStatuses.Pending);

        var totalOrders = await ordersQuery.CountAsync();

        // الطلبات المعلقة = Processing أو Pending
        var pendingOrders = await ordersQuery.CountAsync(o => o.Status == "Processing" || o.Status == "Pending");

        // الطلبات المكتملة = Completed أو Delivered
        var completedOrders = await ordersQuery.CountAsync(o => o.Status == "Completed" || o.Status == "Delivered");

        // الطلبات الملغية
        var cancelledOrders = await ordersQuery.CountAsync(o => o.Status == "Cancelled");

        var totalUsers = await context.Users.AsNoTracking().CountAsync();

        var touristRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Tourist").Select(r => r.Id).FirstOrDefaultAsync();
        var touristsCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == touristRoleId);

        var guideRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "TourGuide" || r.Name == "ApprovedGuide").Select(r => r.Id).FirstOrDefaultAsync();
        var guidesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == guideRoleId);

        var employeeRoleId = await context.Roles.AsNoTracking().Where(r => r.Name == "Employee").Select(r => r.Id).FirstOrDefaultAsync();
        var employeesCount = await context.UserRoles.AsNoTracking().CountAsync(ur => ur.RoleId == employeeRoleId);

        var totalDestinations = await context.Destinations.AsNoTracking().CountAsync(d => !d.IsDeleted);
        var totalFestivals = await context.Festivals.AsNoTracking().CountAsync(f => !f.IsDeleted);
        var totalHeritageStays = await context.HeritageStays.AsNoTracking().CountAsync(h => !h.IsDeleted);
        var totalEquipments = await context.Equipments.AsNoTracking().CountAsync(e => !e.IsDeleted);
        var totalTransportations = await context.Transportations.AsNoTracking().CountAsync(t => !t.IsDeleted);
        var totalSouvenirs = await context.Souvenirs.AsNoTracking().CountAsync(s => !s.IsDeleted);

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
            PendingBookings = pendingCount,

            TotalOrders = totalOrders,
            PendingOrders = pendingOrders,
            CompletedOrders = completedOrders,
            CancelledOrders = cancelledOrders,

            TotalDestinations = totalDestinations,
            TotalFestivals = totalFestivals,
            TotalHeritageStays = totalHeritageStays,
            TotalEquipments = totalEquipments,
            TotalTransportations = totalTransportations,
            TotalSouvenirs = totalSouvenirs
        };
    }

    // ================================================================
    // 💼 EMPLOYEE - 2️⃣ TOP LISTINGS: القوائم والترتيب للموظف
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

        var now = DateTime.UtcNow;
        var todayOnly = DateOnly.FromDateTime(now);

        var guideBookingDetailsQuery = context.BookingDetails.AsNoTracking()
            .Where(bd => bd.GuideId == guide.GuideId && bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled);

        var totalTrips = await guideBookingDetailsQuery
            .Select(bd => bd.BookingNumber)
            .Distinct()
            .CountAsync();

        var upcomingTrips = await guideBookingDetailsQuery
            .Where(bd => bd.BookingNumberNavigation.StartDate > todayOnly && bd.BookingNumberNavigation.Status == BookingStatuses.Confirmed)
            .Select(bd => bd.BookingNumber)
            .Distinct()
            .CountAsync();

        var pendingConfirmation = await guideBookingDetailsQuery
            .Where(bd => bd.BookingNumberNavigation.Status == BookingStatuses.Pending)
            .Select(bd => bd.BookingNumber)
            .Distinct()
            .CountAsync();

        return new
        {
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
}