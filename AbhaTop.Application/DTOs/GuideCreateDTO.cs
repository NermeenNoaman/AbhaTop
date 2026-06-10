using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;

namespace AbhaTop.Application.DTOs
{
    public class GuideCreateDTO
    {
        public string? NameAr { get; set; }
        public string? NameEn { get; set; }
        public string? BioAr { get; set; }
        public string? BioEn { get; set; }

        public string? Tourismlicense { get; set; }
        public string? IDnumber { get; set; }

        public IFormFile? ProfilePhoto { get; set; }
        public IFormFile? TourismlicensePDF { get; set; }

        public List<string>? LanguagesAr { get; set; } = new();
        public List<string>? LanguagesEn { get; set; } = new();
        public List<string>? CoverageAreaAr { get; set; } = new();
        public List<string>? CoverageAreaEn { get; set; } = new();
        public List<string>? SpecializationsAr { get; set; } = new();
        public List<string>? SpecializationsEn { get; set; } = new();
    }
}