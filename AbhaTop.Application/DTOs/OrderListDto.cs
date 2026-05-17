using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class AdminOrderListDto
    {
        public int OrderNumber { get; set; }
        public string OrderStatus { get; set; }
        public string PaymentStatus { get; set; }
        public decimal GrandTotal { get; set; }

        public string CustomerName { get; set; }
        public string CustomerPhone { get; set; }

        public List<AdminOrderItemDetailDto> Items { get; set; } = new();
    }

    public class AdminOrderItemDetailDto
    {
        public int ProductId { get; set; }
        public string ProductNameAr { get; set; }
        public string ProductNameEn { get; set; }
        public string ProductImage { get; set; }
        public decimal Price { get; set; }
        public int Quantity { get; set; }
    }

    public class UpdateOrderStatusDto
    {
        public string NewStatus { get; set; } // "Completed" أو "Canceled"
    }
}
