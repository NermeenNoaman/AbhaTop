using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class BookingController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public BookingController(ApplicationDbContext context)
        {
            _context = context;
        }

        // POST: api/Booking/create-request
        [Authorize(Roles = "Tourist")]
        [HttpPost("create-request")]
        public async Task<IActionResult> CreateBookingRequest([FromBody] BookingCreateDTO dto)
        {
            try
            {
                var touristIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(touristIdString)) return Unauthorized();

                int touristId = int.Parse(touristIdString);

                var booking = new Booking
                {
                    UserId = touristId,
                    StartDate = DateOnly.FromDateTime(dto.StartDate),
                    BookingDate = DateOnly.FromDateTime(DateTime.Now),
                    Status = "Pending",
                    Notes = $"Activity: {dto.ActivityType} | WhatsApp: {dto.WhatsAppNumber} | {dto.Notes}",
                    TotalAmount = 0,
                    PaymentMethod = "NotDefinedYet"
                };

                _context.Bookings.Add(booking);
                await _context.SaveChangesAsync();

                var detail = new BookingDetail
                {
                    BookingNumber = booking.BookingNumber,
                    GuideId = dto.GuideId,
                    NoOfAdults = dto.NoOfAdults,
                    NoOfChildren = dto.NoOfChildren,
                    NoOfElderly = dto.NoOfElderly,
                    EntityType = "GuideService",
                    EntityId = dto.GuideId,
                    PriceAtBooking = 0
                };

                _context.BookingDetails.Add(detail);

                var status = new BookingStatus
                {
                    BookingId = booking.BookingNumber,
                    UserId = touristId,
                    OldStatus = "None",
                    NewStatus = "Pending",
                    DateChange = DateOnly.FromDateTime(DateTime.Now)
                };
                _context.BookingStatuses.Add(status);

                await _context.SaveChangesAsync();

                // Message in English for Tourist
                return Ok(new { Message = "Your booking request has been sent successfully!", BookingNumber = booking.BookingNumber });
            }
            catch (Exception ex)
            {
                // Error in English for Tourist
                return BadRequest(new { Message = "An error occurred while saving your request", Detail = ex.Message });
            }
        }

        // GET: api/Booking/requests
        [Authorize(Roles = "Admin,Employee,TourGuide,ApprovedGuide")]
        [HttpGet("requests")]
        public async Task<IActionResult> GetPendingRequests()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            var role = User.FindFirst(ClaimTypes.Role)?.Value;

            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var query = _context.Bookings
                .Include(b => b.User)
                .Include(b => b.BookingDetails)
                .Where(b => b.Status == "Pending");

            if (role == "Guide")
            {
                query = query.Where(b => b.BookingDetails.Any(d => d.GuideId == userId));
            }

            var result = await query.Select(b => new {
                b.BookingNumber,
                TouristName = b.User.FullName,
                StartDate = b.StartDate,
                CreatedAt = b.BookingDate,
                Details = b.BookingDetails.Select(d => new {
                    d.NoOfAdults,
                    d.NoOfChildren,
                    d.NoOfElderly,
                    d.GuideId
                }).FirstOrDefault()
            }).ToListAsync();

            return Ok(result);
        }

        // PUT: api/Booking/update-request/{id}
        [Authorize(Roles = "Admin,Employee")]
        [HttpPut("update-request/{id}")]
        public async Task<IActionResult> UpdateBooking(int id, [FromBody] BookingCreateDTO dto)
        {
            var booking = await _context.Bookings
                .Include(b => b.BookingDetails)
                .FirstOrDefaultAsync(b => b.BookingNumber == id);

            if (booking == null) return NotFound(new { Message = "الطلب غير موجود" });

            booking.StartDate = DateOnly.FromDateTime(dto.StartDate);
            booking.Notes = $"Modified by Admin | {dto.Notes}";

            var detail = booking.BookingDetails.FirstOrDefault();
            if (detail != null)
            {
                detail.NoOfAdults = dto.NoOfAdults;
                detail.NoOfChildren = dto.NoOfChildren;
                detail.NoOfElderly = dto.NoOfElderly;
            }

            await _context.SaveChangesAsync();
            // Message in Arabic for Admin/Employee Dashboard
            return Ok(new { Message = "تم تحديث بيانات الطلب بنجاح" });
        }

        // DELETE: api/Booking/cancel-request/{id}
        [Authorize(Roles = "Admin,Employee")]
        [HttpDelete("cancel-request/{id}")]
        public async Task<IActionResult> CancelBooking(int id)
        {
            var booking = await _context.Bookings.FindAsync(id);
            if (booking == null) return NotFound(new { Message = "الطلب غير موجود" });

            // Soft Delete logic
            booking.Status = "Cancelled";
            booking.DateCanselled = DateOnly.FromDateTime(DateTime.Now);

            var statusUpdate = new BookingStatus
            {
                BookingId = id,
                UserId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value),
                OldStatus = "Pending",
                NewStatus = "Cancelled",
                DateChange = DateOnly.FromDateTime(DateTime.Now)
            };
            _context.BookingStatuses.Add(statusUpdate);

            await _context.SaveChangesAsync();
            // Message in Arabic for Admin/Employee Dashboard
            return Ok(new { Message = "تم إلغاء الطلب بنجاح وحفظ الحالة السابقة" });
        }

        // GET: api/Booking/my-trips
        [Authorize(Roles = "Tourist")]
        [HttpGet("my-trips")]
        public async Task<IActionResult> GetMyTrips()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);

            var trips = await _context.Bookings
                .Where(b => b.UserId == userId)
                .OrderByDescending(b => b.StartDate)
                .Select(b => new {
                    b.BookingNumber,
                    b.StartDate,
                    b.Status, // Pending, Completed, Cancelled
                    b.TotalAmount,
                    // ممكن نجيب اسم المرشد من الـ Details
                    GuideName = _context.BookingDetails
                                .Where(d => d.BookingNumber == b.BookingNumber)
                                .Select(d => d.Entity.User.FullName).FirstOrDefault()
                })
                .ToListAsync();

            return Ok(trips);
        }


        // POST: api/Booking/rate-trip
        [Authorize(Roles = "Tourist")]
        [HttpPost("rate-trip")]
        public async Task<IActionResult> RateTrip([FromBody] TripReviewDTO dto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            int userId = int.Parse(userIdString);

            // 1. التأكد إن الحجز موجود ومخص السائح ده وحالته "Completed"
            var booking = await _context.Bookings
                .FirstOrDefaultAsync(b => b.BookingNumber == dto.BookingNumber && b.UserId == userId);

            if (booking == null)
                return NotFound(new { Message = "Booking record not found or unauthorized." });

            if (booking.Status != "Completed")
                return BadRequest(new { Message = "You can only rate completed trips." });

            // 2. إنشاء التقييم (Review)
            var review = new Review
            {
                BookingNumber = dto.BookingNumber,
                UserId = userId,
                EntityId = dto.GuideId, // المرشد اللي تقيم
                EntityType = "TourGuide",   // عشان نميز إنه تقييم لمرشد
                ReviewText = dto.Comment,
                Rate = (short)dto.Rating, // عدد النجوم
            };

            _context.Reviews.Add(review);

            // 3. (اختياري) ممكن نغير حالة الحجز لـ "Rated" عشان الزرار يختفي من عند السائح
            // booking.Status = "Rated"; 

            await _context.SaveChangesAsync();

            return Ok(new { Message = "Thank you! Your review has been submitted successfully." });
        }
    }
}