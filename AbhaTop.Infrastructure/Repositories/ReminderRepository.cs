using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.Infrastructure.Repositories;

public class ReminderRepository : IReminderRepository
{
    private readonly ApplicationDbContext _context;

    public ReminderRepository(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<bool> ReminderAlreadySentAsync(int bookingNumber, ReminderType type)
    {
        return await _context.BookingReminders
            .AnyAsync(r => r.BookingNumber == bookingNumber
                        && r.ReminderType == type);
    }

    public async Task AddReminderAsync(BookingReminder reminder)
    {
        await _context.BookingReminders.AddAsync(reminder);
    }

    // الحجوزات اللي محتاجة Reminder (قبل يومين أو قبل يوم)
    public async Task<List<Booking>> GetBookingsNeedingRemindersAsync(DateOnly today)
    {
        var twoDaysBefore = today.AddDays(2);
        var oneDayBefore = today.AddDays(1);

        return await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.BookingDetails)
                .ThenInclude(bd => bd.Guide)
                    .ThenInclude(g => g!.User)
            .Include(b => b.BookingReminders)
            .Where(b => b.Status == BookingStatuses.Confirmed
                && (b.StartDate == twoDaysBefore || b.StartDate == oneDayBefore)
                && b.BookingDetails.Any(d =>
                    d.EntityType == BookingEntityType.Destination ||
                    d.EntityType == BookingEntityType.AbroadDestination)) // ✅
            .ToListAsync();
    }

    // الحجوزات اللي خلصت وتحتاج Review Request
    public async Task<List<Booking>> GetBookingsNeedingReviewRequestAsync(DateOnly today)
    {
        return await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.BookingDetails)
            .Include(b => b.BookingReminders)
            .Include(b => b.BookingStatuses)
            .Include(b => b.ReviewToken)
            .Where(b =>

                // الحجز Completed
                b.Status == BookingStatuses.Completed

                // الرحلة انتهت أو اتحولت Completed
                && (
                    today > b.EndDate
                    || b.BookingStatuses.Any(bs =>
                        bs.NewStatus == BookingStatuses.Completed
                        && bs.DateChange <= today)
                )

                // لازم يكون Destination
                && b.BookingDetails.Any(bd =>
                    bd.EntityType == BookingEntityType.Destination ||
                    bd.EntityType == BookingEntityType.AbroadDestination)

                // مفيش Reminder قبل كدة
                && !b.BookingReminders.Any(r =>
                    r.ReminderType == ReminderType.ReviewRequest)

                // ومفيش Token معمول قبل كدة
                && b.ReviewToken == null
            )
            .ToListAsync();
    }

    // ReminderRepository
    public async Task<Booking?> GetBookingByNumberAsync(int bookingNumber)
    {
        return await _context.Bookings
            .Include(b => b.User)
            .Include(b => b.BookingDetails)
                .ThenInclude(bd => bd.Guide)
                    .ThenInclude(g => g!.User)
            .Include(b => b.BookingReminders)
            .Include(b => b.ReviewToken)
            .FirstOrDefaultAsync(b => b.BookingNumber == bookingNumber);
    }

    public async Task SaveChangesAsync()
    {
        await _context.SaveChangesAsync();
    }
}