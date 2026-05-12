using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Souvenir
{
    public int Id { get; set; }

    public string TitleEn { get; set; } = null!;

    public string MainImage { get; set; }

    public int Stock { get; set; }

    public decimal Price { get; set; }

    public bool IsDeleted { get; set; }

    public string TypeEn { get; set; } = null!;

    public string TitleAr { get; set; } = null!;

    public string TypeAr { get; set; } = null!;

    public virtual ICollection<EntitiesPhoto> EntitiesPhotos { get; set; } = new List<EntitiesPhoto>();
}
