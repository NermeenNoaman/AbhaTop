using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Repositories
{
    public class TransportationRepository : GenericRepository<Transportation>, ITransportationRepository
    {
        public readonly ApplicationDbContext _context;
        public TransportationRepository(ApplicationDbContext context) : base(context) { 
            _context = context;
        }
        public async Task<PagedResult<Transportation>> GetAllAsync(TransportationQueryParameters parameters)
        {
            var query = _context.Transportations
                .Where(t => !t.IsDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower();
                query = query.Where(t =>
                    t.TitleEn.ToLower().Contains(term) ||
                    t.TitleAr.ToLower().Contains(term));
            }

            // Vehicle Type Filter
            if (!string.IsNullOrWhiteSpace(parameters.VehicleType))
                query = query.Where(t => t.VehcleTypeEn == parameters.VehicleType || t.VehcleTypeAr == parameters.VehicleType);

            // Capacity Filter
            if (parameters.Capacity.HasValue)
                query = query.Where(t => t.Capacity >= parameters.Capacity.Value);

            // Driver Filter
            if (parameters.IsWithDriver.HasValue)
                query = query.Where(t => t.IsWithDriver == parameters.IsWithDriver.Value);

            // Availability Filter
            if (parameters.IsAvailable.HasValue)
                query = query.Where(t => t.IsAvailable == parameters.IsAvailable.Value);

            // Pagination
            var totalCount = await query.CountAsync();
            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Transportation>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }
    }
}
