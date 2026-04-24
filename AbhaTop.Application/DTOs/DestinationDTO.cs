
namespace AbhaTop.Application.DTOs

{
    public class DestinationDTO
    {
        public string TitleAr { get; set; } = null!;
        public string TitleEn { get; set; } = null!;
        public string LocationAr { get; set; } = null!;
        public string LocationEn { get; set; } = null!;
        public string DescriptionAr { get; set; } = null!;
        public string DescriptionEn { get; set; } = null!;
        public string MainPhoto { get; set; } = null!;
        public decimal Price { get; set; }
    }

    public class CreateDestinationDto : DestinationDTO { }

    public class UpdateDestinationDto : DestinationDTO { }

    // للرد — بيضيف Id والصور
    public class DestinationResponseDto : DestinationDTO
    {
        public int Id { get; set; }
        public List<string> PhotoUrls { get; set; } = new();
    }
}