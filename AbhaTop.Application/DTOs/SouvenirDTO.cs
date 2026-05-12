using Microsoft.AspNetCore.Http;

namespace AbhaTop.Application.DTOs
{
    public class SouvenirDTO
    {
        public int Id { get; set; }
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public decimal Price { get; set; }
        public int Stock { get; set; }

        public string? MainImage { get; set; }

        public string TypeAr { get; set; } = null!;
        public string TypeEn { get; set; } = null!;
        public short? Rating { get; set; }
    }

    public class CreateSouvenirDto : SouvenirDTO
    {
        // زر الرفع للمسؤول
        public IFormFile? File { get; set; }
    }

    public class UpdateSouvenirDto : CreateSouvenirDto { }
}