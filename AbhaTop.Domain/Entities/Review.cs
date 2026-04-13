using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class Review
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string EntityType { get; set; } = null!;

    public int EntityId { get; set; }

    public string ReviewText { get; set; } = null!;

    public decimal Rate { get; set; }

    public int BookingNumber { get; set; }

    public virtual Booking BookingNumberNavigation { get; set; } = null!;

    public virtual User User { get; set; } = null!;
}
