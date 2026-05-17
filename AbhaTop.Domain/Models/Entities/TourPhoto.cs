using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace AbhaTop.Domain.Models.Entities;

public partial class TourPhoto
{
    public int Id { get; set; }

    public int GuideId { get; set; }

    public string Photo { get; set; } = null!;

    public string? Title { get; set; }

    public string? Description { get; set; }

    public MediaType MediaType { get; set; } // ✅

    public bool IsDeleted { get; set; }      // ✅

    public virtual Guide Guide { get; set; } = null!;
}
