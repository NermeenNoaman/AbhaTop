using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class AbroadDestinationDTO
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
        public short? DurationInDays { get; set; }
        public List<string> ActivitiesAr { get; set; } = new();
        public List<string> ActivitiesEn { get; set; } = new();
    }

    public class CreateAbroadDestinationDto : AbroadDestinationDTO
    {
        [Required(ErrorMessage = "Main photo is required.")]
        public IFormFile PhotoFile { get; set; } = null!;
    }

    public class UpdateAbroadDestinationDto : AbroadDestinationDTO
    {
        public IFormFile? PhotoFile { get; set; }
    }

    public class AbroadDestinationResponseDto
    {
        public int Id { get; set; }
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public decimal Price { get; set; }
        public short? DurationInDays { get; set; }
        public string? MainPhoto { get; set; }
        public List<string> ActivitiesAr { get; set; } = new();
        public List<string> ActivitiesEn { get; set; } = new();
        public List<PhotoResponseDto> MediaGallery { get; set; } = new();
    }
}

