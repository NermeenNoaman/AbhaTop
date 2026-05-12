using Microsoft.AspNetCore.Http;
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

        public string? MainImage { get; set; }

        public bool IsWithDriver { get; set; }
        public string? VehcleTypeEn { get; set; }
        public bool IsAvailable { get; set; }
        public bool IsDeleted { get; set; }
        public string TitleAr { get; set; } = null!;
        public string? VehcleTypeAr { get; set; }
    }

    public class CreateTransportationDTO : TransportationDTO
    {
        // الزرار اللي هيظهر للمسؤول عشان يرفع الصورة
        public IFormFile? File { get; set; }
    }

    public class UpdateTransportationDTO : CreateTransportationDTO { }

    public class TransportationResponseDTO : TransportationDTO
    {
        public int Id { get; set; }
    }
}
