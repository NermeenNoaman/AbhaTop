using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs.Bookings
{
    public class BookedDatesDTO
    {
        public int EntityId { get; set; }
        public string EntityType { get; set; } = null!;
        public List<BookedPeriod> BookedPeriods { get; set; } = new();
    }

    public class BookedPeriod
    {
        public DateOnly StartDate { get; set; }
        public DateOnly EndDate { get; set; }
    }
}
