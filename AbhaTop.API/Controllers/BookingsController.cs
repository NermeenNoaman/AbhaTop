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

            // سعر الرحلة الثابت للـ Destination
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
                    Status = BookingStatuses.Pending,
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

            // 🚀 الحسبة الدقيقة بالليالي
            int nights = dto.EndDate.DayNumber - dto.StartDate.DayNumber;
            if (nights <= 0)
                return BadRequest("EndDate must be at least one day after StartDate.");

            // إجمالي السعر بناءً على الأيام (سعر الليلة × عدد الليالي)
            decimal total = heritageStay.PricePerNight * nights;

            var booking = new Booking
            {
                UserId = userId,
                BookingDate = DateOnly.FromDateTime(DateTime.Today),
                StartDate = dto.StartDate,
                EndDate = dto.EndDate,
                TotalAmount = total, // حفظ الإجمالي في جدول الحجز الأساسي
                PaymentMethod = dto.PaymentMethod,
                Notes = dto.Notes,
                Status = "Pending"
            };

            var detail = new BookingDetail
            {
                EntityId = dto.HeritageStayId,
                EntityType = BookingEntityType.HeritageStay,
                // 🚀 التصليح الحاسم هنا:
                // بنسجل الـ total (الإجمالي الكلي المحسوب لليالي) جوه الـ PriceAtBooking 
                // عشان لما الـ PaymentController يعمل Sum يلقط الرقم الكبير الصح وتفتح فاتورة Moyasar مظبوطة!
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
                    TotalAmount = total, // هيرجع في الـ API منور بالإجمالي الصح المعتمد على الأيام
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

        #region old get bookings endpoints
        //// ─── User Bookings ─────────────────────────────────────────────────

        //[HttpGet("my-bookings")]
        //[Authorize(Roles = "Tourist")]
        //public async Task<IActionResult> GetUserBookings()
        //{
        //    var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        //    var bookings = await _bookingRepo.GetUserBookingsAsync(userId);
        //    return Ok(bookings);
        //}



        //// ─── Get All Bookings (Admin/Employee) ─────────────────────────────────────

        //[HttpGet("all")]
        //[Authorize(Roles = "Admin,Employee")]
        //public async Task<IActionResult> GetAllBookings([FromQuery] BookingQueryParameters parameters)
        //{
        //    var result = await _bookingRepo.GetAllWithDetailsAsync(parameters);

        //    var mapped = result.Data.Select(b => new BookingAdminDTO
        //    {
        //        BookingNumber = b.BookingNumber,
        //        UserId = b.UserId,
        //        UserName = b.User?.FullName ?? "",
        //        TotalAmount = b.TotalAmount,
        //        BookingDate = b.BookingDate,
        //        StartDate = b.StartDate,
        //        EndDate = b.EndDate,
        //        PaymentMethod = b.PaymentMethod,
        //        Notes = b.Notes,
        //        Status = b.Status,
        //        DateCancelled = b.DateCanselled,
        //        BookingDetails = b.BookingDetails.Select(d => new BookingDetailDTO
        //        {
        //            EntityId = d.EntityId,
        //            EntityType = d.EntityType.ToString(),
        //            PriceAtBooking = d.PriceAtBooking,
        //            NoOfAdults = d.NoOfAdults,
        //            NoOfChildren = d.NoOfChildren,
        //            NoOfElderly = d.NoOfElderly
        //        }).ToList()
        //    });

        //    return Ok(new
        //    {
        //        data = mapped,
        //        result.TotalCount,
        //        result.PageNumber,
        //        result.PageSize
        //    });
        //}

        ////─── Get All pending Bookings ─────────────────────────────────────

        //[HttpGet("pending")]
        //[Authorize(Roles = "Admin,Employee,TourGuide")]
        //public async Task<IActionResult> GetPendingBookings([FromQuery] BaseQueryParameters parameters)
        //{
        //    var query = _context.Bookings
        //        .Where(b => b.Status == "Pending")
        //        .AsQueryable();

        //    // لو TourGuide — بس اللي بتاعه
        //    if (User.IsInRole("TourGuide"))
        //    {
        //        var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        //        var guide = await _context.Guides
        //            .FirstOrDefaultAsync(g => g.UserId == guideUserId);

        //        if (guide == null)
        //            return NotFound("Guide profile not found.");

        //        query = query.Where(b => b.BookingDetails
        //            .Any(d => d.GuideId == guide.GuideId));
        //    }

        //    var totalCount = await query.CountAsync();

        //    var data = await query
        //        .Include(b => b.BookingDetails)
        //        .Include(b => b.User)
        //        .OrderBy(b => b.BookingDate)
        //        .Skip((parameters.PageNumber - 1) * parameters.PageSize)
        //        .Take(parameters.PageSize)
        //        .ToListAsync();

        //    var mapped = data.Select(b => new BookingAdminDTO
        //    {
        //        BookingNumber = b.BookingNumber,
        //        UserId = b.UserId,
        //        UserName = b.User?.FullName ?? "",
        //        TotalAmount = b.TotalAmount,
        //        BookingDate = b.BookingDate,
        //        StartDate = b.StartDate,
        //        EndDate = b.EndDate,
        //        PaymentMethod = b.PaymentMethod,
        //        Notes = b.Notes,
        //        Status = b.Status,
        //        DateCancelled = b.DateCanselled,
        //        BookingDetails = b.BookingDetails.Select(d => new BookingDetailDTO
        //        {
        //            EntityId = d.EntityId,
        //            EntityType = d.EntityType.ToString(),
        //            PriceAtBooking = d.PriceAtBooking,
        //            NoOfAdults = d.NoOfAdults,
        //            NoOfChildren = d.NoOfChildren,
        //            NoOfElderly = d.NoOfElderly
        //        }).ToList()
        //    });

        //    return Ok(new
        //    {
        //        data = mapped,
        //        totalCount,
        //        parameters.PageNumber,
        //        parameters.PageSize
        //    });
        //}

        ////─── Get All Bookings (TourGuide) ─────────────────────────────────────

        //[HttpGet("my-guide-bookings")]
        //[Authorize(Roles = "TourGuide")]
        //public async Task<IActionResult> GetGuideBookings([FromQuery] BaseQueryParameters parameters)
        //{
        //    var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

        //    // جيبي الـ GuideId من الـ Guides table عن طريق الـ UserId
        //    var guide = await _context.Guides
        //        .FirstOrDefaultAsync(g => g.UserId == guideUserId);

        //    if (guide == null)
        //        return NotFound("Guide profile not found.");

        //    var queryParams = new BookingQueryParameters
        //    {
        //        GuideId = guide.GuideId,
        //        PageNumber = parameters.PageNumber,
        //        PageSize = parameters.PageSize
        //    };

        //    var result = await _bookingRepo.GetAllWithDetailsAsync(queryParams);

        //    var mapped = result.Data.Select(b => new BookingAdminDTO
        //    {
        //        BookingNumber = b.BookingNumber,
        //        UserId = b.UserId,
        //        UserName = b.User?.FullName ?? "",
        //        TotalAmount = b.TotalAmount,
        //        BookingDate = b.BookingDate,
        //        StartDate = b.StartDate,
        //        EndDate = b.EndDate,
        //        PaymentMethod = b.PaymentMethod,
        //        Notes = b.Notes,
        //        Status = b.Status,
        //        DateCancelled = b.DateCanselled,
        //        BookingDetails = b.BookingDetails.Select(d => new BookingDetailDTO
        //        {
        //            EntityId = d.EntityId,
        //            EntityType = d.EntityType.ToString(),
        //            PriceAtBooking = d.PriceAtBooking,
        //            NoOfAdults = d.NoOfAdults,
        //            NoOfChildren = d.NoOfChildren,
        //            NoOfElderly = d.NoOfElderly
        //        }).ToList()
        //    });

        //    return Ok(new
        //    {
        //        data = mapped,
        //        result.TotalCount,
        //        result.PageNumber,
        //        result.PageSize
        //    });
        //}
        #endregion
        [HttpGet]
        [Authorize]
        public async Task<IActionResult> GetBookings(
            [FromQuery] BaseQueryParameters parameters,
            [FromQuery] string? status = null)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var query = _context.Bookings.AsQueryable();

            // ─── فلتر حسب الـ Role ─────────────────────────────────────
            if (User.IsInRole("Tourist"))
            {
                query = query.Where(b => b.UserId == userId);
            }
            else if (User.IsInRole("TourGuide"))
            {
                var guide = await _context.Guides
                    .FirstOrDefaultAsync(g => g.UserId == userId);

                if (guide == null)
                    return NotFound("Guide profile not found.");

                query = query.Where(b => b.BookingDetails
                    .Any(d => d.GuideId == guide.GuideId));
            }
            // Admin/Employee — بيشوف كل حاجة

            // ─── فلتر الـ Status ───────────────────────────────────────
            if (!string.IsNullOrEmpty(status))
                query = query.Where(b => b.Status == status);

            var totalCount = await query.CountAsync();

            var data = await query
                .Include(b => b.BookingDetails)
                .Include(b => b.User)
                .OrderByDescending(b => b.BookingDate)
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            var mapped = data.Select(b => new BookingAdminDTO
            {
                BookingNumber = b.BookingNumber,
                UserId = b.UserId,
                UserName = b.User?.FullName ?? "",
                TotalAmount = b.TotalAmount,
                BookingDate = b.BookingDate,
                StartDate = b.StartDate,
                EndDate = b.EndDate,
                PaymentMethod = b.PaymentMethod,
                Notes = b.Notes,
                Status = b.Status,
                DateCancelled = b.DateCanselled,
                BookingDetails = b.BookingDetails.Select(d => new BookingDetailDTO
                {
                    EntityId = d.EntityId,
                    EntityType = d.EntityType.ToString(),
                    PriceAtBooking = d.PriceAtBooking,
                    NoOfAdults = d.NoOfAdults,
                    NoOfChildren = d.NoOfChildren,
                    NoOfElderly = d.NoOfElderly
                }).ToList()
            });

            return Ok(new
            {
                data = mapped,
                totalCount,
                parameters.PageNumber,
                parameters.PageSize
            });
        }

        //─── Get All Bookings (TourGuide) ─────────────────────────────────────

        [HttpGet("my-guide-bookings")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetGuideBookings([FromQuery] BaseQueryParameters parameters)
        {
            var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var guide = await _context.Guides
                .FirstOrDefaultAsync(g => g.UserId == guideUserId);

            if (guide == null)
                return NotFound("Guide profile not found.");

            var queryParams = new BookingQueryParameters
            {
                GuideId = guide.GuideId,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };

            var result = await _bookingRepo.GetAllWithDetailsAsync(queryParams);

            var mapped = result.Data.Select(b => new BookingAdminDTO
            {
                BookingNumber = b.BookingNumber,
                UserId = b.UserId,
                UserName = b.User?.FullName ?? "",
                TotalAmount = b.TotalAmount,
                BookingDate = b.BookingDate,
                StartDate = b.StartDate,
                EndDate = b.EndDate,
                PaymentMethod = b.PaymentMethod,
                Notes = b.Notes,
                Status = b.Status,
                DateCancelled = b.DateCanselled,
                BookingDetails = b.BookingDetails.Select(d => new BookingDetailDTO
                {
                    EntityId = d.EntityId,
                    EntityType = d.EntityType.ToString(),
                    PriceAtBooking = d.PriceAtBooking,
                    NoOfAdults = d.NoOfAdults,
                    NoOfChildren = d.NoOfChildren,
                    NoOfElderly = d.NoOfElderly
                }).ToList()
            });

            return Ok(new
            {
                data = mapped,
                result.TotalCount,
                result.PageNumber,
                result.PageSize
            });
        }

        // ─── Update Status (Admin/Employee) ────────────────────────────────────────

        [HttpPatch("{id}/confirm")]
        [Authorize(Roles = "Admin,Employee,TourGuide")]
        public async Task<IActionResult> ConfirmBooking(int id)
        {
            var booking = await _bookingRepo.GetBookingWithDetailsAsync(id);
            if (booking == null)
                return NotFound("Booking not found.");

            if (User.IsInRole("TourGuide"))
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
        [Authorize(Roles = "Admin,Employee,TourGuide")]
        public async Task<IActionResult> CompleteBooking(int id)
        {
            var booking = await _bookingRepo.GetBookingWithDetailsAsync(id);
            if (booking == null)
                return NotFound("Booking not found.");

            if (User.IsInRole("TourGuide"))
            {
                var guideUserId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == guideUserId);
                if (guide == null || !booking.BookingDetails.Any(d => d.GuideId == guide.GuideId))
                    return Forbid();
            }

            if (booking.Status != BookingStatuses.Confirmed)
                return BadRequest("Only confirmed bookings can be completed.");

            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var statusLog = new BookingStatus
            {
                UserId = userId,
                BookingId = booking.BookingNumber,
                OldStatus = booking.Status,
                NewStatus = BookingStatuses.Completed,
                DateChange = DateOnly.FromDateTime(DateTime.Today)
            };

            booking.Status = BookingStatuses.Completed;
            _bookingRepo.Update(booking);
            await _context.BookingStatuses.AddAsync(statusLog);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Booking completed successfully." });
        }

        // ─── Cancel Booking (Tourist) ───────────────────────────────────────────────

        [HttpPatch("{id}/cancel")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> CancelBooking(int id)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var booking = await _context.Bookings
                .Include(b => b.BookingDetails)
                .FirstOrDefaultAsync(b => b.BookingNumber == id);

            if (booking == null)
                return NotFound("Booking not found.");

            if (booking.UserId != userId)
                return Forbid();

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