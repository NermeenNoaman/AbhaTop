namespace AbhaTop.Application.DTOs
{
    public class DestinationDTO
    {
        public int Id { get; set; }
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public string MainPhoto { get; set; } = null!;
        public decimal Price { get; set; }
    }
}