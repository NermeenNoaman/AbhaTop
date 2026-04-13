using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class OrderItem
{
    public int Id { get; set; }

    public int OrderNumber { get; set; }

    public string EntityType { get; set; } = null!;

    public int EntityId { get; set; }

    public decimal FinalPrice { get; set; }

    public decimal? DurationInHours { get; set; }

    public virtual Order OrderNumberNavigation { get; set; } = null!;
}
