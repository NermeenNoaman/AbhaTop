using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;

namespace AbhaTop.Application.DTOs
{
    public class FestivalDto
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public string? AgeRange { get; set; } = null!;
        public decimal? TicketPrice { get; set; }
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public DateTime StartDate { get; set; }
        public DateTime EndDate { get; set; }
    }

    public class CreateFestivalDto : FestivalDto
    {
        public IFormFile? File { get; set; }
    }

    public class UpdateFestivalDto : FestivalDto
    {
        public IFormFile? File { get; set; }
    }

    public class FestivalResponseDto : FestivalDto
    {
        public int Id { get; set; }
        public string Image { get; set; } = null!;
        public bool IsDeleted { get; set; }

        // 🔥 الحقل الجديد اللي كان ناقص ومسبب الأيرور جوة الـ FestivalsController
        public List<PhotoResponseDto> MediaGallery { get; set; } = new();
    }
}