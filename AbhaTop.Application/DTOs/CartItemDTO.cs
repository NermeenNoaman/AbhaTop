using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class CartItemDTO
    {
        public int Id { get; set; }
        public int EntityId { get; set; }
        public string EntityType { get; set; } = null!; // "Product", "Destination", etc.
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public string? ProductNameAr { get; set; }
        public string? ProductNameEn { get; set; }
        public string? ProductImage { get; set; }
        public decimal ItemTotal => Quantity * UnitPrice;
    }
}
