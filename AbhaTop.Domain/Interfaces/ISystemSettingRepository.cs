using AbhaTop.Infrastructure.Data;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface ISystemSettingRepository
    {
        Task<SystemSetting> GetSettingsAsync(); 
        Task UpdateSettingsAsync(SystemSetting settings);
    }
}