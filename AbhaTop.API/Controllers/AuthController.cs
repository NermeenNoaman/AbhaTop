using AbhaTop.Application.DTOs.Auth;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
namespace AbhaTop.API.Controllers

{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly SignInManager<ApplicationUser> _signInManager;
        private readonly TokenService _tokenService;
        private readonly ApplicationDbContext _context;
        

        public AuthController(
            UserManager<ApplicationUser> userManager,
            SignInManager<ApplicationUser> signInManager,
            TokenService tokenService,
            ApplicationDbContext context)
        {
            _userManager = userManager;
            _signInManager = signInManager;
            _tokenService = tokenService;
            _context = context;
            
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto dto)
        {
            
            if (dto.AccountType != "Tourist" && dto.AccountType != "TourGuide")
                return BadRequest("Account type must be either 'Tourist' or 'TourGuide'.");

            
            var existingUser = await _userManager.FindByNameAsync(dto.PhoneNumber);
            if (existingUser != null)
                return BadRequest("Phone number already registered.");

            var user = new ApplicationUser
            {
                FullName = dto.FullName,
                UserName = dto.PhoneNumber,
                PhoneNumber = dto.PhoneNumber,
                PhoneNumberConfirmed = true,
                Email = dto.Email,
                EmailConfirmed = true
            };

            var result = await _userManager.CreateAsync(user, dto.Password);
            if (!result.Succeeded)
                return BadRequest(result.Errors);

            if (dto.AccountType == "Tourist")
            {
                await _userManager.AddToRoleAsync(user, "Tourist");

                var roles = await _userManager.GetRolesAsync(user);
                var token = _tokenService.GenerateJwtToken(user, roles);
                var refreshToken = await _tokenService.GenerateAndSaveRefreshTokenAsync(user);

                return Ok(new AuthResponseDto
                {
                    Token = token,
                    TokenExpiry = DateTime.UtcNow.AddDays(7),
                    RefreshToken = refreshToken,
                    RefreshTokenExpiry = DateTime.UtcNow.AddDays(30),
                    FullName = user.FullName,
                    PhoneNumber = user.PhoneNumber
                });
            }
            else
            {
                // ⏳ TourGuide → ينتظر موافقة Admin
                await _userManager.AddToRoleAsync(user, "Pending");

                return Ok(new
                {
                    Message = "Your request has been sent to the admin for approval. Please wait."
                });
            }
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            var user = await _userManager.FindByNameAsync(dto.PhoneNumber);
            if (user == null)
                return Unauthorized("Invalid phone number or password.");

            // ✅ Check if still pending
            var roles = await _userManager.GetRolesAsync(user);
            if (roles.Contains("Pending"))
                return Unauthorized("Your account is still pending admin approval.");

            var result = await _signInManager.CheckPasswordSignInAsync(user, dto.Password, lockoutOnFailure: true);
            if (!result.Succeeded)
                return Unauthorized("Invalid phone number or password.");

            var token = _tokenService.GenerateJwtToken(user, roles);
            var refreshToken = await _tokenService.GenerateAndSaveRefreshTokenAsync(user);

            return Ok(new AuthResponseDto
            {
                Token = token,
                TokenExpiry = DateTime.UtcNow.AddDays(7),
                RefreshToken = refreshToken,
                RefreshTokenExpiry = DateTime.UtcNow.AddDays(30),
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber
            });
        }

        [HttpPost("refresh-token")]
        public async Task<IActionResult> RefreshToken([FromBody] string refreshToken)
        {
            // Find the refresh token in database
            var storedToken = await _context.RefreshToken
                .Include(r => r.User)
                .FirstOrDefaultAsync(r => r.Token == refreshToken);

            // Validate
            if (storedToken == null)
                return Unauthorized("Invalid refresh token.");

            if (storedToken.Revoked != null)
                return Unauthorized("Refresh token has been revoked.");

            if (storedToken.Expires < DateTime.UtcNow)
                return Unauthorized("Refresh token has expired.");

            // Revoke old refresh token
            await _tokenService.RevokeRefreshTokenAsync(refreshToken);

            // Generate new tokens
            var user = storedToken.User;
            var roles = await _userManager.GetRolesAsync(user);
            var newJwtToken = _tokenService.GenerateJwtToken(user, roles);
            var newRefreshToken = await _tokenService.GenerateAndSaveRefreshTokenAsync(user);

            return Ok(new AuthResponseDto
            {
                Token = newJwtToken,
                TokenExpiry = DateTime.UtcNow.AddDays(7),
                RefreshToken = newRefreshToken,
                RefreshTokenExpiry = DateTime.UtcNow.AddDays(30),
                FullName = user.FullName,
                PhoneNumber = user.PhoneNumber
            });
        }

        [HttpPost("logout")]
        [Authorize]
        public async Task<IActionResult> Logout([FromBody] string refreshToken)
        {
            // Find the refresh token
            var storedToken = await _context.RefreshToken
                .FirstOrDefaultAsync(r => r.Token == refreshToken);

            if (storedToken == null)
                return BadRequest("Invalid refresh token.");

            if (storedToken.Revoked != null)
                return BadRequest("Token already revoked.");

            // Revoke it
            await _tokenService.RevokeRefreshTokenAsync(refreshToken);

            return Ok(new { Message = "Logged out successfully." });
        }

        [HttpPost("change-password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword(ChangePasswordDto dto)
        {
            // Get current user ID from JWT claims
            var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userId == null)
                return Unauthorized();

            var user = await _userManager.FindByIdAsync(userId);
            if (user == null)
                return NotFound("User not found.");

            // Change password
            var result = await _userManager.ChangePasswordAsync(
                user,
                dto.CurrentPassword,
                dto.NewPassword
            );

            if (!result.Succeeded)
                return BadRequest(result.Errors);

            // Revoke all refresh tokens for security
            var userTokens = _context.RefreshToken
                .Where(r => r.UserId == user.Id && r.Revoked == null);

            foreach (var token in userTokens)
                token.Revoked = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok(new { Message = "Password changed successfully. Please login again." });
        }

    }
}
