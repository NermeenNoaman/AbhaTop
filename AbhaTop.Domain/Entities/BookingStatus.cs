using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class BookingStatus
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public int BookingId { get; set; }

    public string OldStatus { get; set; } = null!;

    public string NewStatus { get; set; } = null!;

    public DateOnly DateChange { get; set; }

    public virtual Booking Booking { get; set; } = null!;

    public virtual User User { get; set; } = null!;
}
