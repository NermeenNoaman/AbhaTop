using Microsoft.AspNetCore.Http;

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

        // رجعي دي هنا عشان الـ Response يعرف يرجعها للفرونت إند
        public string? Image { get; set; }

        public decimal TicketPrice { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
    }

    public class CreateFestivalDto : FestivalDTO
    {
        // هنا بنعمل Ignore عشان المستخدم ميملاهاش في الـ Swagger وقت الكريت
        [System.Text.Json.Serialization.JsonIgnore]
        public new string? Image { get; set; }

        public IFormFile? File { get; set; }
    }

    public class UpdateFestivalDto : CreateFestivalDto { }

    public class FestivalResponseDto : FestivalDTO
    {
        public int Id { get; set; }
        public List<string> PhotoUrls { get; set; } = new();
    }
}