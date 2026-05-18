using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Review
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public string ReviewText { get; set; } = null!;
    public decimal Rate { get; set; }          // تقييم المكان
    public decimal? GuideRate { get; set; }    // تقييم المرشد (nullable)
    public DateOnly CreatedAt { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);
    public int BookingNumber { get; set; }

    public virtual Booking BookingNumberNavigation { get; set; } = null!;

    public virtual ApplicationUser User { get; set; } = null!;
}
