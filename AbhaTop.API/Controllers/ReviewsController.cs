using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class ReviewsController : ControllerBase
    {
        private readonly IReviewRepository _reviewRepo;
        private readonly IDestinationRepository _destinationRepository;
        private readonly ApplicationDbContext _context; // 🔥 تم إضافة الـ Context لإدارة تحديثات الحجز واللوج المالي في نفس الخطوة

        public ReviewsController(
            IReviewRepository reviewRepo,
            IDestinationRepository destinationRepository,
            ApplicationDbContext context)
        {
            _reviewRepo = reviewRepo;
            _destinationRepository = destinationRepository;
            _context = context;
        }

        // ─── GET: api/reviews/invitation/{token} ──────────────────────────────
        // (ملاحظة: يمكنكِ الإبقاء عليها للتوافق أو حذفها لاحقاً لعدم الحاجة للتوكن مع السائح الحين)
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
        // 🌟 الميثود المعدلة بالكامل: تستقبل التقييم، وتتم الحجز مالياً وعملياً فوراً بدون توكن
        [HttpPost]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> SubmitReview([FromBody] ReviewCreateDto dto)
        {
            // 1. جلب الحجز وتفاصيله باستخدام الـ BookingNumber المباشر الراجع من الفرونت إند
            var booking = await _context.Bookings
                .Include(b => b.BookingDetails)
                .FirstOrDefaultAsync(b => b.BookingNumber == dto.BookingNumber);

            if (booking == null)
                return NotFound("Booking not found.");

            if (booking.Status == "Completed")
                return BadRequest("This booking is already marked as completed and reviewed.");

            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            // التحقق من أن الحجز يخص السائح الذي يحاول التقييم الحين
            if (booking.UserId != userId)
                return Forbid("You do not have permission to submit a review for this booking.");

            // تحقق إن الحجز Destination مش HeritageStay (لأن التقييم للوجهات والمرشدين فقط)
            var detail = booking.BookingDetails
                .FirstOrDefault(d => d.EntityType == BookingEntityType.Destination);

            if (detail == null)
                return BadRequest("Reviews are only allowed for destination bookings.");

            // تحقق مفيش Review مسبق لنفس الحجز منعاً للتكرار
            var alreadyReviewed = await _reviewRepo.HasReviewForBookingAsync(booking.BookingNumber);
            if (alreadyReviewed)
                return BadRequest("You have already reviewed this booking.");

            // Validation على الـ Rating المدخل من واجهة النجوم
            if (dto.Rate < 1 || dto.Rate > 5)
                return BadRequest("Rate must be between 1 and 5.");

            if (dto.GuideRate.HasValue && (dto.GuideRate < 1 || dto.GuideRate > 5))
                return BadRequest("Guide rate must be between 1 and 5.");

            // 2. 💰 الفلو المالي التلقائي: ترحيل الأرباح المحتجزة إلى محفظة المرشد الحين فوراً
            if (detail.GuideId.HasValue)
            {
                var guide = await _context.Guides.FindAsync(detail.GuideId.Value);
                if (guide != null)
                {
                    var settings = await _context.SystemSettings.FirstOrDefaultAsync();
                    decimal commissionRate = settings != null ? settings.CommissionRate : 20.00m;

                    decimal commissionAmount = booking.TotalAmount * (commissionRate / 100m);
                    decimal guideNetShare = booking.TotalAmount - commissionAmount;

                    var guideWallet = await _context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == guide.UserId);
                    if (guideWallet != null && guideWallet.PendingBalance >= guideNetShare)
                    {
                        guideWallet.PendingBalance -= guideNetShare;
                        guideWallet.Balance += guideNetShare;
                        _context.Wallets.Update(guideWallet);
                    }
                }
            }

            // 3. تسجيل لوج الحالة الجديدة في جدول الـ BookingStatuses
            var statusLog = new BookingStatus
            {
                UserId = userId,
                BookingId = booking.BookingNumber,
                OldStatus = booking.Status,
                NewStatus = "Completed",
                DateChange = DateOnly.FromDateTime(DateTime.Today)
            };

            // 4. تحديث حالة الحجز رسمياً إلى Completed
            booking.Status = "Completed";
            _context.Bookings.Update(booking);
            await _context.BookingStatuses.AddAsync(statusLog);

            // 5. بناء ريكورد التقييم الجديد وربطه بالحساب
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

            // سيف كل التغييرات دفعة واحدة (تحديث الحجز + نقل الفلوس للمحفظة + لوج الحالة + إضافة التقييم)
            await _context.SaveChangesAsync();

            return Ok(new { message = "Review submitted successfully and booking successfully completed! 🌟💰" });
        }

        // ─── GET: api/reviews/destination/{id} ───────────────────────────────
        // جيب تقييمات وجهة معينة لعرضها في تفاصيل كارت الوجهة السياحية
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
}