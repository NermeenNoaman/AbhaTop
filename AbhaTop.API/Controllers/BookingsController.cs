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
        private readonly IAbroadDestinationRepository _abroadDestinationRepo;

        public BookingsController(
            ApplicationDbContext context,
            IBookingRepository bookingRepo,
            IDestinationRepository destinationRepo,
            IHeritageStayRepository heritageStayRepo,
            IAbroadDestinationRepository abroadDestinationRepo)
        {
            _context = context;
            _bookingRepo = bookingRepo;
            _destinationRepo = destinationRepo;
            _heritageStayRepo = heritageStayRepo;
            _abroadDestinationRepo = abroadDestinationRepo;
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

        // BOOK ABROAD DESTINATION
        [HttpPost("abroadDestination")]
        [Authorize]
        public async Task<IActionResult> BookAbroadDestination([FromBody] AbroadDestinationBookingCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            // 1. جيبي الـ AbroadDestination
            var destination = await _context.AbroadDestinations
                .FirstOrDefaultAsync(d => d.id == dto.AbroadDestinationId && !d.isDeleted);

            if (destination is null)
                return NotFound("AbroadDestination not found.");

            // 2. حسبي الـ EndDate
            DateOnly endDate;
            if (destination.DurationInDays.HasValue)
                endDate = dto.StartDate.AddDays(destination.DurationInDays.Value);
            else if (dto.EndDate.HasValue)
                endDate = dto.EndDate.Value;
            else
                return BadRequest("EndDate is required when destination has no fixed duration.");

            // 3. تحققي من التوفر
            var isAvailable = await _bookingRepo.IsAbroadDestinationAvailableAsync(
                dto.AbroadDestinationId, dto.StartDate, endDate);

            if (!isAvailable)
                return Conflict("This destination is not available for the selected dates.");

            // 4. احسبي السعر
            var totalAmount = destination.price;

            // 5. عملي الـ Booking
            var booking = new Booking
            {
                UserId = userId,
                TotalAmount = totalAmount,
                BookingDate = DateOnly.FromDateTime(DateTime.Now),
                StartDate = dto.StartDate,
                EndDate = endDate,
                PaymentMethod = dto.PaymentMethod,
                Notes = dto.Notes,
                Status = "Pending"
            };

            // 6. عملي الـ BookingDetail
            var detail = new BookingDetail
            {
                EntityId = dto.AbroadDestinationId,
                EntityType = BookingEntityType.AbroadDestination,
                PriceAtBooking = destination.price,
                NoOfAdults = dto.NoOfAdults,
                NoOfChildren = dto.NoOfChildren,
                NoOfElderly = dto.NoOfElderly,
                GuideId = null  // مفيش Guide في AbroadDestination
            };

            // 7. احفظي في الـ DB
            await _bookingRepo.BookAbroadDestinationAsync(booking, detail);

            return Ok(new
            {
                booking.BookingNumber,
                booking.TotalAmount,
                booking.StartDate,
                booking.EndDate,
                booking.Status,
                booking.PaymentMethod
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

        [HttpGet("availability/abroaddestination/{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetAbroadDestinationAvailability(int id)
        {
            var destination = await _abroadDestinationRepo.GetByIdAsync(id);
            if (destination is null)
                return NotFound("AbroadDestination not found.");

            var bookedDates = await _bookingRepo.GetBookedDatesForAbroadDestinationAsync(id);

            return Ok(new BookedDatesDTO
            {
                EntityId = id,
                EntityType = "AbroadDestination",
                BookedPeriods = bookedDates.Select(d => new BookedPeriod
                {
                    StartDate = d.StartDate,
                    EndDate = d.EndDate
                }).ToList()
            });
        }

        // ─── Get Bookings (تعديل فلترة المرشد للوجهات فقط بناءً على طلبك) ────────────────
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetBookings(
            [FromQuery] BaseQueryParameters parameters,
            [FromQuery] string? status = null)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var query = _context.Bookings.AsNoTracking();

            bool isAdminOrEmployee = User.IsInRole("Admin") || User.IsInRole("Employee");
            bool isGuide = User.IsInRole("TourGuide") || User.IsInRole("ApprovedGuide");

            if (User.IsInRole("Tourist"))
            {
                query = query.Where(b => b.UserId == userId);
            }
            else if (isGuide)
            {
                var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null) return NotFound("Guide profile not found.");

                // 🎯 الحل المطلوب: لو الحجز نوعه وجهة (Destination) والمرشد ده مربوط بالوجهة دي، يظهر عنده علطول
                query = query.Where(b => b.BookingDetails.Any(d =>
                    d.GuideId == guide.GuideId ||
                    (d.EntityType == BookingEntityType.Destination &&
                     _context.Destinations.Any(dest => dest.Id == d.EntityId && dest.GuideId == guide.GuideId))
                ));
            }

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

            var optimizedData = await query
                .OrderByDescending(b => b.BookingNumber)
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .Select(b => new
                {
                    BookingNumber = b.BookingNumber,
                    UserId = b.UserId,
                    UserName = b.User.FullName ?? "سائح مسجل",
                    UserPhoneNumber = isGuide ? "" : (b.User.PhoneNumber ?? ""), // حجب رقم الهاتف للمرشد حماية للخصوصية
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

                        DestinationTitle = d.EntityType == BookingEntityType.Destination
                            ? _context.Destinations.Where(dest => dest.Id == d.EntityId).Select(dest => dest.TitleAr).FirstOrDefault()
                            : "",
                        AbroadDestinationTitle = d.EntityType == BookingEntityType.AbroadDestination
                            ? _context.AbroadDestinations
                                .Where(ad => ad.id == d.EntityId)
                                .Select(ad => ad.TitleAr)
                                .FirstOrDefault()
                            : "",
                        PropertyName = d.EntityType == BookingEntityType.HeritageStay
                            ? _context.HeritageStays.Where(h => h.Id == d.EntityId).Select(h => h.TitleAr).FirstOrDefault()
                            : "",
                        PropertyLocation = d.EntityType == BookingEntityType.HeritageStay
                            ? _context.HeritageStays.Where(h => h.Id == d.EntityId).Select(h => h.LocationAr).FirstOrDefault()
                            : "",
                        GuideName = d.Guide != null && d.Guide.User != null ? d.Guide.User.FullName : "منصة أبهى توب الإدارية",
                        GuideUserId = d.Guide != null ? d.Guide.UserId : 0
                    }).ToList()
                })
                .ToListAsync();

            var mappedList = optimizedData.Select(b => {
                var firstDetail = b.BookingDetails.FirstOrDefault();
                return new
                {
                    b.BookingNumber,
                    b.UserId,
                    b.UserName,
                    b.UserPhoneNumber,
                    GuideName = firstDetail?.GuideName ?? "منصة أبهى توب الإدارية",
                    GuideUserId = firstDetail?.GuideUserId ?? 0,
                    DestinationTitle = firstDetail?.DestinationTitle ?? "",
                    PropertyName = firstDetail?.PropertyName ?? "",
                    PropertyLocation = firstDetail?.PropertyLocation ?? "",
                    b.TotalAmount,
                    b.BookingDate,
                    b.StartDate,
                    b.EndDate,
                    b.PaymentMethod,
                    b.Notes,
                    b.Status,
                    BookingType = firstDetail?.EntityType ?? "Unknown",
                    b.DateCancelled,
                    BookingDetails = b.BookingDetails.Select(d => new {
                        d.EntityId,
                        d.EntityType,
                        d.PriceAtBooking,
                        d.NoOfAdults,
                        d.NoOfChildren,
                        d.NoOfElderly
                    }).ToList()
                };
            }).ToList();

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
        [Authorize(Roles = "Admin,Employee")] // 🎯 تأمين الباك إند الصارم ضد الـ TourGuide الحين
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