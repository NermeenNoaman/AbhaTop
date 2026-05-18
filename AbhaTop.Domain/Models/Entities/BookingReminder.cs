using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Models.Entities;

public class BookingReminder
{
    public int Id { get; set; }
    public int BookingNumber { get; set; }
    public ReminderType ReminderType { get; set; }
    public bool SentToTourist { get; set; } = false;
    public bool SentToGuide { get; set; } = false;
    public DateTime SentAt { get; set; } = DateTime.UtcNow;

    public virtual Booking BookingNumberNavigation { get; set; } = null!;
}

public enum ReminderType
{
    TwoDaysBefore = 1,
    OneDayBefore = 2,
    ReviewRequest = 3
}