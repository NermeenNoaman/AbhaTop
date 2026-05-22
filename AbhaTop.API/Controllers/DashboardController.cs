using AbhaTop.API.DashboardService;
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
    [HttpGet("admin")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> GetAdminDashboard()
    {
        var result = await dashboardService.GetAdminDashboardAsync();
        return Ok(result);
    }

    [HttpGet("employee")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetEmployeeDashboard()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var result = await dashboardService.GetEmployeeDashboardAsync(userId);
        return Ok(result);
    }

    [HttpGet("tourguide")]
    [Authorize(Roles = "TourGuide")]
    public async Task<IActionResult> GetTourGuideDashboard()
    {
        var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        var result = await dashboardService.GetTourGuideDashboardAsync(userId);
        return Ok(result);
    }
}
