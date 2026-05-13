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
    public class SouvenirRepository : GenericRepository<Souvenir>, ISouvenirRepository
    {
        private readonly ApplicationDbContext _context;
        public SouvenirRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<PagedResult<Souvenir>> GetAllAsync(SouvenirQueryParameters parameters)
        {
            var query = _context.Souvenirs
                .Where(s => !s.IsDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower();
                query = query.Where(s =>
                    s.TitleEn.ToLower().Contains(term) ||
                    s.TitleAr.ToLower().Contains(term));
            }

            // Price Filter
            if (parameters.MinPrice.HasValue)
                query = query.Where(s => s.Price >= parameters.MinPrice.Value);

            if (parameters.MaxPrice.HasValue)
                query = query.Where(s => s.Price <= parameters.MaxPrice.Value);

            // Type Filter
            if (!string.IsNullOrWhiteSpace(parameters.Type))
                query = query.Where(s => s.TypeEn == parameters.Type || s.TypeAr == parameters.Type);

            // Stock Filter
            if (parameters.InStock.HasValue && parameters.InStock.Value)
                query = query.Where(s => s.Stock > 0);

            // Sort
            query = parameters.SortBy switch
            {
                "price_asc" => query.OrderBy(s => s.Price),
                "price_desc" => query.OrderByDescending(s => s.Price),
                "newest" => query.OrderByDescending(s => s.Id),
                _ => query.OrderBy(s => s.Id)
            };

            // Pagination
            var totalCount = await query.CountAsync();
            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Souvenir>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }
    }
}
