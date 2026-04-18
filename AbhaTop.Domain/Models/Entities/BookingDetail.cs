using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class BookingDetail
{
    public int Id { get; set; }

    public int BookingNumber { get; set; }

    public int EntityId { get; set; }

    public string EntityType { get; set; } = null!;

    public decimal PriceAtBooking { get; set; }

    public short? NoOfAdults { get; set; }

    public short? NoOfChildren { get; set; }

    public short? NoOfElderly { get; set; }

    public int? GuideId { get; set; }

    public short? Quantity { get; set; }

    public decimal? InsuranceAmount { get; set; }

    public virtual Booking BookingNumberNavigation { get; set; } = null!;

    public virtual Guide Entity { get; set; } = null!;

    public virtual Destination Entity1 { get; set; } = null!;

    public virtual Equipment Entity2 { get; set; } = null!;

    public virtual HeritageStay Entity3 { get; set; } = null!;

    public virtual Transportation Entity4 { get; set; } = null!;

    public virtual Activity EntityNavigation { get; set; } = null!;
}
