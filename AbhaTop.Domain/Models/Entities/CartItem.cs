using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class CartItem
{
    public int Id { get; set; }

    public int CartId { get; set; }

    public string EntityType { get; set; } = null!;

    public int EntityId { get; set; }

    public int Quantity { get; set; }

    public decimal UnitPrice { get; set; }

    public decimal? InsuranceAmount { get; set; }

    public virtual Cart Cart { get; set; } = null!;
}
