using AbhaTop.Domain.Models.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces;

public interface IReminderRepository
{
    Task<bool> ReminderAlreadySentAsync(int bookingNumber, ReminderType type);
    Task AddReminderAsync(BookingReminder reminder);
    Task<List<Booking>> GetBookingsNeedingRemindersAsync(DateOnly today);
    Task<List<Booking>> GetBookingsNeedingReviewRequestAsync(DateOnly today);
    Task<Booking?> GetBookingByNumberAsync(int bookingNumber);
    Task SaveChangesAsync();
}