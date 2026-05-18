using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;
public static class BookingStatuses
{
    public const string Pending = "Pending";
    public const string Confirmed = "Confirmed";
    public const string Completed = "Completed";
    public const string Cancelled = "Cancelled";
}
public partial class BookingStatus
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public int BookingId { get; set; }

    public string OldStatus { get; set; } = null!;

    public string NewStatus { get; set; } = null!;

    public DateOnly DateChange { get; set; }

    public virtual Booking Booking { get; set; } = null!;

    public virtual ApplicationUser User { get; set; } = null!;
}
