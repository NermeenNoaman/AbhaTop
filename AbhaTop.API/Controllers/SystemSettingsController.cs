using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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

        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateSettings([FromForm] SystemSettingDto dto)
        {
            var settings = await _settingsRepo.GetSettingsAsync() ?? new SystemSetting();

            string oldMediaUrl = settings.StartScreen;

            settings.CommissionRate = dto.CommissionRate;
            settings.VatPercentage = dto.VatPercentage;

            if (dto.File != null)
            {
                // 🎯 مسح ميديا الشاشة الترحيبية القديمة فوراً من مكانها الصح لتوفير التكلفة
                if (!string.IsNullOrEmpty(oldMediaUrl))
                {
                    if (oldMediaUrl.Contains("cloudinary.com"))
                        await _fileUploadService.DeleteVideoAsync(oldMediaUrl);
                    else
                        await _fileUploadService.DeleteImageAsync(oldMediaUrl);
                }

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
                settings.StartScreen = oldMediaUrl; // حماية المسار القديم من الضياع لو مفيش تعديل ملف
            }

            await _settingsRepo.UpdateSettingsAsync(settings);
            return Ok(new { Message = "Settings saved successfully and old media cleared", Data = settings });
        }
    }
}