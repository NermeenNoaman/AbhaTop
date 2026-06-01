using AbhaTop.Application.DTOs.Dashboard;

namespace AbhaTop.Domain.Interfaces;

public interface IDashboardService
{
    // === الأدمن ===
    Task<object> GetAdminStatsAsync();
    Task<object> GetAdminChartsAsync();
    Task<object> GetAdminTopListingsAsync();

    Task<object> GetEmployeeStatsAsync();
    Task<object> GetEmployeeTopListingsAsync();

    // === المرشد السياحي ===
    Task<object> GetTourGuideStatsAsync(int userId);
    Task<object> GetTourGuideListingsAsync(int userId);
}