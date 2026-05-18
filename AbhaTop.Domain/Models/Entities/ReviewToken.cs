using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Models.Entities 
{ 
    public class ReviewToken
    {
        public int Id { get; set; }
        public int BookingNumber { get; set; }
        public string Token { get; set; } = Guid.NewGuid().ToString();
        public DateOnly ExpiresAt { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));
        public bool IsUsed { get; set; } = false;

        public virtual Booking BookingNumberNavigation { get; set; } = null!;
    }
}
