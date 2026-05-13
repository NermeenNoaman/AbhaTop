using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Repositories
{
    public class EquipmentRepository : GenericRepository<Equipment>, IEquipmentRepository
    {
        private readonly ApplicationDbContext _context;


        public EquipmentRepository(ApplicationDbContext context) : base(context) {
            _context = context;
        }
        public async Task<PagedResult<Equipment>> GetAllAsync(EquipmentQueryParameters parameters)
        {
            var query = _context.Equipments
                .Where(e => !e.IsDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower();
                query = query.Where(e =>
                    e.TitleEn.ToLower().Contains(term) ||
                    e.TitleAr.ToLower().Contains(term));
            }

            // Price Filter
            if (parameters.MinDailyRate.HasValue)
                query = query.Where(e => e.DailyRate >= parameters.MinDailyRate.Value);

            if (parameters.MaxDailyRate.HasValue)
                query = query.Where(e => e.DailyRate <= parameters.MaxDailyRate.Value);

            // Active Filter
            if (parameters.IsActive.HasValue)
                query = query.Where(e => e.IsActive == parameters.IsActive.Value);

            // Pagination
            var totalCount = await query.CountAsync();
            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Equipment>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }

    }
}
