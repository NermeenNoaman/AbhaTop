using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.Bookings;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BookingsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IBookingRepository _bookingRepo;
        private readonly IDestinationRepository _destinationRepo;
        private readonly IHeritageStayRepository _heritageStayRepo;

        public BookingsController(
            ApplicationDbContext context,
            IBookingRepository bookingRepo,
            IDestinationRepository destinationRepo,
            IHeritageStayRepository heritageStayRepo)
        {
            _context = context;
            _bookingRepo = bookingRepo;
            _destinationRepo = destinationRepo;
            _heritageStayRepo = heritageStayRepo;
        }

        // ─── Destination Booking ───────────────────────────────────────────
        [HttpPost("destination")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> BookDestination([FromBody] DestinationBookingCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var destination = await _destinationRepo.GetByIdAsync(dto.DestinationId);
            if (destination == null || destination.IsDeleted)
                return NotFound("Destination not found.");

            DateOnly endDate;
            if (destination.DurationInDays.HasValue)
            {
                endDate = dto.StartDate.AddDays(destination.DurationInDays.Value);
            }
            else
            {
                if (!dto.EndDate.HasValue)
                    return BadRequest("EndDate is required for this destination.");
                endDate = dto.EndDate.Value;
            }

            var isAvailable = await _bookingRepo.IsDestinationAvailableAsync(
                dto.DestinationId, dto.StartDate, endDate);

            if (!isAvailable)
                return Conflict("Destination is already booked for the selected dates.");

            decimal total = destination.Price;

            var booking = new Booking
            {
                UserId = userId,
                BookingDate = DateOnly.FromDateTime(DateTime.Today),
                StartDate = dto.StartDate,
                EndDate = endDate,
                TotalAmount = total,
                PaymentMethod = dto.PaymentMethod,
                Notes = dto.Notes,
                Status = "Pending"
            };

            var guide = await _context.Guides
                .FirstOrDefaultAsync(g => g.GuideId == destination.GuideId);

            var detail = new BookingDetail
            {
                EntityId = dto.DestinationId,
                EntityType = BookingEntityType.Destination,
                PriceAtBooking = destination.Price,
                NoOfAdults = dto.NoOfAdults,
                NoOfChildren = dto.NoOfChildren,
                NoOfElderly = dto.NoOfElderly,
                GuideId = guide?.GuideId,
                Guide = guide
            };

            var result = await _bookingRepo.BookDestinationAsync(booking, detail);

            return CreatedAtAction(nameof(GetBookings), new { },
                new BookingResponseDTO
                {
                    BookingNumber = result.BookingNumber,
                    EntityType = "Destination",
                    EntityId = dto.DestinationId,
                    EntityTitleAr = destination.TitleAr,
                    EntityTitleEn = destination.TitleEn,
                    StartDate = dto.StartDate,
                    EndDate = endDate,
                    TotalAmount = total,
                    Status = "Pending",
                    BookingDate = booking.BookingDate,
                    NoOfAdults = dto.NoOfAdults,
                    NoOfChildren = dto.NoOfChildren,
                    NoOfElderly = dto.NoOfElderly,
                    PaymentMethod = dto.PaymentMethod,
                    Notes = dto.Notes
                });
        }

        // ─── HeritageStay Booking ──────────────────────────────────────────
        [HttpPost("heritagestay")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> BookHeritageStay([FromBody] HeritageStayBookingCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var heritageStay = await _heritageStayRepo.GetByIdAsync(dto.HeritageStayId);
            if (heritageStay == null || heritageStay.IsDeleted)
                return NotFound("Heritage Stay not found.");

            var isAvailable = await _bookingRepo.IsHeritageStayAvailableAsync(
                dto.HeritageStayId, dto.StartDate, dto.EndDate);

            if (!isAvailable)
                return Conflict("Heritage Stay is already booked for the selected dates.");

            int nights = dto.EndDate.DayNumber - dto.StartDate.DayNumber;
            if (nights <= 0)
                return BadRequest("EndDate must be at least one day after StartDate.");

            decimal total = heritageStay.PricePerNight * nights;

            var booking = new Booking
            {
                UserId = userId,
                BookingDate = DateOnly.FromDateTime(DateTime.Today),
                StartDate = dto.StartDate,
                EndDate = dto.EndDate,
                TotalAmount = total,
                PaymentMethod = dto.PaymentMethod,
                Notes = dto.Notes,
                Status = "Pending"
            };

            var detail = new BookingDetail
            {
                EntityId = dto.HeritageStayId,
                EntityType = BookingEntityType.HeritageStay,
                PriceAtBooking = total,
                NoOfAdults = dto.NoOfAdults,
                NoOfChildren = dto.NoOfChildren,
                NoOfElderly = dto.NoOfElderly
            };

            var result = await _bookingRepo.BookHeritageStayAsync(booking, detail);

            return CreatedAtAction(nameof(GetBookings), new { },
                new BookingResponseDTO
                {
                    BookingNumber = result.BookingNumber,
                    EntityType = "HeritageStay",
                    EntityId = dto.HeritageStayId,
                    EntityTitleAr = heritageStay.TitleAr,
                    EntityTitleEn = heritageStay.TitleEn,
                    StartDate = dto.StartDate,
                    EndDate = dto.EndDate,
                    TotalAmount = total,
                    Status = "Pending",
                    BookingDate = booking.BookingDate,
                    NoOfAdults = dto.NoOfAdults,
                    NoOfChildren = dto.NoOfChildren,
                    NoOfElderly = dto.NoOfElderly,
                    PaymentMethod = dto.PaymentMethod,
                    Notes = dto.Notes
                });
        }

        // ─── Availability ──────────────────────────────────────────────────
        [HttpGet("availability/destination/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetDestinationAvailability(int id)
        {
            var destination = await _destinationRepo.GetByIdAsync(id);
            if (destination == null || destination.IsDeleted)
                return NotFound("Destination not found.");

            var bookedDates = await _bookingRepo.GetBookedDatesForDestinationAsync(id);

            return Ok(new BookedDatesDTO
            {
                EntityId = id,
                EntityType = "Destination",
                BookedPeriods = bookedDates.Select(d => new BookedPeriod
                {
                    StartDate = d.StartDate,
                    EndDate = d.EndDate
                }).ToList()
            });
        }

        [HttpGet("availability/heritagestay/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetHeritageStayAvailability(int id)
        {
            var heritageStay = await _heritageStayRepo.GetByIdAsync(id);
            if (heritageStay == null || heritageStay.IsDeleted)
                return NotFound("Heritage Stay not found.");

            var bookedDates = await _bookingRepo.GetBookedDatesForHeritageStayAsync(id);

            return Ok(new BookedDatesDTO
            {
                EntityId = id,
                EntityType = "HeritageStay",
                BookedPeriods = bookedDates.Select(d => new BookedPeriod
                {
                    StartDate = d.StartDate,
                    EndDate = d.EndDate
                }).ToList()
            });
        }

        // ─── Get Bookings ──────────────────────────────────────────────────
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetBookings(
            [FromQuery] BaseQueryParameters parameters,
            [FromQuery] string? status = null)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var query = _context.Bookings.AsQueryable();

            bool isAdminOrEmployee = User.IsInRole("Admin") || User.IsInRole("Employee");

            // 1. 🔥 تم الإصلاح التكتيكي: إضافة الرول ApprovedGuide لمنع اختفاء حجوزات المرشد المعتمد
            if (User.IsInRole("Tourist"))
            {
                query = query.Where(b => b.UserId == userId);
            }
            else if (User.IsInRole("TourGuide") || User.IsInRole("ApprovedGuide"))
            {
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null) return NotFound("Guide profile not found.");

                query = query.Where(b => b.BookingDetails.Any(d => d.GuideId == guide.GuideId));
            }

            // 2. الفلترة الذكية بناءً على التواريخ والحالات المشتركة
            var today = DateOnly.FromDateTime(DateTime.Today);

            if (!string.IsNullOrEmpty(status))
            {
                if (status == "Completed")
                {
                    query = query.Where(b => b.Status == "Completed" || (b.Status == "Confirmed" && b.EndDate < today));
                }
                else if (status == "Confirmed")
                {
                    query = query.Where(b => b.Status == "Confirmed" && b.EndDate >= today);
                }
                else
                {
                    query = query.Where(b => b.Status == status);
                }
            }

            var totalCount = await query.CountAsync();
            List<Booking> data;

            // 3. سحب الحجوزات 
            if (isAdminOrEmployee)
            {
                data = await query
                    .Include(b => b.BookingDetails)
                    .Include(b => b.User)
                    .OrderByDescending(b => b.BookingNumber)
                    .ToListAsync();
            }
            else
            {
                data = await query
                    .Include(b => b.BookingDetails)
                    .Include(b => b.User)
                    .OrderByDescending(b => b.BookingDate)
                    .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                    .Take(parameters.PageSize)
                    .ToListAsync();
            }

            var mappedList = new List<object>();

            // 4. بناء الـ Response الموحد مع إرجاع الـ BookingType صراحة للفرونت إند
            foreach (var b in data)
            {
                string resolvedGuideName = "منصة أبهى توب الإدارية";
                int resolvedGuideUserId = 0;
                string resolvedPropertyName = "";
                string resolvedPropertyLocation = "";
                string resolvedDestinationTitle = "";
                string bookingType = "Unknown"; // 👈 حقل الفرز الرئيسي للفرونت إند

                var firstDetail = b.BookingDetails.FirstOrDefault();
                if (firstDetail != null)
                {
                    bookingType = firstDetail.EntityType.ToString(); // سيعيد "Destination" أو "HeritageStay"

                    if (firstDetail.EntityType == BookingEntityType.Destination)
                    {
                        var destInfo = await _context.Destinations.FirstOrDefaultAsync(d => d.Id == firstDetail.EntityId);
                        if (destInfo != null) resolvedDestinationTitle = destInfo.TitleAr;

                        if (firstDetail.GuideId.HasValue)
                        {
                            var guideInfo = await _context.Guides
                                .Include(g => g.User)
                                .FirstOrDefaultAsync(g => g.GuideId == firstDetail.GuideId.Value);

                            if (guideInfo != null && guideInfo.User != null)
                            {
                                resolvedGuideName = guideInfo.User.FullName;
                                resolvedGuideUserId = guideInfo.UserId;
                            }
                        }
                    }
                    else if (firstDetail.EntityType == BookingEntityType.HeritageStay)
                    {
                        var heritageStayInfo = await _context.HeritageStays.FirstOrDefaultAsync(h => h.Id == firstDetail.EntityId);
                        if (heritageStayInfo != null)
                        {
                            resolvedPropertyName = heritageStayInfo.TitleAr;
                            resolvedPropertyLocation = heritageStayInfo.LocationAr;
                        }
                    }
                }

                mappedList.Add(new
                {
                    BookingNumber = b.BookingNumber,
                    UserId = b.UserId,
                    UserName = b.User?.FullName ?? "سائح مسجل",
                    UserPhoneNumber = b.User?.PhoneNumber ?? "",
                    GuideName = resolvedGuideName,
                    GuideUserId = resolvedGuideUserId,
                    DestinationTitle = resolvedDestinationTitle,
                    PropertyName = resolvedPropertyName,
                    PropertyLocation = resolvedPropertyLocation,
                    TotalAmount = b.TotalAmount,
                    BookingDate = b.BookingDate,
                    StartDate = b.StartDate,
                    EndDate = b.EndDate,
                    PaymentMethod = b.PaymentMethod,
                    Notes = b.Notes,
                    Status = b.Status,
                    BookingType = bookingType, // 👈 يسهل على الفرونت إند فلترة شاشات الدفع والنجاح فوراً
                    DateCancelled = b.DateCanselled,
                    BookingDetails = b.BookingDetails.Select(d => new
                    {
                        EntityId = d.EntityId,
                        EntityType = d.EntityType.ToString(),
                        PriceAtBooking = d.PriceAtBooking,
                        NoOfAdults = d.NoOfAdults,
                        NoOfChildren = d.NoOfChildren,
                        NoOfElderly = d.NoOfElderly
                    }).ToList()
                });
            }

            return Ok(new
            {
                data = mappedList,
                totalCount,
                parameters.PageNumber,
                parameters.PageSize
            });
        }

        [HttpGet("find-room-id")]
        [Authorize(Roles = "Admin,Employee,TourGuide,ApprovedGuide")]
        public async Task<IActionResult> FindChatRoomId([FromQuery] int touristId, [FromQuery] int guideUserId)
        {
            var room = await _context.ChatRooms
                .FirstOrDefaultAsync(r => r.TouristId == touristId && r.GuideId == guideUserId);

            if (room == null)
                return Ok(new { roomId = 0, message = "لم يتم بدء محادثة بين الطرفين بعد." });

            return Ok(new { roomId = room.Id });
        }

        [HttpPut("{id}/update-dates")]
        [Authorize(Roles = "TourGuide,ApprovedGuide")]
        public async Task<IActionResult> UpdateBookingDates(int id, [FromBody] UpdateBookingDatesDTO dto)
        {
            var booking = await _bookingRepo.GetBookingWithDetailsAsync(id);
            if (booking == null)
                return NotFound("Booking record not found.");

            var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == guideUserId);
            if (guide == null || !booking.BookingDetails.Any(d => d.GuideId == guide.GuideId))
                return Forbid("You do not have permission to modify dates for this booking.");

            if (booking.Status == BookingStatuses.Cancelled || booking.Status == BookingStatuses.Completed)
                return BadRequest("Cannot reschedule a cancelled or fully completed booking.");

            if (dto.StartDate >= dto.EndDate)
                return BadRequest("The Start Date must be earlier than the End Date.");

            booking.StartDate = dto.StartDate;
            booking.EndDate = dto.EndDate;

            _bookingRepo.Update(booking);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking dates rescheduled successfully by the Guide.", startDate = booking.StartDate, endDate = booking.EndDate });
        }

        [HttpPatch("{id}/confirm")]
        [Authorize(Roles = "Admin,Employee,TourGuide,ApprovedGuide")]
        public async Task<IActionResult> ConfirmBooking(int id)
        {
            var booking = await _bookingRepo.GetBookingWithDetailsAsync(id);
            if (booking == null)
                return NotFound("Booking not found.");

            if (User.IsInRole("TourGuide") || User.IsInRole("ApprovedGuide"))
            {
                var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == guideUserId);
                if (guide == null || !booking.BookingDetails.Any(d => d.GuideId == guide.GuideId))
                    return Forbid();
            }

            if (booking.Status == BookingStatuses.Confirmed)
                return BadRequest("Booking is already confirmed.");

            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var statusLog = new BookingStatus
            {
                UserId = userId,
                BookingId = booking.BookingNumber,
                OldStatus = booking.Status,
                NewStatus = BookingStatuses.Confirmed,
                DateChange = DateOnly.FromDateTime(DateTime.Today)
            };

            booking.Status = BookingStatuses.Confirmed;
            _bookingRepo.Update(booking);
            await _context.BookingStatuses.AddAsync(statusLog);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking confirmed successfully." });
        }

        [HttpPatch("{id}/complete")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> CompleteBooking(int id)
        {
            var booking = await _bookingRepo.GetBookingWithDetailsAsync(id);
            if (booking == null)
                return NotFound("Booking not found.");

            if (booking.Status == "Completed")
                return BadRequest("Booking is already marked as completed.");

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
                    if (guideWallet != null && guideWallet.PendingBalance >= guideNetShare)
                    {
                        guideWallet.PendingBalance -= guideNetShare;
                        guideWallet.Balance += guideNetShare;
                        _context.Wallets.Update(guideWallet);
                    }
                }
            }

            var statusLog = new BookingStatus
            {
                UserId = userId,
                BookingId = booking.BookingNumber,
                OldStatus = booking.Status,
                NewStatus = "Completed",
                DateChange = DateOnly.FromDateTime(DateTime.Today)
            };

            booking.Status = "Completed";
            _bookingRepo.Update(booking);
            await _context.BookingStatuses.AddAsync(statusLog);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking completed successfully by Administration." });
        }

        [HttpPatch("{id}/cancel")]
        [Authorize]
        public async Task<IActionResult> CancelBooking(int id)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var booking = await _context.Bookings
                .Include(b => b.BookingDetails)
                .FirstOrDefaultAsync(b => b.BookingNumber == id);

            if (booking == null)
            {
                return NotFound("Booking not found.");
            }

            if (User.IsInRole("Tourist"))
            {
                if (booking.UserId != userId) return Forbid();
            }
            else if (User.IsInRole("TourGuide") || User.IsInRole("ApprovedGuide"))
            {
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null) return NotFound("Guide profile not found.");

                var hasAccess = booking.BookingDetails.Any(d => d.GuideId == guide.GuideId);
                if (!hasAccess) return Forbid();
            }

            if (booking.Status == BookingStatuses.Cancelled)
                return BadRequest("Booking is already cancelled.");

            if (booking.Status == BookingStatuses.Completed)
                return BadRequest("Cannot cancel a completed booking.");

            var statusLog = new BookingStatus
            {
                UserId = userId,
                BookingId = booking.BookingNumber,
                OldStatus = booking.Status,
                NewStatus = BookingStatuses.Cancelled,
                DateChange = DateOnly.FromDateTime(DateTime.Today)
            };

            booking.Status = BookingStatuses.Cancelled;
            booking.DateCanselled = DateOnly.FromDateTime(DateTime.Today);

            _bookingRepo.Update(booking);
            await _context.BookingStatuses.AddAsync(statusLog);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking cancelled successfully." });
        }
    }
}