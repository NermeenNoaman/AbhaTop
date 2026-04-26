using Microsoft.AspNetCore.Mvc;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using Microsoft.AspNetCore.Authorization;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SystemSettingsController : ControllerBase
    {
        private readonly ISystemSettingRepository _settingsRepo;

        public SystemSettingsController(ISystemSettingRepository settingsRepo)
        {
            _settingsRepo = settingsRepo;
        }

        // GET: api/SystemSettings
        [HttpGet]
        [Authorize(Roles = "Admin")]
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
        public async Task<IActionResult> UpdateSettings([FromBody] SystemSetting settings)
        {
            // The repository will handle both Creation (if null) and Update
            await _settingsRepo.UpdateSettingsAsync(settings);

            return Ok(new { Message = "Settings saved successfully" });
        }
    }
}