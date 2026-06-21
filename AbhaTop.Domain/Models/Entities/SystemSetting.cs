using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities
{
    public partial class SystemSetting
    {
        public int Id { get; set; }

        public decimal CommissionRate { get; set; }

        public string StartScreen { get; set; } = null!;

        public decimal VatPercentage { get; set; }

        public decimal GuideSubscriptionFee { get; set; } 
        public bool IsGuideSubscriptionRequired { get; set; } 
    }
}