using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;

public class HeritageStayDTO
{
    public string TitleAr { get; set; } = null!;
    public string TitleEn { get; set; } = null!;
    public string LocationAr { get; set; } = null!;
    public string LocationEn { get; set; } = null!;
    public string DescriptionAr { get; set; } = null!;
    public string DescriptionEn { get; set; } = null!;
    
    public decimal PricePerNight { get; set; }
    public int MaxGuests { get; set; }
}

public class CreateHeritageStayDto : HeritageStayDTO
{
    [Required(ErrorMessage = "Main photo is required.")]
    public IFormFile PhotoFile { get; set; } = null!;
}

public class UpdateHeritageStayDto : HeritageStayDTO
{
    public IFormFile? PhotoFile { get; set; } // اختياري في Update
}

public class HeritageStayResponseDto : HeritageStayDTO
{
    public int Id { get; set; }
    public string MainImage { get; set; } = null!;
    public List<string> PhotoUrls { get; set; } = new();
}