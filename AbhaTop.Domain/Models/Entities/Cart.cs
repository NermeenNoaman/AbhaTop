using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Cart
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public DateOnly? CreatedAt { get; set; }

    public bool IsDeleted { get; set; }

    public virtual ICollection<CartItem> CartItems { get; set; } = new List<CartItem>();

    public virtual ApplicationUser User { get; set; } = null!;
}
