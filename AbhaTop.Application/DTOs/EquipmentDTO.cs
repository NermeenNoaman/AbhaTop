using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class EquipmentDTO
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string ShortDescriptionAr { get; set; } = null!;
        public string? ShortDescriptionEn { get; set; }
        public string? UsingTypeAr { get; set; }
        public string? UsingTypeEn { get; set; }
        public string? MainImage { get; set; }
        public decimal? HourlyRate { get; set; }
        public decimal? DailyRate { get; set; }
        public decimal InsuranceAmount { get; set; }
        public bool IsActive { get; set; }
    }

    // ── Create ──────────────────────────────────────────
    public class CreateEquipmentDto : EquipmentDTO {
        public IFormFile? PhotoFile { get; set; }
    }

    // ── Update ──────────────────────────────────────────
    public class UpdateEquipmentDto : CreateEquipmentDto { }

    // ── Response ────────────────────────────────────────
    public class EquipmentResponseDto : EquipmentDTO
    {
        public int Id { get; set; }
        public List<string> PhotoUrls { get; set; } = new();
    }
}
