using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace AbhaTop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController(IDashboardService dashboardService) : ControllerBase
{
    // 1️⃣ العدادات الأساسية والكاردات الفوقية (سريعة جداً - فائقة الأداء)
    [HttpGet("admin/stats")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetAdminStats()
    {
        var result = await dashboardService.GetAdminStatsAsync();
        return Ok(result);
    }

    // 2️⃣ بيانات الرسم البياني فقط
    [HttpGet("admin/charts")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetAdminCharts()
    {
        var result = await dashboardService.GetAdminChartsAsync();
        return Ok(result);
    }

    // 3️⃣ القوائم والترتيب (أفضل الوجهات، النزل، المرشدين)
    [HttpGet("admin/top-listings")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetAdminTopListings()
    {
        var result = await dashboardService.GetAdminTopListingsAsync();
        return Ok(result);
    }

    [HttpGet("tourguide")]
    [Authorize(Roles = "TourGuide,ApprovedGuide")]
    public async Task<IActionResult> GetTourGuideDashboard()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var result = await dashboardService.GetTourGuideDashboardAsync(userId);
        return Ok(result);
    }
}