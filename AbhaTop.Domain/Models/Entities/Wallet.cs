using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Wallet
{
    public int Id { get; set; }

    public int OwnerId { get; set; }

    public decimal Balance { get; set; }

    public decimal PendingBalance { get; set; }

    public virtual ApplicationUser Owner { get; set; } = null!;

    public virtual ICollection<Transaction> Transactions { get; set; } = new List<Transaction>();
}
