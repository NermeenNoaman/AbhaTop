using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    namespace AbhaTop.Application.DTOs
    {
        public class SouvenirDTO
        {
            public int Id { get; set; }
            public string TitleAr { get; set; } = null!;
            public string TitleEn { get; set; } = null!;
            public string? DescriptionAr { get; set; }
            public string? DescriptionEn { get; set; }
            public decimal Price { get; set; }
            public int Stock { get; set; }
            public string? MainImage { get; set; }
            public string TypeAr { get; set; } = null!;
            public string TypeEn { get; set; } = null!;
            public short? Rating { get; set; }
        }
    }
}
