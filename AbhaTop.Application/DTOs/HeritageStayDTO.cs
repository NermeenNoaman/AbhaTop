using Microsoft.AspNetCore.Http;

public class HeritageStayDTO
{
    public string TitleAr { get; set; } = null!;
    public string TitleEn { get; set; } = null!;
    public string LocationAr { get; set; } = null!;
    public string LocationEn { get; set; } = null!;
    public string DescriptionAr { get; set; } = null!;
    public string DescriptionEn { get; set; } = null!;
    public string? MainImage { get; set; }
    public decimal PricePerNight { get; set; }
    public int MaxGuests { get; set; }
}

public class CreateHeritageStayDto : HeritageStayDTO
{
    public IFormFile? File { get; set; }
}

public class UpdateHeritageStayDto : CreateHeritageStayDto { }

public class HeritageStayResponseDto : HeritageStayDTO
{
    public int Id { get; set; }
    public List<string> PhotoUrls { get; set; } = new();
}