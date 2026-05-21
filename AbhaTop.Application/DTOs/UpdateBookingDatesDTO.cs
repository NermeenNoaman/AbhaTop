using System;

namespace AbhaTop.Application.DTOs.Bookings
{
    public class UpdateBookingDatesDTO
    {
        // The new start date selected by the Tour Guide
        public DateOnly StartDate { get; set; }

        // The new end date selected by the Tour Guide
        public DateOnly EndDate { get; set; }
    }
}