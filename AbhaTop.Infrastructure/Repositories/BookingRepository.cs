using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Repositories
{
    public class BookingRepository : GenericRepository<Booking>, IBookingRepository
    {
        private readonly ApplicationDbContext _context;

        public BookingRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<Booking> BookDestinationAsync(Booking booking, BookingDetail detail)
        {
            var strategy = _context.Database.CreateExecutionStrategy();

            return await strategy.ExecuteAsync(async () =>
            {
                using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    await _context.Bookings.AddAsync(booking);
                    await _context.SaveChangesAsync();

                    detail.BookingNumber = booking.BookingNumber;
                    await _context.BookingDetails.AddAsync(detail);
                    await _context.SaveChangesAsync();

                    await transaction.CommitAsync();
                    return booking;
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        public async Task<Booking> BookHeritageStayAsync(Booking booking, BookingDetail detail)
        {
            await _context.Bookings.AddAsync(booking);
            await _context.SaveChangesAsync();

            detail.BookingNumber = booking.BookingNumber;
            await _context.BookingDetails.AddAsync(detail);
            await _context.SaveChangesAsync();

            return booking;
        }

        public async Task<List<(DateOnly StartDate, DateOnly EndDate)>> GetBookedDatesForDestinationAsync(int destinationId)
        {
            var result = await _context.BookingDetails
                .Where(bd =>
                    bd.EntityId == destinationId &&
                    bd.EntityType == BookingEntityType.Destination &&
                    bd.BookingNumberNavigation.Status != "Cancelled")
                .Select(bd => new
                {
                    bd.BookingNumberNavigation.StartDate,
                    EndDate = bd.BookingNumberNavigation.EndDate
                })
                .ToListAsync();

            return result.Select(x => (x.StartDate, x.EndDate)).ToList();
        }

        public async Task<List<(DateOnly StartDate, DateOnly EndDate)>> GetBookedDatesForHeritageStayAsync(int heritageStayId)
        {
            var result = await _context.BookingDetails
                .Where(bd =>
                    bd.EntityId == heritageStayId &&
                    bd.EntityType == BookingEntityType.HeritageStay &&
                    bd.BookingNumberNavigation.Status != "Cancelled")
                .Select(bd => new
                {
                    bd.BookingNumberNavigation.StartDate,
                    EndDate = bd.BookingNumberNavigation.EndDate
                })
                .ToListAsync();

            return result.Select(x => (x.StartDate, x.EndDate)).ToList();
        }

        public async Task<bool> IsDestinationAvailableAsync(int destinationId, DateOnly startDate, DateOnly endDate)
        {
            return !await _context.BookingDetails
                .Where(bd =>
                    bd.EntityId == destinationId &&
                    bd.EntityType == BookingEntityType.Destination &&
                    bd.BookingNumberNavigation.Status != "Cancelled" &&
                    bd.BookingNumberNavigation.StartDate < endDate &&
                    bd.BookingNumberNavigation.EndDate > startDate)
                .AnyAsync();
        }

        public async Task<bool> IsHeritageStayAvailableAsync(int heritageStayId, DateOnly startDate, DateOnly endDate)
        {
            return !await _context.BookingDetails
                .Where(bd =>
                    bd.EntityId == heritageStayId &&
                    bd.EntityType == BookingEntityType.HeritageStay &&
                    bd.BookingNumberNavigation.Status != "Cancelled" &&
                    bd.BookingNumberNavigation.StartDate < endDate &&
                    bd.BookingNumberNavigation.EndDate > startDate)
                .AnyAsync();
        }

        public async Task<List<Booking>> GetUserBookingsAsync(int userId)
        {
            return await _context.Bookings
                .Where(b => b.UserId == userId)
                .Include(b => b.BookingDetails)
                .OrderByDescending(b => b.BookingDate)
                .ToListAsync();
        }

        public async Task<PagedResult<Booking>> GetAllWithDetailsAsync(BookingQueryParameters parameters)
        {
            var query = _context.Bookings.AsQueryable();

            if (parameters.UserId.HasValue)
                query = query.Where(b => b.UserId == parameters.UserId.Value);

            if (parameters.GuideId.HasValue)
                query = query.Where(b => b.BookingDetails
                    .Any(d => d.GuideId == parameters.GuideId.Value));

            var totalCount = await query.CountAsync();

            var data = await query
                .Include(b => b.BookingDetails)
                .Include(b => b.User)
                .OrderByDescending(b => b.BookingDate)
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Booking>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        
    }
        public async Task<Booking?> GetBookingWithDetailsAsync(int id)
        {
            return await _context.Bookings
                .Include(b => b.BookingDetails)
                .FirstOrDefaultAsync(b => b.BookingNumber == id);
        }

        public async Task<Booking> BookAbroadDestinationAsync(Booking booking, BookingDetail detail)
        {
            var strategy = _context.Database.CreateExecutionStrategy();

            return await strategy.ExecuteAsync(async () =>
            {
                using var transaction = await _context.Database.BeginTransactionAsync();
                try
                {
                    await _context.Bookings.AddAsync(booking);
                    await _context.SaveChangesAsync();

                    detail.BookingNumber = booking.BookingNumber;
                    await _context.BookingDetails.AddAsync(detail);
                    await _context.SaveChangesAsync();

                    await transaction.CommitAsync();
                    return booking;
                }
                catch
                {
                    await transaction.RollbackAsync();
                    throw;
                }
            });
        }

        public async Task<List<(DateOnly StartDate, DateOnly EndDate)>> GetBookedDatesForAbroadDestinationAsync(int abroadDestinationId)
        {
            var result = await _context.BookingDetails
                .Where(bd =>
                    bd.EntityId == abroadDestinationId &&
                    bd.EntityType == BookingEntityType.AbroadDestination &&
                    bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled)
                .Select(bd => new
                {
                    bd.BookingNumberNavigation.StartDate,
                    EndDate = bd.BookingNumberNavigation.EndDate
                })
                .ToListAsync();

            return result.Select(x => (x.StartDate, x.EndDate)).ToList();
        }

        public async Task<bool> IsAbroadDestinationAvailableAsync(int abroadDestinationId, DateOnly startDate, DateOnly endDate)
        {
            return !await _context.BookingDetails
                .Where(bd =>
                    bd.EntityId == abroadDestinationId &&
                    bd.EntityType == BookingEntityType.AbroadDestination &&
                    bd.BookingNumberNavigation.Status != BookingStatuses.Cancelled &&
                    bd.BookingNumberNavigation.StartDate < endDate &&
                    bd.BookingNumberNavigation.EndDate > startDate)
                .AnyAsync();
        }
    }
}
