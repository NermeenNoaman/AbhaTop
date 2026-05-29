using AbhaTop.Application.DTOs.Dashboard;

public interface IDashboardService
{
    Task<object> GetAdminStatsAsync();
    Task<object> GetAdminChartsAsync();
    Task<object> GetAdminTopListingsAsync();
    Task<EmployeeDashboardDto> GetEmployeeDashboardAsync(int userId);
    Task<TourGuideDashboardDto> GetTourGuideDashboardAsync(int userId);
}