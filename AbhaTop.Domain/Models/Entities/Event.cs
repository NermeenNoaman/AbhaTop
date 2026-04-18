using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Event
{
    public int Id { get; set; }

    public string TitleAr { get; set; } = null!;

    public string LocationEn { get; set; } = null!;

    public string Emage { get; set; } = null!;

    public string AgeRange { get; set; } = null!;

    public string DescriptionEn { get; set; } = null!;

    public string WorkingHours { get; set; } = null!;

    public decimal TicketPrice { get; set; }

    public string TitleEn { get; set; } = null!;

    public string LocationAr { get; set; } = null!;

    public string DescriptionAr { get; set; } = null!;

    public virtual ICollection<EntitiesPhoto> EntitiesPhotos { get; set; } = new List<EntitiesPhoto>();
}
