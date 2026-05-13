using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Guide
{
    public int GuideId { get; set; }

    public int UserId { get; set; }

    public string? BioAr { get; set; } = null!;

    public string? Tourismlicense { get; set; } = null!;

    public bool? Status { get; set; }

    public bool IsApproved { get; set; }

    public string IDnumber { get; set; } = null!;

    public string? LanguagesAr { get; set; } = null!;

    public DateOnly? SubscriptionExpiry { get; set; }

    public DateOnly? StartSubscription { get; set; }

    public string? CoverageAreaEn { get; set; }

    public string? ProfilePhoto { get; set; } = null!;

    public string? SpecializationsEn { get; set; } = null!;

    public string? NameAr { get; set; } = null!;
    public string? NameEn { get; set; } = null!;

    public string? BioEn { get; set; } = null!;

    public string? LanguagesEn { get; set; } = null!;

    public string? CoverageAreaAr { get; set; } = null!;

    public string? SpecializationsAr { get; set; } = null!;
    public bool IsDeleted { get; set; } = false;

    public string? TourismlicensePDF { get; set; } = null!;

    public bool IsDeleted { get; set; } = false;
    public  string TourismlicensePDF { get; set; } = null!;


    public virtual ICollection<Destination> Destinations { get; set; } = new List<Destination>();

    public virtual ICollection<BookingDetail> BookingDetails { get; set; } = new List<BookingDetail>();

    public virtual ICollection<TourPhoto> TourPhotos { get; set; } = new List<TourPhoto>();

    public virtual ApplicationUser User { get; set; } = null!;
}
