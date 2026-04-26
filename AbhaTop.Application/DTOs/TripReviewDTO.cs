using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class TripReviewDTO
    {
        public int BookingNumber { get; set; }
        public int GuideId { get; set; }
        public int Rating { get; set; } // من 1 لـ 5
        public string Comment { get; set; }
    }
}
