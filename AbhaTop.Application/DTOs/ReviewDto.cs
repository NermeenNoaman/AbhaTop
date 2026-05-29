using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace AbhaTop.Application.DTOs
{
    public class ReviewCreateDto
    {
        // 🎯 الفيكس السحري اللي هيخلي الـ .NET يلقط المتغير الكاميل سمول من الفرونت إند فوراً
        [Required]
        [JsonPropertyName("bookingNumber")]
        public int BookingNumber { get; set; }

        [Required]
        [Range(1, 5)]
        [JsonPropertyName("rate")]
        public int Rate { get; set; } // تم تحويلها لـ int لأن تقييم النجوم أرقام صحيحة

        [Range(1, 5)]
        [JsonPropertyName("guideRate")]
        public int? GuideRate { get; set; } // تم تحويلها لـ int? nullable لتطابق واجهة الفرونت إند

        [JsonPropertyName("reviewText")]
        public string ReviewText { get; set; } = null!;

        // محتفظين بحقل التوكن كـ اختياري عشان ميعملش Validation Error لو متبعتش
        [JsonPropertyName("token")]
        public string? Token { get; set; }
    }

    public class ReviewResponseDto
    {
        public int Id { get; set; }
        public decimal Rate { get; set; }
        public decimal? GuideRate { get; set; }
        public string ReviewText { get; set; } = null!;
        public DateOnly CreatedAt { get; set; }
    }

    // ده بيرجعه لما السايح يفتح لينك التقييم
    public class ReviewInvitationDto
    {
        public int BookingNumber { get; set; }
        public string DestinationName { get; set; } = null!;
        public bool HasGuide { get; set; }
        public bool IsExpired { get; set; }
        public bool IsUsed { get; set; }
    }
}