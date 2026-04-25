using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class HeritageStayDTO
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public string MainImage { get; set; } = null!;
        public decimal PricePerNight { get; set; }
        public bool IsAvailable { get; set; }
        public int MaxGuests { get; set; }
    }

    // ── Create ──────────────────────────────────────────
    public class CreateHeritageStayDto : HeritageStayDTO { }

    // ── Update ──────────────────────────────────────────
    public class UpdateHeritageStayDto : HeritageStayDTO { }

    // ── Response ────────────────────────────────────────
    public class HeritageStayResponseDto : HeritageStayDTO
    {
        public int Id { get; set; }
        public List<string> PhotoUrls { get; set; } = new();
    }
}
