using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class TransportationDTO
    {
        public string TitleEn { get; set; } = null!;
        public short Capacity { get; set; }
        public string MainImage { get; set; } = null!;
        public bool IsWithDriver { get; set; }
        public string? VehcleTypeEn { get; set; }
        public bool IsAvailable { get; set; }
        public bool IsDeleted { get; set; }
        public string TitleAr { get; set; } = null!;
        public string? VehcleTypeAr { get; set; }
    }
    public class CreateTransportationDTO : TransportationDTO { }
    public class UpdateTransportationDTO : TransportationDTO { }
    public class TransportationResponseDTO : TransportationDTO
    {
        public int Id { get; set; }

    }
}
