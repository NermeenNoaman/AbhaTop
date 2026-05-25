using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using AbhaTop.Application.DTOs.Dashboard;

namespace AbhaTop.API.DashboardService;

public interface IDashboardService
{
    Task<AdminDashboardDto> GetAdminDashboardAsync();
    Task<EmployeeDashboardDto> GetEmployeeDashboardAsync(int userId);
    Task<TourGuideDashboardDto> GetTourGuideDashboardAsync(int userId);
}