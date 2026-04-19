using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Language
{
    public int Id { get; set; }

    public string Titel { get; set; } = null!;

    public virtual ICollection<GuideLanguage> GuideLanguages { get; set; } = new List<GuideLanguage>();
}
