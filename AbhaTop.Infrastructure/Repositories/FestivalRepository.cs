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
    public class FestivalRepository : GenericRepository<Festival>, IFestivalRepository
    {
        private readonly ApplicationDbContext _context;
        public FestivalRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<PagedResult<Festival>> GetAllAsync(FestivalQueryParameters parameters)
        {
            var query = _context.Festivals
                .Where(f => !f.IsDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower();

                query = query.Where(f =>
                    f.TitleEn.ToLower().Contains(term) ||
                    f.TitleAr.ToLower().Contains(term));
            }

            // Price Filter
            if (parameters.MinTicketPrice.HasValue)
                query = query.Where(f => f.TicketPrice >= parameters.MinTicketPrice.Value);

            if (parameters.MaxTicketPrice.HasValue)
                query = query.Where(f => f.TicketPrice <= parameters.MaxTicketPrice.Value);

            // Date Filter
            if (parameters.StartDate.HasValue)
                query = query.Where(f => f.StartDate >= parameters.StartDate.Value);

            if (parameters.EndDate.HasValue)
                query = query.Where(f => f.EndDate <= parameters.EndDate.Value);

            // Pagination
            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Festival>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }

        
    }
}
