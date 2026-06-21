using Microsoft.AspNetCore.Http;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class SystemSettingDto
    {
        public decimal CommissionRate { get; set; }
        public decimal VatPercentage { get; set; }

        public decimal GuideSubscriptionFee { get; set; }
        public bool IsGuideSubscriptionRequired { get; set; }

        [System.Text.Json.Serialization.JsonIgnore]
        public string? StartScreen { get; set; }

        public IFormFile? File { get; set; }
    }
}