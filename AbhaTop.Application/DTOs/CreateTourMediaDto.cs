using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

namespace AbhaTop.Application.DTOs
{
    public class CreateTourMediaDto
    {
        [Required]
        public IFormFile File { get; set; } = null!; 

        public string? Title { get; set; }
        public string? Description { get; set; }
    }
}