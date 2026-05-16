using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs.Bookings
{
    public class BookingResponseDTO
    {
        public int BookingNumber { get; set; }
        public string EntityType { get; set; } = null!;
        public int EntityId { get; set; }
        public string EntityTitleAr { get; set; } = null!;  // ← بدل EntityTitle
        public string EntityTitleEn { get; set; } = null!;  // ← بدل EntityTitle
        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }
        public decimal TotalAmount { get; set; }
        public string Status { get; set; } = null!;
        public DateOnly BookingDate { get; set; }
        public short? NoOfAdults { get; set; }
        public short? NoOfChildren { get; set; }
        public short? NoOfElderly { get; set; }
        public string PaymentMethod { get; set; } = null!;
        public string? Notes { get; set; }
    }

    

}
