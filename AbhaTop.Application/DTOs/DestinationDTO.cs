using Microsoft.AspNetCore.Http;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace AbhaTop.Application.DTOs
{
    public class DestinationDTO
    {
        [Required]
        public string TitleAr { get; set; } = null!;
        [Required]
        public string TitleEn { get; set; } = null!;
        [Required]
        public string LocationAr { get; set; } = null!;
        [Required]
        public string LocationEn { get; set; } = null!;
        [Required]
        public string DescriptionAr { get; set; } = null!;
        [Required]
        public string DescriptionEn { get; set; } = null!;
        [Required]
        public decimal Price { get; set; }
        public int? DurationInDays { get; set; }

        // لاستقبال قائمة الأنشطة المختارة كـ مصفوفة من الفرونت إند
        public List<string> Activities { get; set; } = new();
    }

    public class CreateDestinationDto : DestinationDTO
    {
        [Required(ErrorMessage = "Main photo is required.")]
        public IFormFile PhotoFile { get; set; } = null!;
    }

    public class UpdateDestinationDto : DestinationDTO
    {
        public IFormFile? PhotoFile { get; set; }
    }

    public class DestinationResponseDto
    {
        public int Id { get; set; }
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public decimal Price { get; set; }
        public int? DurationInDays { get; set; }
        public string? MainPhoto { get; set; } = null!;
        public int GuideId { get; set; }

        // 🎯 التعديل السحري: إضافة الحقلين معاً لدعم التبديل اللغوي الفوري
        public string GuideNameAr { get; set; } = string.Empty;
        public string GuideNameEn { get; set; } = string.Empty;

        public string? GuidePhoto { get; set; }

        public List<string> Activities { get; set; } = new();

        public List<PhotoResponseDto> MediaGallery { get; set; } = new();
    }
}