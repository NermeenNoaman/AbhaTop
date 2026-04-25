using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.QueryParameters
{
    public class TransportationQueryParameters : BaseQueryParameters
    {
        public bool? IsWithDriver { get; set; }
        public bool? IsAvailable { get; set; }
        public short? MinCapacity { get; set; }
        public string? VehicleType { get; set; }
    }
}
