using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;

namespace AbhaTop.Application.DTOs
{
    public class GuideCreateDTO
    {
        public string? NameAr { get; set; } = null!;
        public string? NameEn { get; set; } = null!;
        public string? BioAr { get; set; } = null!;
        public string? BioEn { get; set; } = null!;

        public string? Tourismlicense { get; set; } = null!; 
        public string? IDnumber { get; set; } = null!; 

        public IFormFile? ProfilePhoto { get; set; } = null!;
        public IFormFile? TourismlicensePDF { get; set; } = null!;

        public List<string>? LanguagesAr { get; set; } = new();
        public List<string>? LanguagesEn { get; set; } = new();
        public List<string>? CoverageAreaAr { get; set; } = new();
        public List<string>? CoverageAreaEn { get; set; } = new();
        public List<string>? SpecializationsAr { get; set; } = new();
        public List<string>? SpecializationsEn { get; set; } = new();
    }
}