using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.QueryParameters
{
    public class BaseQueryParameters
    {
        private const int MaxPageSize = 50;
        private int _pageSize = 10;

        public int PageNumber { get; set; } = 1;

        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = value > MaxPageSize ? MaxPageSize : value;
        }

        public string? SearchTerm { get; set; }
    }



    public class DestinationQueryParameters : BaseQueryParameters 
    {
        public decimal? MinPrice { get; set; }

        public decimal? MaxPrice { get; set; }

        public string? SortBy { get; set; }
    }

    
    public class FestivalQueryParameters : BaseQueryParameters 
    {
        public decimal? MinTicketPrice { get; set; }

        public decimal? MaxTicketPrice { get; set; }

        public DateTime? StartDate { get; set; }

        public DateTime? EndDate { get; set; }

        public string? AgeRange { get; set; }
    }

    public class HeritageStayQueryParameters : BaseQueryParameters 
    {
        public decimal? MinPricePerNight { get; set; }

        public decimal? MaxPricePerNight { get; set; }

        public int? Guests { get; set; }

        
    }

    public class EquipmentQueryParameters : BaseQueryParameters {
        public decimal? MinDailyRate { get; set; }

        public decimal? MaxDailyRate { get; set; }

        public bool? IsActive { get; set; }
    }

    public class TransportationQueryParameters : BaseQueryParameters {
        public short? Capacity { get; set; }

        public bool? IsWithDriver { get; set; }

        public bool? IsAvailable { get; set; }

        public string? VehicleType { get; set; }
    }

    public class SouvenirQueryParameters : BaseQueryParameters
    {
        public decimal? MinPrice { get; set; }

        public decimal? MaxPrice { get; set; }

        public string? Type { get; set; }

        public bool? InStock { get; set; }

        public string? SortBy { get; set; }
    }

    public class GuideQueryParameters : BaseQueryParameters
    {
        public string? Language { get; set; }

        public string? Specialization { get; set; }

        public bool? Status { get; set; }
    }

    public class BookingQueryParameters : BaseQueryParameters
    {
        public int? UserId { get; set; }
        public int? GuideId { get; set; }
    }
}
