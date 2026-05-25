using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;

namespace AbhaTop.Application.DTOs
{
    public class HeritageStayDto
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public decimal PricePerNight { get; set; }

        public int MaxGuests { get; set; }
    }

    public class CreateHeritageStayDto : HeritageStayDto
    {
        public IFormFile PhotoFile { get; set; } = null!;
    }

    public class UpdateHeritageStayDto : HeritageStayDto
    {
        public IFormFile? PhotoFile { get; set; }
    }

    public class HeritageStayResponseDto : HeritageStayDto
    {
        public int Id { get; set; }
        public string MainImage { get; set; } = null!;
        public bool IsDeleted { get; set; }

        public List<PhotoResponseDto> MediaGallery { get; set; } = new();
    }
}