using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class FestivalDTO
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string AgeRange { get; set; } = null!;
        public string Image { get; set; } = null!;
        public decimal TicketPrice { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
    }
    public class CreateFestivalDto : FestivalDTO
    {
        public IFormFile? File { get; set; }
    }

    public class UpdateFestivalDto : CreateFestivalDto { }

    public class FestivalResponseDto : FestivalDTO
    {
        public int Id { get; set; }
        public List<string> PhotoUrls { get; set; } = new();
    }
}
