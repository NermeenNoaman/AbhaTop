using Microsoft.AspNetCore.Http;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IFileUploadService
    {
        Task<string> UploadImageAsync(IFormFile file);
        Task<string> UploadVideoAsync(IFormFile file);
        Task DeleteImageAsync(string filePath);      // ✅ جديدة
        Task DeleteVideoAsync(string cloudinaryUrl); // ✅ جديدة
    }
}