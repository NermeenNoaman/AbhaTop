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
    public class HeritageStayRepository : GenericRepository<HeritageStay>, IHeritageStayRepository
    {
        private readonly ApplicationDbContext _context;

        public HeritageStayRepository(ApplicationDbContext context) : base(context) {
                _context = context;
        }

        public async Task<PagedResult<HeritageStay>> GetAllAsync(HeritageStayQueryParameters parameters)
        {
            var query = _context.HeritageStays
                .Where(h => !h.IsDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower();
                query = query.Where(h =>
                    h.TitleEn.ToLower().Contains(term) ||
                    h.TitleAr.ToLower().Contains(term));
            }

            // Price Filter
            if (parameters.MinPricePerNight.HasValue)
                query = query.Where(h => h.PricePerNight >= parameters.MinPricePerNight.Value);

            if (parameters.MaxPricePerNight.HasValue)
                query = query.Where(h => h.PricePerNight <= parameters.MaxPricePerNight.Value);

            // Guests Filter
            if (parameters.Guests.HasValue)
                query = query.Where(h => h.MaxGuests >= parameters.Guests.Value);

            // Availability Filter
            if (parameters.IsAvailable.HasValue)
                query = query.Where(h => h.IsAvailable == parameters.IsAvailable.Value);

            // Pagination
            var totalCount = await query.CountAsync();
            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<HeritageStay>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }

        
        
    }
}
