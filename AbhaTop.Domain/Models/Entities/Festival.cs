using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Festival
{
    public int Id { get; set; }

    public string TitleAr { get; set; } = null!;

    public string DescriptionAr { get; set; } = null!;

    public DateTime StartDate { get; set; }

    public DateTime EndDate { get; set; }

    public string LocationAr { get; set; } = null!;

    public string? AgeRange { get; set; } = null!;

    public string? Image { get; set; } = null!;

    public decimal? TicketPrice { get; set; }

    public string TitleEn { get; set; } = null!;

    public string DescriptionEn { get; set; } = null!;

    public string LocationEn { get; set; } = null!;

    public bool IsDeleted { get; set; }

    //public virtual ICollection<EntitiesPhoto> EntitiesPhotos { get; set; } = new List<EntitiesPhoto>();
}
