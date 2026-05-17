using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models; 
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;

namespace AbhaTop.Infrastructure.Services
{
    public class FileUploadService : IFileUploadService
    {
        private readonly Cloudinary _cloudinary;
        private readonly IWebHostEnvironment _environment;

        public FileUploadService(IOptions<CloudinarySettings> config, IWebHostEnvironment environment)
        {
            var acc = new Account(config.Value.CloudName, config.Value.ApiKey, config.Value.ApiSecret);
            _cloudinary = new Cloudinary(acc);
            _environment = environment;
        }

        // ميثود رفع الصور (للسيرفر المحلي)
        public async Task<string> UploadImageAsync(IFormFile file)
        {
            if (file == null || file.Length == 0) return null;

            var uploadsPath = Path.Combine(_environment.WebRootPath, "uploads");
            if (!Directory.Exists(uploadsPath)) Directory.CreateDirectory(uploadsPath);

            var fileName = Guid.NewGuid().ToString() + Path.GetExtension(file.FileName);
            var filePath = Path.Combine(uploadsPath, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return $"/uploads/{fileName}"; // بنرجع المسار النسبي عشان يتخزن في الداتابيز
        }

        // ميثود رفع الفيديوهات (لـ Cloudinary)
        public async Task<string> UploadVideoAsync(IFormFile file)
        {
            if (file == null || file.Length == 0) return null;

            var uploadResult = new VideoUploadResult();

            using (var stream = file.OpenReadStream())
            {
                var uploadParams = new VideoUploadParams()
                {
                    File = new FileDescription(file.FileName, stream),
                    Folder = "AbhaTop_Videos" // اسم الفولدر اللي هيتعمل في Cloudinary
                };

                uploadResult = await _cloudinary.UploadAsync(uploadParams);
            }

            if (uploadResult.Error != null)
                throw new Exception(uploadResult.Error.Message);

            return uploadResult.SecureUrl.ToString(); // بنرجع اللينك المباشر للفيديو
        }

        // ✅ مسح صورة من wwwroot
        public Task DeleteImageAsync(string filePath)
        {
            if (string.IsNullOrEmpty(filePath)) return Task.CompletedTask;

            var fullPath = Path.Combine(_environment.WebRootPath, filePath.TrimStart('/'));
            if (File.Exists(fullPath))
                File.Delete(fullPath);

            return Task.CompletedTask;
        }

        // ✅ مسح فيديو من Cloudinary
        public async Task DeleteVideoAsync(string cloudinaryUrl)
        {
            if (string.IsNullOrEmpty(cloudinaryUrl)) return;

            // بنستخرج الـ PublicId من الـ URL
            // مثال: https://res.cloudinary.com/cloud/video/upload/AbhaTop_Videos/abc123
            // PublicId = AbhaTop_Videos/abc123
            var uri = new Uri(cloudinaryUrl);
            var segments = uri.Segments;
            var uploadIndex = Array.IndexOf(segments, "upload/");
            var publicId = string.Join("", segments.Skip(uploadIndex + 1))
                                 .TrimEnd('/')
                                 .Replace(Path.GetExtension(cloudinaryUrl), "");

            var deleteParams = new DeletionParams(publicId)
            {
                ResourceType = ResourceType.Video
            };

            await _cloudinary.DestroyAsync(deleteParams);
        }
    }
}