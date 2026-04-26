using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SystemSettingsController : ControllerBase
    {
        private readonly ISystemSettingRepository _settingsRepo;
        private readonly IWebHostEnvironment _environment; // لإدارة رفع الملفات على السيرفر

        public SystemSettingsController(ISystemSettingRepository settingsRepo, IWebHostEnvironment environment)
        {
            _settingsRepo = settingsRepo;
            _environment = environment;
        }

        // 1. جلب الإعدادات (للسائح والزائر والكل)
        [AllowAnonymous]
        [HttpGet]
        public async Task<ActionResult<SystemSetting>> GetSettings()
        {
            var settings = await _settingsRepo.GetSettingsAsync();

            if (settings == null)
                return NotFound(new { Message = "System settings not initialized." });

            return Ok(settings);
        }

        // 2. تحديث واجهة البداية (رابط فيديو يوتيوب)
        [Authorize(Roles = "Admin")]
        [HttpPut("update-video-link")]
        public async Task<IActionResult> UpdateVideoLink([FromBody] string youtubeLink)
        {
            if (string.IsNullOrEmpty(youtubeLink))
                return BadRequest(new { Message = "الرابط لا يمكن أن يكون فارغاً" });

            var settings = await _settingsRepo.GetSettingsAsync();
            if (settings == null) return NotFound();

            settings.StartScreen = youtubeLink;
            await _settingsRepo.UpdateSettingsAsync(settings);

            return Ok(new { Message = "تم تحديث رابط الفيديو بنجاح" });
        }

        // 3. رفع صورة من الجهاز كواجهة بداية
        [Authorize(Roles = "Admin")]
        [HttpPost("upload-image")]
        public async Task<IActionResult> UploadStartImage(IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { Message = "يرجى اختيار صورة صحيحة" });

            // تحديد مسار حفظ الصور في السيرفر (wwwroot/uploads)
            string uploadsFolder = Path.Combine(_environment.WebRootPath, "uploads");
            if (!Directory.Exists(uploadsFolder)) Directory.CreateDirectory(uploadsFolder);

            string uniqueFileName = Guid.NewGuid().ToString() + "_" + file.FileName;
            string filePath = Path.Combine(uploadsFolder, uniqueFileName);

            using (var fileStream = new FileStream(filePath, FileMode.Create))
            {
                await fileStream.CopyToAsync(fileStream);
            }

            // مسار الصورة الذي سيخزن في الداتابيز
            string imagePath = "/uploads/" + uniqueFileName;

            var settings = await _settingsRepo.GetSettingsAsync();
            if (settings == null) return NotFound();

            settings.StartScreen = imagePath;
            await _settingsRepo.UpdateSettingsAsync(settings);

            return Ok(new { Message = "تم رفع الصورة وتحديث الواجهة بنجاح", Path = imagePath });
        }
    }
}