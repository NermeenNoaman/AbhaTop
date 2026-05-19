using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReviewsController : ControllerBase
{
    private readonly IReviewRepository _reviewRepo;
    private readonly IDestinationRepository _destinationRepository;

    public ReviewsController(
        IReviewRepository reviewRepo,
        IDestinationRepository destinationRepository)
    {
        _reviewRepo = reviewRepo;
        
        _destinationRepository = destinationRepository;
    }

    // ─── GET: api/reviews/invitation/{token} ──────────────────────────────
    // السايح بيفتح اللينك → بيجيب بيانات الحجز عشان يعرض صفحة التقييم

    [HttpGet("invitation/{token}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetInvitation(string token)
    {
        var reviewToken = await _reviewRepo.GetTokenAsync(token);

        if (reviewToken == null)
            return NotFound("Invalid review link.");

        if (reviewToken.IsUsed)
            return BadRequest("This review link has already been used.");

        if (reviewToken.ExpiresAt < DateTime.UtcNow)
            return BadRequest("This review link has expired.");

        var booking = reviewToken.BookingNumberNavigation;

        // جيب الـ Destination name
        var detail = booking.BookingDetails
            .FirstOrDefault(d => d.EntityType == BookingEntityType.Destination);

        if (detail == null)
            return BadRequest("No destination found for this booking.");

        var destination = await _destinationRepository.GetByIdAsync(detail.EntityId);

        var hasGuide = detail.GuideId.HasValue;
        var guideName = hasGuide && detail.Guide != null
            ? detail.Guide.NameAr
            : null;

        return Ok(new ReviewInvitationDto
        {
            BookingNumber = booking.BookingNumber,
            DestinationName = destination?.TitleAr ?? "",
            HasGuide = hasGuide,
            IsExpired = false,
            IsUsed = false
        });
    }

    // ─── POST: api/reviews ────────────────────────────────────────────────
    // السايح يبعت التقييم

    [HttpPost]
    [Authorize(Roles = "Tourist")] 
    public async Task<IActionResult> SubmitReview([FromBody] ReviewCreateDto dto)
    {
        // تحقق من الـ Token
        var reviewToken = await _reviewRepo.GetTokenAsync(dto.Token);

        if (reviewToken == null)
            return NotFound("Invalid review link.");

        if (reviewToken.IsUsed)
            return BadRequest("This review link has already been used.");

        if (reviewToken.ExpiresAt < DateTime.UtcNow)
            return BadRequest("This review link has expired.");

        var booking = reviewToken.BookingNumberNavigation;

        // تحقق إن الحجز Destination مش HeritageStay
        var detail = booking.BookingDetails
            .FirstOrDefault(d => d.EntityType == BookingEntityType.Destination);

        if (detail == null)
            return BadRequest("Reviews are only allowed for destination bookings.");

        // تحقق مفيش Review قبل كده لنفس الحجز
        var alreadyReviewed = await _reviewRepo.HasReviewForBookingAsync(booking.BookingNumber);
        if (alreadyReviewed)
            return BadRequest("You have already reviewed this booking.");

        // Validation على الـ Rating
        if (dto.Rate < 1 || dto.Rate > 5)
            return BadRequest("Rate must be between 1 and 5.");

        if (dto.GuideRate.HasValue && (dto.GuideRate < 1 || dto.GuideRate > 5))
            return BadRequest("Guide rate must be between 1 and 5.");

        // لو مفيش مرشد في الحجز ومبعتوش GuideRate — تمام
        // لو فيه مرشد ومبعتوش GuideRate — نحذره بس مش إجباري
        var review = new Review
        {
            UserId = booking.UserId,
            BookingNumber = booking.BookingNumber,
            Rate = dto.Rate,
            GuideRate = detail.GuideId.HasValue ? dto.GuideRate : null,
            ReviewText = dto.ReviewText,
            CreatedAt = DateOnly.FromDateTime(DateTime.UtcNow)
        };

        await _reviewRepo.AddReviewAsync(review);

        // Mark Token as Used
        reviewToken.IsUsed = true;
        await _reviewRepo.SaveChangesAsync();

        return Ok(new { message = "Review submitted successfully. Thank you! 🌟" });
    }

    // ─── GET: api/reviews/destination/{id} ───────────────────────────────
    // جيب تقييمات وجهة معينة

    [HttpGet("destination/{id}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetDestinationReviews(int id)
    {
        var reviews = await _reviewRepo.GetDestinationReviewsAsync(id);

        var dtos = reviews.Select(r => new ReviewResponseDto
        {
            Id = r.Id,
            Rate = r.Rate,
            GuideRate = r.GuideRate,
            ReviewText = r.ReviewText,
            CreatedAt = r.CreatedAt
        }).ToList();

        var avgRate = dtos.Any() ? dtos.Average(r => (double)r.Rate) : 0;

        return Ok(new
        {
            averageRate = Math.Round(avgRate, 1),
            totalReviews = dtos.Count,
            data = dtos
        });
    
}
}
