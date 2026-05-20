using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs;

public class ReviewCreateDto
{
    public string Token { get; set; } = null!;
    public decimal Rate { get; set; }          // 1-5 تقييم المكان
    public decimal? GuideRate { get; set; }    // nullable
    public string ReviewText { get; set; } = null!;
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
