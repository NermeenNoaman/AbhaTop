using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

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

    public virtual ApplicationUser User { get; set; } = null!;
}
