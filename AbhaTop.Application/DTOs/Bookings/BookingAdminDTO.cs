using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs.Bookings
{
    public class BookingAdminDTO
    {
        public int BookingNumber { get; set; }
        public int UserId { get; set; }
        public string UserName { get; set; } = string.Empty;
        public decimal TotalAmount { get; set; }
        public DateOnly BookingDate { get; set; }
        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }
        public string PaymentMethod { get; set; } = string.Empty;
        public string? Notes { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateOnly? DateCancelled { get; set; }
        public List<BookingDetailDTO> BookingDetails { get; set; } = new();
    }

    public class BookingDetailDTO
    {
        public int EntityId { get; set; }
        public string EntityType { get; set; } = string.Empty;
        public decimal PriceAtBooking { get; set; }
        public short NoOfAdults { get; set; }
        public short NoOfChildren { get; set; }
        public short NoOfElderly { get; set; }
    }
}
