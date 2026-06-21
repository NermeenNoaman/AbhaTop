using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.Bookings;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BookingsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IBookingRepository _bookingRepo;

        public BookingsController(ApplicationDbContext context, IBookingRepository bookingRepo)
        {
            _context = context;
            _bookingRepo = bookingRepo;
        }

        // ─── 1️⃣ الفحص القبلي للنُزل الريفية (منع التداخل فوراً قبل الذهاب للدفع) ───
        [HttpPost("heritagestay")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> BookHeritageStay([FromBody] HeritageStayBookingCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var heritageStay = await _context.HeritageStays.FindAsync(dto.HeritageStayId);
            if (heritageStay == null || heritageStay.IsDeleted)
                return NotFound("Heritage Stay not found.");

            // 🔒 فحص فوري لمنع تداخل التواريخ مع أي حجز مؤكد ومسدد فعلياً (Confirmed)
            var hasOverlap = await _context.Bookings
                .AsNoTracking()
                .Where(b => b.Status == "Confirmed" &&
                            b.BookingDetails.Any(d => d.EntityType == BookingEntityType.HeritageStay && d.EntityId == dto.HeritageStayId))
                .AnyAsync(b => dto.StartDate <= b.EndDate && dto.EndDate >= b.StartDate);

            if (hasOverlap)
                return Conflict("عذراً، هذا النُزل الريفي محجوز بالفعل خلال الفترات المختارة، يرجى اختيار تواريخ أخرى!");

            int nights = dto.EndDate.DayNumber - dto.StartDate.DayNumber;
            if (nights <= 0)
                return BadRequest("EndDate must be at least one day after StartDate.");

            decimal total = heritageStay.PricePerNight * nights;

            return Ok(new
            {
                Message = "التواريخ متاحة بنجاح! جاري تحويلك لبوابة السداد أونلاين...",
                TotalAmount = total
            });
        }

        // ─── 2️⃣ جلب وعرض الحجوزات (مع الفلاتر والتبويبات والأتمتة لايف) ───
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetBookings(
            [FromQuery] BaseQueryParameters parameters,
            [FromQuery] string? status = null)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var today = DateOnly.FromDateTime(DateTime.Today);

            // ⚡ أوتوميشن الحجوزات المنتهية تلقائياً (حصرياً للنُزل الريفية HeritageStay والرحلات الخارجية AbroadDestination فقط 🔒)
            var expiredStays = await _context.Bookings
                .Where(b => b.Status == "Confirmed" && b.EndDate <= today &&
                            b.BookingDetails.Any(d => d.EntityType == BookingEntityType.HeritageStay ||
                                                      d.EntityType == BookingEntityType.AbroadDestination)) // 🎯 الفلتر السحري الشامل للحالتين ومنع الـ Local Destination
                .ToListAsync();

            if (expiredStays.Any())
            {
                foreach (var expiredBooking in expiredStays)
                {
                    expiredBooking.Status = "Completed";
                    _context.BookingStatuses.Add(new BookingStatus
                    {
                        UserId = userId,
                        BookingId = expiredBooking.BookingNumber,
                        OldStatus = "Confirmed",
                        NewStatus = "Completed",
                        DateChange = today
                    });
                }
                await _context.SaveChangesAsync();
            }

            var query = _context.Bookings.AsNoTracking().Where(b => b.Status != "Pending");
            bool isGuide = User.IsInRole("TourGuide") || User.IsInRole("ApprovedGuide");

            if (User.IsInRole("Tourist"))
            {
                query = query.Where(b => b.UserId == userId);
            }
            else if (isGuide)
            {
                var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null) return NotFound("Guide profile not found.");

                query = query.Where(b => b.BookingDetails.Any(d => d.GuideId == guide.GuideId));
            }

            if (!string.IsNullOrEmpty(status))
            {
                if (status == "Upcoming")
                {
                    query = query.Where(b => b.Status == "Confirmed" && b.StartDate > today);
                }
                else if (status == "Current")
                {
                    query = query.Where(b => b.Status == "Confirmed" && b.StartDate <= today && b.EndDate > today);
                }
                else if (status == "Completed" || status == "Past")
                {
                    query = query.Where(b => b.Status == "Completed" || (b.Status == "Confirmed" && b.EndDate <= today));
                }
                else if (status == "Cancelled")
                {
                    query = query.Where(b => b.Status == "Cancelled");
                }
            }

            var totalCount = await query.CountAsync();

            var optimizedData = await query
                .OrderByDescending(b => b.BookingNumber)
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .Select(b => new
                {
                    BookingNumber = b.BookingNumber,
                    UserId = b.UserId,
                    UserName = b.User.FullName ?? "سائح مسجل",
                    UserPhoneNumber = b.User.PhoneNumber ?? "",
                    TotalAmount = b.TotalAmount,
                    BookingDate = b.BookingDate,
                    StartDate = b.StartDate,
                    EndDate = b.EndDate,
                    PaymentMethod = b.PaymentMethod,
                    Notes = b.Notes,
                    Status = b.Status,
                    DateCancelled = b.DateCanselled,
                    BookingDetails = b.BookingDetails.Select(d => new
                    {
                        EntityId = d.EntityId,
                        EntityType = d.EntityType.ToString(),
                        PriceAtBooking = d.PriceAtBooking,
                        NoOfAdults = d.NoOfAdults,
                        NoOfChildren = d.NoOfChildren,
                        NoOfElderly = d.NoOfElderly,
                        DestinationTitle = d.EntityType == BookingEntityType.Destination ? _context.Destinations.Where(dest => dest.Id == d.EntityId).Select(dest => dest.TitleAr).FirstOrDefault() : "",
                        AbroadDestinationTitle = d.EntityType == BookingEntityType.AbroadDestination ? _context.AbroadDestinations.Where(ad => ad.id == d.EntityId).Select(ad => ad.TitleAr).FirstOrDefault() : "",
                        PropertyName = d.EntityType == BookingEntityType.HeritageStay ? _context.HeritageStays.Where(h => h.Id == d.EntityId).Select(h => h.TitleAr).FirstOrDefault() : "",
                        PropertyLocation = d.EntityType == BookingEntityType.HeritageStay ? _context.HeritageStays.Where(h => h.Id == d.EntityId).Select(h => h.LocationAr).FirstOrDefault() : "",
                        GuideName = d.Guide != null && d.Guide.User != null ? d.Guide.User.FullName : "منصة أبهى توب الإدارية",
                    }).ToList()
                }).ToListAsync();

            var mappedList = optimizedData.Select(b => {
                var firstDetail = b.BookingDetails.FirstOrDefault();
                string displayStatus = b.Status;
                if (b.Status == "Confirmed")
                {
                    if (b.StartDate > today) displayStatus = "Confirmed";
                    else if (b.StartDate <= today && b.EndDate > today) displayStatus = "Confirmed";
                    else if (b.EndDate <= today) displayStatus = "Completed";
                }

                return new
                {
                    b.BookingNumber,
                    b.UserId,
                    b.UserName,
                    b.UserPhoneNumber,
                    GuideName = firstDetail?.GuideName ?? "منصة أبهى توب الإدارية",
                    DestinationTitle = firstDetail?.EntityType == "AbroadDestination" ? firstDetail?.AbroadDestinationTitle : (firstDetail?.DestinationTitle ?? ""),
                    PropertyName = firstDetail?.PropertyName ?? "",
                    PropertyLocation = firstDetail?.PropertyLocation ?? "",
                    b.TotalAmount,
                    b.BookingDate,
                    b.StartDate,
                    b.EndDate,
                    b.PaymentMethod,
                    b.Notes,
                    Status = displayStatus,
                    BookingType = firstDetail?.EntityType ?? "Unknown",
                    b.DateCancelled,
                    BookingDetails = b.BookingDetails.Select(d => new { d.EntityId, d.EntityType, d.PriceAtBooking, d.NoOfAdults, d.NoOfChildren, d.NoOfElderly }).ToList()
                };
            }).ToList();

            return Ok(new { data = mappedList, totalCount, parameters.PageNumber, parameters.PageSize });
        }

        // ─── 3️⃣ فحص إتاحة التواريخ للواجهات والنُزل (الميثودات الفرعية للفرونت إند) ───
        [HttpGet("availability/destination/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetDestinationAvailability(int id)
        {
            var destination = await _context.Destinations.FindAsync(id);
            if (destination == null || destination.IsDeleted)
                return NotFound("Destination not found.");

            var bookedDates = await _context.Bookings
                .AsNoTracking()
                .Where(b => b.Status == "Confirmed" && b.BookingDetails.Any(d => d.EntityType == BookingEntityType.Destination && d.EntityId == id))
                .Select(b => new BookedPeriod { StartDate = b.StartDate, EndDate = b.EndDate })
                .ToListAsync();

            return Ok(new BookedDatesDTO { EntityId = id, EntityType = "Destination", BookedPeriods = bookedDates });
        }

        [HttpGet("availability/heritagestay/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetHeritageStayAvailability(int id)
        {
            var heritageStay = await _context.HeritageStays.FindAsync(id);
            if (heritageStay == null || heritageStay.IsDeleted)
                return NotFound("Heritage Stay not found.");

            var bookedDates = await _context.Bookings
                .AsNoTracking()
                .Where(b => b.Status == "Confirmed" && b.BookingDetails.Any(d => d.EntityType == BookingEntityType.HeritageStay && d.EntityId == id))
                .Select(b => new BookedPeriod { StartDate = b.StartDate, EndDate = b.EndDate })
                .ToListAsync();

            return Ok(new BookedDatesDTO { EntityId = id, EntityType = "HeritageStay", BookedPeriods = bookedDates });
        }

        [HttpGet("availability/abroaddestination/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAbroadDestinationAvailability(int id)
        {
            var destination = await _context.AbroadDestinations.FindAsync(id);
            if (destination == null || destination.isDeleted)
                return NotFound("AbroadDestination not found.");

            var bookedDates = await _context.Bookings
                .AsNoTracking()
                .Where(b => b.Status == "Confirmed" && b.BookingDetails.Any(d => d.EntityType == BookingEntityType.AbroadDestination && d.EntityId == id))
                .Select(b => new BookedPeriod { StartDate = b.StartDate, EndDate = b.EndDate })
                .ToListAsync();

            return Ok(new BookedDatesDTO { EntityId = id, EntityType = "AbroadDestination", BookedPeriods = bookedDates });
        }

        // ─── 4️⃣ غرف المحادثات وتعديل التواريخ بواسطة المرشدين والأدمن ───
        [HttpGet("find-room-id")]
        [Authorize]
        public async Task<IActionResult> FindChatRoomId([FromQuery] int touristId, [FromQuery] int guideUserId)
        {
            int actualGuideUserId = 0;

            // 🎯 1. فحص ذكي: هل المعرف المرسل هو في الحقيقة رقم الحجز (BookingNumber)؟
            var booking = await _context.Bookings
                .Include(b => b.BookingDetails)
                .FirstOrDefaultAsync(b => b.BookingNumber == guideUserId);

            if (booking != null)
            {
                // إذا وجدنا حجز بهذا الرقم، نسحب المرشد المرتبط به فوراً من التفاصيل
                var firstDetail = booking.BookingDetails.FirstOrDefault();
                if (firstDetail != null && firstDetail.GuideId.HasValue)
                {
                    var guideRel = await _context.Guides.AsNoTracking()
                        .FirstOrDefaultAsync(g => g.GuideId == firstDetail.GuideId.Value);
                    if (guideRel != null) actualGuideUserId = guideRel.UserId;
                }
            }

            // 🎯 2. لو مش رقم حجز، نتعامل معاه كـ GuideId أو UserId طبيعي كالفلو القديم
            if (actualGuideUserId == 0)
            {
                var guide = await _context.Guides.AsNoTracking()
                    .FirstOrDefaultAsync(g => g.GuideId == guideUserId || g.UserId == guideUserId);

                if (guide != null)
                {
                    actualGuideUserId = guide.UserId;
                }
            }

            // 🚨 حماية نهائية: لو لم نصل لمعرف المرشد بأي طريقة
            if (actualGuideUserId == 0)
            {
                return NotFound("عذراً، لم يتم العثور على هوية المرشد المرتبط بهذا الحجز في السيستم.");
            }

            // 🔒 منع فتح غرفة مستخدم مع نفسه
            if (touristId == actualGuideUserId)
            {
                return BadRequest("لا يمكن فتح محادثة مستخدم مع نفسه.");
            }

            // 🏢 3. البحث عن الغرفة الصحيحة بين السائح الفعلي والمرشد الفعلي
            var room = await _context.ChatRooms.AsNoTracking()
                .FirstOrDefaultAsync(r => r.TouristId == touristId && r.GuideId == actualGuideUserId);

            // 🚀 4. لو الغرفة مش موجودة (أول مرة يتكلموا)، ننشئها فوراً لايف
            if (room == null)
            {
                var newRoom = new ChatRoom
                {
                    TouristId = touristId,
                    GuideId = actualGuideUserId,
                    CreatedAt = DateTime.UtcNow
                };
                await _context.ChatRooms.AddAsync(newRoom);
                await _context.SaveChangesAsync();

                return Ok(new { roomId = newRoom.Id, message = "تم إنشاء غرفة محادثة رسمية جديدة بين السائح والمرشد." });
            }

            return Ok(new { roomId = room.Id });
        }

        [HttpPut("{id}/update-dates")]
        [Authorize(Roles = "TourGuide,ApprovedGuide")]
        public async Task<IActionResult> UpdateBookingDates(int id, [FromBody] UpdateBookingDatesDTO dto)
        {
            var booking = await _context.Bookings.Include(b => b.BookingDetails).FirstOrDefaultAsync(b => b.BookingNumber == id);
            if (booking == null) return NotFound("Booking record not found.");

            var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == guideUserId);
            if (guide == null || !booking.BookingDetails.Any(d => d.GuideId == guide.GuideId))
                return Forbid("You do not have permission to modify dates for this booking.");

            if (booking.Status == "Cancelled" || booking.Status == "Completed")
                return BadRequest("Cannot reschedule a cancelled or fully completed booking.");

            if (dto.StartDate >= dto.EndDate)
                return BadRequest("The Start Date must be earlier than the End Date.");

            booking.StartDate = dto.StartDate;
            booking.EndDate = dto.EndDate;

            _context.Bookings.Update(booking);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking dates rescheduled successfully by the Guide.", startDate = booking.StartDate, endDate = booking.EndDate });
        }

        // ─── 5️⃣ التحكم الإداري (تأكيد، إكمال، إلغاء الحجوزات) ───
        [HttpPatch("{id}/confirm")]
        [Authorize(Roles = "Admin,Employee,TourGuide,ApprovedGuide")]
        public async Task<IActionResult> ConfirmBooking(int id)
        {
            var booking = await _context.Bookings.Include(b => b.BookingDetails).FirstOrDefaultAsync(b => b.BookingNumber == id);
            if (booking == null) return NotFound("Booking not found.");

            if (booking.Status == "Confirmed") return BadRequest("Booking is already confirmed.");

            booking.Status = "Confirmed";
            _context.Bookings.Update(booking);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking confirmed successfully." });
        }

        [HttpPatch("{id}/complete")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> CompleteBooking(int id)
        {
            var booking = await _context.Bookings.Include(b => b.BookingDetails).FirstOrDefaultAsync(b => b.BookingNumber == id);
            if (booking == null) return NotFound("Booking not found.");

            if (booking.Status == "Completed") return BadRequest("Booking is already marked as completed.");

            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var firstDetail = booking.BookingDetails.FirstOrDefault();

            if (firstDetail != null && firstDetail.EntityType == BookingEntityType.Destination && firstDetail.GuideId.HasValue)
            {
                var guide = await _context.Guides.FindAsync(firstDetail.GuideId.Value);
                if (guide != null)
                {
                    var settings = await _context.SystemSettings.FirstOrDefaultAsync();
                    decimal commissionRate = settings != null ? settings.CommissionRate : 20.00m;
                    decimal commissionAmount = booking.TotalAmount * (commissionRate / 100m);
                    decimal guideNetShare = booking.TotalAmount - commissionAmount;

                    var guideWallet = await _context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == guide.UserId);
                    if (guideWallet != null)
                    {
                        guideWallet.Balance += guideNetShare;
                        _context.Wallets.Update(guideWallet);
                    }
                }
            }

            booking.Status = "Completed";
            _context.Bookings.Update(booking);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking completed successfully by Administration." });
        }

        [HttpPatch("{id}/cancel")]
        [Authorize]
        public async Task<IActionResult> CancelBooking(int id)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var booking = await _context.Bookings.Include(b => b.BookingDetails).FirstOrDefaultAsync(b => b.BookingNumber == id);
            if (booking == null) return NotFound("Booking not found.");

            if (User.IsInRole("Tourist") && booking.UserId != userId) return Forbid();

            if (booking.Status == "Cancelled") return BadRequest("Booking is already cancelled.");

            booking.Status = "Cancelled";
            booking.DateCanselled = DateOnly.FromDateTime(DateTime.Today);

            _context.Bookings.Update(booking);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking cancelled successfully." });
        }
    }
}