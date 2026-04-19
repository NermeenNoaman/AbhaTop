using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Invoice
{
    public int Id { get; set; }

    public int ProcessId { get; set; }

    public string ProcessType { get; set; } = null!;

    public string InvoiceType { get; set; } = null!;

    public decimal Subtotal { get; set; }

    public decimal? VatAmount { get; set; }

    public decimal? InsuranceAmount { get; set; }

    public virtual Booking Process { get; set; } = null!;

    public virtual Order ProcessNavigation { get; set; } = null!;
}
