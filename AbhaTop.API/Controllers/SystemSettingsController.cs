using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SystemSettingsController : ControllerBase
    {
        private readonly ISystemSettingRepository _settingsRepo;
        private readonly IFileUploadService _fileUploadService;

        public SystemSettingsController(ISystemSettingRepository settingsRepo, IFileUploadService fileUploadService)
        {
            _settingsRepo = settingsRepo;
            _fileUploadService = fileUploadService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<SystemSetting>> GetSettings()
        {
            var settings = await _settingsRepo.GetSettingsAsync();

            if (settings == null)
                return NotFound(new { Message = "No settings found. Please use PUT/Update to create the first record." });

            return Ok(settings);
        }

        // 🔄 UPDATE: تحديث الإعدادات وتنظيف ميديا الشاشة الترحيبية القديمة (فيديو أو صورة) بأمان
        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateSettings([FromForm] SystemSettingDto dto)
        {
            var settings = await _settingsRepo.GetSettingsAsync() ?? new SystemSetting();

            // 🎯 تأمين قفش رابط الميديا الحالي لمنع الـ NullReferenceException
            string oldMediaUrl = settings.StartScreen ?? "";

            settings.CommissionRate = dto.CommissionRate;
            settings.VatPercentage = dto.VatPercentage;

            if (dto.File != null)
            {
                // 💡 التعديل السحري: طرد ميديا الشاشة الترحيبية القديمة فوراً لو كانت مرفوعة أونلاين فعلياً
                if (!string.IsNullOrEmpty(oldMediaUrl) && oldMediaUrl.Contains("cloudinary.com"))
                {
                    // فحص ذكي ونظيف لنوع المسار لاستدعاء دالة الحذف المظبوطة بدون خلط
                    if (oldMediaUrl.Contains("/video/") || oldMediaUrl.Contains("AbhaTop_Videos"))
                        await _fileUploadService.DeleteVideoAsync(oldMediaUrl);
                    else
                        await _fileUploadService.DeleteImageAsync(oldMediaUrl);
                }

                // رفع الملف الجديد مع تحديد نوعه (فيديو ترويجي أو صورة)
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    settings.StartScreen = await _fileUploadService.UploadVideoAsync(dto.File);
                }
                else
                {
                    settings.StartScreen = await _fileUploadService.UploadImageAsync(dto.File);
                }
            }
            else
            {
                // إذا لم يتم رفع ملف جديد، نحتفظ بالرابط الحالي كما هو دون تغيير
                settings.StartScreen = oldMediaUrl;
            }

            await _settingsRepo.UpdateSettingsAsync(settings);
            return Ok(new { Message = "Settings saved successfully and old media cleared", Data = settings });
        }
    }
}