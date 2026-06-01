using AbhaTop.Domain.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace AbhaTop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController(IDashboardService dashboardService) : ControllerBase
{
    // ================================================================
    // 👑 ADMIN & EMPLOYEE
    // ================================================================
    [HttpGet("admin/stats")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetAdminStats()
    {
        var result = await dashboardService.GetAdminStatsAsync();
        return Ok(result);
    }

    [HttpGet("admin/charts")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetAdminCharts()
    {
        var result = await dashboardService.GetAdminChartsAsync();
        return Ok(result);
    }

    [HttpGet("admin/top-listings")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetAdminTopListings()
    {
        var result = await dashboardService.GetAdminTopListingsAsync();
        return Ok(result);
    }

    // 💼 1️⃣ عدادات الموظف التشغيلية والمستخدمين والمحتوى (سريع جداً)
    [HttpGet("employee/stats")]
    [Authorize(Roles = "Employee")]
    public async Task<IActionResult> GetEmployeeStats()
    {
        var result = await dashboardService.GetEmployeeStatsAsync();
        return Ok(result);
    }

    // 💼 2️⃣ القوائم والـ Top ريتينج للموظف (بدون مبالغ مالية)
    [HttpGet("employee/top-listings")]
    [Authorize(Roles = "Employee")]
    public async Task<IActionResult> GetEmployeeTopListings()
    {
        var result = await dashboardService.GetEmployeeTopListingsAsync();
        return Ok(result);
    }

    // ================================================================
    // 🗺️ TOUR GUIDE 
    // ================================================================
    [HttpGet("tourguide/stats")]
    [Authorize(Roles = "TourGuide,ApprovedGuide")]
    public async Task<IActionResult> GetTourGuideStats()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var result = await dashboardService.GetTourGuideStatsAsync(userId);
        return Ok(result);
    }

    [HttpGet("tourguide/listings")]
    [Authorize(Roles = "TourGuide,ApprovedGuide")]
    public async Task<IActionResult> GetTourGuideListings()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var result = await dashboardService.GetTourGuideListingsAsync(userId); // تم التطابق بالملي
        return Ok(result);
    }
}