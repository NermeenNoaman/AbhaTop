using AbhaTop.Application.DTOs.Auth;
using AbhaTop.Domain.Models;
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")]  
public class AdminController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly TokenService _tokenService;

    public AdminController(
        UserManager<ApplicationUser> userManager,
        TokenService tokenService)
    {
        _userManager = userManager;
        _tokenService = tokenService;
    }

    // ── Get all pending requests ────────────────────────
    [HttpGet("pending")]
    [Authorize(Roles = "Admin,Employee")]
    public async Task<IActionResult> GetPendingUsers()
    {
        var pendingUsers = await _userManager.GetUsersInRoleAsync("Pending");

        var result = pendingUsers.Select(u => new
        {
            u.Id,
            u.FullName,
            u.PhoneNumber
        });

        return Ok(result);
    }

    // ── Approve TourGuide ───────────────────────────────
    [HttpPost("approve/{userId}")]
    [Authorize(Roles = "Admin,Employee")]

    public async Task<IActionResult> ApproveTourGuide(int userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
            return NotFound("User not found.");

        var isPending = await _userManager.IsInRoleAsync(user, "Pending");
        if (!isPending)
            return BadRequest("User is not in pending state.");

        await _userManager.RemoveFromRoleAsync(user, "Pending");
        await _userManager.AddToRoleAsync(user, "TourGuide");

        return Ok(new { Message = $"{user.FullName} has been approved as a TourGuide." });
    }

    // ── Reject TourGuide ────────────────────────────────
    [HttpPost("reject/{userId}")]
    [Authorize(Roles = "Admin,Employee")]

    public async Task<IActionResult> RejectUser(int userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
            return NotFound("User not found.");

        var isPending = await _userManager.IsInRoleAsync(user, "Pending");
        if (!isPending)
            return BadRequest("User is not in pending state.");

        var result = await _userManager.DeleteAsync(user);
        if (!result.Succeeded)
            return BadRequest(result.Errors);

        return Ok(new { Message = $"{user.FullName} has been rejected and removed." });
    }

    // ── Create Employee ─────────────────────────────────
    [HttpPost("create-employee")]
    [Authorize(Roles = "Admin")]

    public async Task<IActionResult> CreateEmployee(CreateEmployeeDto dto)
    {
        var existingUser = await _userManager.FindByNameAsync(dto.PhoneNumber);
        if (existingUser != null)
            return BadRequest("Phone number already registered.");

        var user = new ApplicationUser
        {
            FullName = dto.FullName,
            UserName = dto.PhoneNumber,
            PhoneNumber = dto.PhoneNumber,
            PhoneNumberConfirmed = true
        };

        var result = await _userManager.CreateAsync(user, dto.Password);
        if (!result.Succeeded)
            return BadRequest(result.Errors);

        await _userManager.AddToRoleAsync(user, "Employee");

        return Ok(new { Message = $"Employee {user.FullName} created successfully." });
    }
}