using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public enum BookingEntityType
{
    Destination,
    HeritageStay,
    AbroadDestination
}
public partial class Booking
{
    public int BookingNumber { get; set; }

    public int UserId { get; set; }

    public decimal TotalAmount { get; set; }

    public DateOnly BookingDate { get; set; }

    public DateOnly StartDate { get; set; }

    public DateOnly EndDate { get; set; }

    public string PaymentMethod { get; set; } = null!;

    public string? Notes { get; set; }

    public string Status { get; set; } = null!;


    public DateOnly? DateCanselled { get; set; }

    public virtual ICollection<BookingDetail> BookingDetails { get; set; } = new List<BookingDetail>();

    public virtual ICollection<BookingStatus> BookingStatuses { get; set; } = new List<BookingStatus>();

    public virtual ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();

    public virtual ICollection<Review> Reviews { get; set; } = new List<Review>();

    public virtual ApplicationUser User { get; set; } = null!;


    // ✅ جديد
    public virtual ReviewToken? ReviewToken { get; set; }
    public virtual ICollection<BookingReminder> BookingReminders { get; set; } = new List<BookingReminder>();
}
