using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Invoice
{
    public int Id { get; set; }
    public string ProcessType { get; set; } = null!;
    public string InvoiceType { get; set; } = null!;
    public decimal Subtotal { get; set; }
    public decimal? VatAmount { get; set; }
    public decimal? InsuranceAmount { get; set; }

    // إضافة الأعمدة الجديدة كـ Nullable
    public int? OrderId { get; set; }
    public int? BookingId { get; set; }

    // تعديل العلاقات لتكون Nullable (بإضافة علامة الاستفهام)
    public virtual Booking? Booking { get; set; }
    public virtual Order? Order { get; set; }


}
