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

        // GET: api/SystemSettings
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<SystemSetting>> GetSettings()
        {
            // Call repository to get the settings record
            var settings = await _settingsRepo.GetSettingsAsync();

            if (settings == null)
                return NotFound(new { Message = "No settings found. Please use PUT/Update to create the first record." });

            return Ok(settings);
        }

        // PUT: api/SystemSettings
        [HttpPut]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> UpdateSettings([FromForm] SystemSettingDto dto)
        {
            // جلب الإعدادات الحالية أو إنشاء كائن جديد
            var settings = await _settingsRepo.GetSettingsAsync() ?? new SystemSetting();

            settings.CommissionRate = dto.CommissionRate;
            settings.VatPercentage = dto.VatPercentage;

            if (dto.File != null)
            {
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    // الرفع كفيديو على Cloudinary
                    settings.StartScreen = await _fileUploadService.UploadVideoAsync(dto.File);
                }
                else
                {
                    // الرفع كصورة على السيرفر المحلي
                    settings.StartScreen = await _fileUploadService.UploadImageAsync(dto.File);
                }
            }

            await _settingsRepo.UpdateSettingsAsync(settings);
            return Ok(new { Message = "Settings saved successfully", Data = settings });
        }
    }
}