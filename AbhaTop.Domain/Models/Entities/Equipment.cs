using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Equipment
{
    public int Id { get; set; }

    public string TitleEn { get; set; } = null!;

    public decimal? HourlyRate { get; set; }

    public decimal? DailyRate { get; set; }

    public decimal InsuranceAmount { get; set; }

    public string? ShortDescriptionEn { get; set; }

    public string? MainImage { get; set; }

    public bool IsActive { get; set; }

    public bool IsDeleted { get; set; }

    public string? UsingTypeEn { get; set; }

    public string TitleAr { get; set; } = null!;

    public string ShortDescriptionAr { get; set; } = null!;

    public string? UsingTypeAr { get; set; }

    public virtual ICollection<BookingDetail> BookingDetails { get; set; } = new List<BookingDetail>();

    public virtual ICollection<EntitiesPhoto> EntitiesPhotos { get; set; } = new List<EntitiesPhoto>();
}
