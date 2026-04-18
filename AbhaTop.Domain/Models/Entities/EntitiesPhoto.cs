using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class EntitiesPhoto
{
    public int Id { get; set; }

    public int EntityId { get; set; }

    public string Title { get; set; } = null!;

    public string Photo { get; set; } = null!;

    public string? Description { get; set; }

    public string EntityType { get; set; } = null!;

    public virtual Destination Entity { get; set; } = null!;

    public virtual Event Entity1 { get; set; } = null!;

    public virtual Festival Entity2 { get; set; } = null!;

    public virtual HeritageStay Entity3 { get; set; } = null!;

    public virtual Souvenir Entity4 { get; set; } = null!;

    public virtual Equipment EntityNavigation { get; set; } = null!;
}
