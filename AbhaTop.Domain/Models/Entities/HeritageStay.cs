using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class HeritageStay
{
    public int Id { get; set; }

    public string TitleEn { get; set; } = null!;

    public string LocationEn { get; set; } = null!;

    public string DescriptionEn { get; set; } = null!;

    public string MainImage { get; set; } = null!;

    public decimal PricePerNight { get; set; }

    public bool IsAvailable { get; set; }

    public int MaxGuests { get; set; }

    public string TitleAr { get; set; } = null!;

    public string LocationAr { get; set; } = null!;

    public string DescriptionAr { get; set; } = null!;

    public bool IsDeleted { get; set; }

    public virtual ICollection<BookingDetail> BookingDetails { get; set; } = new List<BookingDetail>();

    //public virtual ICollection<EntitiesPhoto> EntitiesPhotos { get; set; } = new List<EntitiesPhoto>();
}
