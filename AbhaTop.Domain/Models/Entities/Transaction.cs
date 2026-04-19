using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Transaction
{
    public int Id { get; set; }

    public int WalletId { get; set; }

    public string Type { get; set; } = null!;

    public int InvoiceId { get; set; }

    public decimal Amount { get; set; }

    public virtual Wallet Wallet { get; set; } = null!;
}
