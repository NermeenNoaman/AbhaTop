using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace AbhaTop.Application.DTOs
{
    public class TourMediaResponseDto
    {
        public int Id { get; set; }
        public int GuideId { get; set; }
        public string Photo { get; set; } = null!; // هيمثل الـ URL النهائي للملف
        public string? Title { get; set; }
        public string? Description { get; set; }
        public string MediaType { get; set; } // "Image" أو "Video"
    }
}