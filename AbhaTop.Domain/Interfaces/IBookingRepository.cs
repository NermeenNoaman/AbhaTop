using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IBookingRepository : IGenericRepository<Booking>
    {
        // حجز Destination
        Task<Booking> BookDestinationAsync(Booking booking, BookingDetail detail);

        // حجز HeritageStay
        Task<Booking> BookHeritageStayAsync(Booking booking, BookingDetail detail);

        // الأوقات المحجوزة لـ Destination
        Task<List<(DateOnly StartDate, DateOnly EndDate)>> GetBookedDatesForDestinationAsync(int destinationId);

        // الأوقات المحجوزة لـ HeritageStay
        Task<List<(DateOnly StartDate, DateOnly EndDate)>> GetBookedDatesForHeritageStayAsync(int heritageStayId);

        // التحقق من التعارض في التواريخ
        Task<bool> IsDestinationAvailableAsync(int destinationId, DateOnly startDate, DateOnly endDate);
        Task<bool> IsHeritageStayAvailableAsync(int heritageStayId, DateOnly startDate, DateOnly endDate);


        Task<Booking> BookAbroadDestinationAsync(Booking booking, BookingDetail detail);

        Task<List<(DateOnly StartDate, DateOnly EndDate)>> GetBookedDatesForAbroadDestinationAsync(int abroadDestinationId);

        Task<bool> IsAbroadDestinationAvailableAsync(int abroadDestinationId, DateOnly startDate, DateOnly endDate);

        // بوكينجات اليوزر
        Task<List<Booking>> GetUserBookingsAsync(int userId);


        Task<PagedResult<Booking>> GetAllWithDetailsAsync(BookingQueryParameters parameters);

        Task<Booking?> GetBookingWithDetailsAsync(int id);

    }
}
