using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class SystemSetting
{
    public int Id { get; set; }

    public decimal CommissionRate { get; set; }

    public string StartScreen { get; set; } = null!;

    public decimal VatPercentage { get; set; }
}
