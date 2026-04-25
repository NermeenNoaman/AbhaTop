using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.QueryParameters
{
    public class EquipmentQueryParameters : BaseQueryParameters
    {
        public string? UsingType { get; set; }
        public bool? IsActive { get; set; }
        public decimal? MaxHourlyRate { get; set; }
        public decimal? MaxDailyRate { get; set; }
    }
}
