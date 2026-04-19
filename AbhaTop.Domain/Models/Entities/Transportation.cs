using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Transportation
{
    public int Id { get; set; }

    public string TitleEn { get; set; } = null!;

    public short Capacity { get; set; }

    public string MainImage { get; set; } = null!;

    public bool IsWithDriver { get; set; }

    public string? VehcleTypeEn { get; set; }

    public bool IsAvailable { get; set; }

    public bool IsDeleted { get; set; }

    public string TitleAr { get; set; } = null!;

    public string? VehcleTypeAr { get; set; }

    public virtual ICollection<BookingDetail> BookingDetails { get; set; } = new List<BookingDetail>();
}
