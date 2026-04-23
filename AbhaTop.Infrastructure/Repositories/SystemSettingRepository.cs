using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.Infrastructure.Repositories
{
    public class SystemSettingRepository : ISystemSettingRepository
    {
        private readonly ApplicationDbContext _context;

        public SystemSettingRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<SystemSetting> GetSettingsAsync()
        {
            // Retrieve the first settings record from the database
            return await _context.SystemSettings.FirstOrDefaultAsync();
        }

        public async Task UpdateSettingsAsync(SystemSetting settings)
        {
            // Check if any settings record already exists
            var existing = await _context.SystemSettings.FirstOrDefaultAsync();

            if (existing == null)
            {
                // If no settings exist, create a new record (Initial POST logic)
                await _context.SystemSettings.AddAsync(settings);
            }
            else
            {
                // If settings exist, update the existing record (PUT logic)
                existing.VatPercentage = settings.VatPercentage;
                existing.CommissionRate = settings.CommissionRate;
                existing.StartScreen = settings.StartScreen;
                _context.SystemSettings.Update(existing);
            }

            // Save changes to the database
            await _context.SaveChangesAsync();
        }
    }
}