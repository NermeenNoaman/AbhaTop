using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs.Bookings
{
    public class AbroadDestinationBookingCreateDTO
    {
        [Required]
        public int AbroadDestinationId { get; set; }

        [Required]
        public DateOnly StartDate { get; set; }

        // مطلوبة بس لو الـ Destination مش فيها DurationInDays
        public DateOnly? EndDate { get; set; }

        [Required]
        [Range(1, 50)]
        public short NoOfAdults { get; set; }

        [Range(0, 50)]
        public short NoOfChildren { get; set; }

        [Range(0, 50)]
        public short NoOfElderly { get; set; }

        [Required]
        [MaxLength(20)]
        public string PaymentMethod { get; set; } = null!;

        [MaxLength(500)]
        public string? Notes { get; set; }
    }
}
