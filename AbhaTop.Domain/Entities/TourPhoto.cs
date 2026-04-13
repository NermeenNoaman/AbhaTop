using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class TourPhoto
{
    public int Id { get; set; }

    public int GuideId { get; set; }

    public string Photo { get; set; } = null!;

    public virtual Guide Guide { get; set; } = null!;
}
