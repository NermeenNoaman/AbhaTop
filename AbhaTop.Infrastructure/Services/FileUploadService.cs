using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using CloudinaryDotNet;
using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using System;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Services
{
    public class FileUploadService : IFileUploadService
    {
        private readonly Cloudinary _cloudinary;

        public FileUploadService(IOptions<CloudinarySettings> config, IWebHostEnvironment environment)
        {
            var acc = new Account(config.Value.CloudName, config.Value.ApiKey, config.Value.ApiSecret);
            _cloudinary = new Cloudinary(acc);
        }

        // ✅ ميثود رفع الصور والوثائق (PDFs) مباشرة إلى Cloudinary بعد التعديل السحري لفك حجب الـ PDF
        public async Task<string> UploadImageAsync(IFormFile file)
        {
            if (file == null || file.Length == 0) return null;

            var contentType = file.ContentType.ToLower();

            // 💡 حماية الوثائق: لو الملف المرفوع PDF، بنحوله لـ RawParams مع فتح الوصول العام تماماً
            if (contentType.Contains("pdf") || file.FileName.EndsWith(".pdf"))
            {
                using var pdfStream = file.OpenReadStream();
                var rawParams = new RawUploadParams()
                {
                    File = new FileDescription(file.FileName, pdfStream),
                    Folder = "AbhaTop_Documents", // فولدر منفصل للمستندات والـ PDFs
                    Type = "upload",              // 🎯 تعديل حاسم: إجباري لفتح الوصول للملف علنياً وإنهاء الـ 401
                    AccessMode = "public"         // 🎯 تعديل حاسم: السماح للأدمن بتحميل الوثيقة فوراً من المتصفح
                };

                var pdfResult = await _cloudinary.UploadAsync(rawParams);
                if (pdfResult.Error != null) throw new Exception(pdfResult.Error.Message);
                return pdfResult.SecureUrl.ToString();
            }

            // رفع الصور الطبيعية بشكل افتراضي وآمن
            var uploadResult = new ImageUploadResult();
            using (var stream = file.OpenReadStream())
            {
                var uploadParams = new ImageUploadParams()
                {
                    File = new FileDescription(file.FileName, stream),
                    Folder = "AbhaTop_Images"
                };
                uploadResult = await _cloudinary.UploadAsync(uploadParams);
            }

            if (uploadResult.Error != null)
                throw new Exception(uploadResult.Error.Message);

            return uploadResult.SecureUrl.ToString();
        }

        // ✅ ميثود رفع الفيديوهات إلى Cloudinary
        public async Task<string> UploadVideoAsync(IFormFile file)
        {
            if (file == null || file.Length == 0) return null;

            var uploadResult = new VideoUploadResult();
            using (var stream = file.OpenReadStream())
            {
                var uploadParams = new VideoUploadParams()
                {
                    File = new FileDescription(file.FileName, stream),
                    Folder = "AbhaTop_Videos"
                };
                uploadResult = await _cloudinary.UploadAsync(uploadParams);
            }

            if (uploadResult.Error != null)
                throw new Exception(uploadResult.Error.Message);

            return uploadResult.SecureUrl.ToString();
        }

        // ✅ ميثود مسح الصور والوثائق الذكية من Cloudinary فوراً
        public async Task DeleteImageAsync(string cloudinaryUrl)
        {
            if (string.IsNullOrEmpty(cloudinaryUrl) || !cloudinaryUrl.Contains("cloudinary.com")) return;

            try
            {
                var publicId = ExtractPublicId(cloudinaryUrl);

                // جارد لتحديد نوع المصدر أثناء الحذف (لو وثيقة pdf تكون raw ولو صورة تكون image)
                var resourceType = cloudinaryUrl.Contains("/raw/") || cloudinaryUrl.Contains("AbhaTop_Documents")
                    ? ResourceType.Raw
                    : ResourceType.Image;

                var deleteParams = new DeletionParams(publicId)
                {
                    ResourceType = resourceType
                };

                await _cloudinary.DestroyAsync(deleteParams);
            }
            catch
            {
                // حماية الدالة من الانهيار في حالة الفشل أو مسح الصورة مسبقاً
            }
        }

        // ✅ ميثود مسح الفيديوهات من Cloudinary فوراً
        public async Task DeleteVideoAsync(string cloudinaryUrl)
        {
            if (string.IsNullOrEmpty(cloudinaryUrl) || !cloudinaryUrl.Contains("cloudinary.com")) return;

            try
            {
                var publicId = ExtractPublicId(cloudinaryUrl);
                var deleteParams = new DeletionParams(publicId)
                {
                    ResourceType = ResourceType.Video // 🎯 تم تعديل الحرف الكبير هنا بالملي
                };
                await _cloudinary.DestroyAsync(deleteParams);
            }
            catch { }
        }

        // 🎯 دالة مساعدة مطورة لاستخراج الـ PublicId الصافي (بدون الامتداد وبدون رقم الـ Version)
        private string ExtractPublicId(string url)
        {
            var uri = new Uri(url);
            var segments = uri.Segments;

            // تحديد بداية المسار بعد كلمة upload أو raw
            var uploadIndex = Array.IndexOf(segments, "upload/");
            if (uploadIndex == -1) uploadIndex = Array.IndexOf(segments, "raw/");

            // دمج الأجزاء المتبقية
            var remainingPath = string.Join("", segments.Skip(uploadIndex + 1)).TrimEnd('/');

            // 💡 تنظيف رقم الـ Version (مثل v1781191002/) لو وُجد في الرابط لضمان قبول كلاوديناري لعملية الحذف
            remainingPath = Regex.Replace(remainingPath, @"^v\d+/", "");

            // إزالة الامتداد النهائي للملف (مثل .jpg أو .pdf) لأن كلاوديناري يطلب الـ PublicId مجرداً
            var extension = Path.GetExtension(remainingPath);
            if (!string.IsNullOrEmpty(extension))
            {
                remainingPath = remainingPath.Replace(extension, "");
            }

            return remainingPath;
        }
    }
}