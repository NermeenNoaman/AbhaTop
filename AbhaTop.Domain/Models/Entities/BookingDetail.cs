using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class BookingDetail
{
    public int Id { get; set; }

    public int BookingNumber { get; set; }

    public int EntityId { get; set; }

    public BookingEntityType EntityType { get; set; } 

    public decimal PriceAtBooking { get; set; }

    public short NoOfAdults { get; set; }

    public short NoOfChildren { get; set; }

    public short NoOfElderly { get; set; }

    public int? GuideId { get; set; }

    public virtual Guide? Guide { get; set; }
    public virtual Booking BookingNumberNavigation { get; set; } = null!;

    
}
