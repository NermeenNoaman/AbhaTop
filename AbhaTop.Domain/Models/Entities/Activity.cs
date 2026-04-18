using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Activity
{
    public int Id { get; set; }

    public string TitleAr { get; set; } = null!;

    public string LocationAr { get; set; } = null!;

    public string DescriptionAr { get; set; } = null!;

    public short NoOfIndividuals { get; set; }

    public decimal Price { get; set; }

    public string? ActivityTypeAr { get; set; }

    public string MainImage { get; set; } = null!;

    public string TitleEn { get; set; } = null!;

    public string LocationEn { get; set; } = null!;

    public string DescriptionEn { get; set; } = null!;

    public string? ActivityTypeEn { get; set; }

    public virtual ICollection<BookingDetail> BookingDetails { get; set; } = new List<BookingDetail>();
}
