using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class GuideLanguage
{
    public int Id { get; set; }

    public int GuideId { get; set; }

    public int LangId { get; set; }

    public virtual Guide Guide { get; set; } = null!;

    public virtual Language Lang { get; set; } = null!;
}
