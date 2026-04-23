using AbhaTop.Domain.Models.Entities;

using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface ISystemSettingRepository
    {
        Task<SystemSetting> GetSettingsAsync(); 
        Task UpdateSettingsAsync(SystemSetting settings);
    }
}