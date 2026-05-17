using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities
{
    public partial class Order
    {
        public int OrderNumber { get; set; }

        public string Status { get; set; } = null!;

        public int UserId { get; set; }
        public decimal TotalBase { get; set; }

        public decimal? TotalVat { get; set; }

        public decimal? TotalInsurance { get; set; }

        public decimal GrandTotal { get; set; }

        public string PaymentStatus { get; set; } = null!;

        public string PaymentMethod { get; set; } = null!;

        public DateTime? CreatedAt { get; set; } = DateTime.Now;

        public virtual ICollection<Invoice> Invoices { get; set; } = new List<Invoice>();

        public virtual ICollection<OrderItem> OrderItems { get; set; } = new List<OrderItem>();

        public virtual ApplicationUser User { get; set; } = null!;
    }
}