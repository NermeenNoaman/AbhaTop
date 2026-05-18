using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace AbhaTop.Application.DTOs
{
    public class DestinationDTO
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public decimal Price { get; set; }
        public int? DurationInDays { get; set; }
    }

    public class CreateDestinationDto : DestinationDTO
    {
        // لاستقبال ملف الصورة من الـ Swagger/Frontend
        [Required(ErrorMessage = "Main photo is required.")]
        public IFormFile PhotoFile { get; set; } = null!;
    }

    public class UpdateDestinationDto : DestinationDTO
    {
        public IFormFile? PhotoFile { get; set; } // اختياري في Update
    } // يورث عشان يسمح بتغيير الصورة

    public class DestinationResponseDto : DestinationDTO
    {
        public int Id { get; set; }
        public string MainPhoto { get; set; } = null!;
        public int GuideId { get; set; } 
        public string GuideName { get; set; }
        public string GuidePhoto { get; set; }
        public List<string> PhotoUrls { get; set; } = new();
    }
}