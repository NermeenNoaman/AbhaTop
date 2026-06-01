using AbhaTop.Domain.Models.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class PhotoUploadDto
    {
        [FromForm(Name = "file")]
        public IFormFile File { get; set; } = null!;

        [MaxLength(50)]
        public string Title { get; set; } = string.Empty;

        [MaxLength(500)]
        public string? Description { get; set; }
    }
    public class PhotoResponseDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public string PhotoUrl { get; set; } = string.Empty;
        public string? Description { get; set; }
        public EntityType EntityType { get; set; }  
        public int EntityId { get; set; }           
    }

    public class TourPhotoResponseDto
    {
        public int Id { get; set; }
        public int GuideId { get; set; }
        public string MediaUrl { get; set; } = string.Empty;
        public string? Title { get; set; }
        public string? Description { get; set; }
        public MediaType MediaType { get; set; }
    }

    public class TourPhotoUploadDto
    {
        [Required]
        public IFormFile File { get; set; } = null!;

        [MaxLength(50)]
        public string? Title { get; set; }

        [MaxLength(500)]
        public string? Description { get; set; }
    }
}
