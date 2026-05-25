using AbhaTop.Domain.QueryParameters;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Repositories
{
    public class DestinationRepository : GenericRepository<Destination>, IDestinationRepository
    {
        private readonly ApplicationDbContext _context;

        public DestinationRepository(ApplicationDbContext context)
        : base(context)
        {
            _context = context;
        }

        public async Task<PagedResult<Destination>> GetAllAsync(DestinationQueryParameters parameters)
        {
            var query = _context.Destinations.AsQueryable();

            // 🔥 تحديث لوجيك البحث والفلترة ليشمل الأنشطة واللوكيشن مع حماية كاملة ضد الـ Null
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower().Trim();

                query = query.Where(d =>
                    d.TitleEn.ToLower().Contains(term) ||
                    d.TitleAr.ToLower().Contains(term) ||
                    // الفلترة على المحافظة/الموقع
                    d.LocationAr.ToLower().Contains(term) ||
                    d.LocationEn.ToLower().Contains(term) ||
                    // الفلترة الذكية على الأنشطة (مع حماية الحقل لو نل في الداتابيز يرجع Zero Match بدون أيرور)
                    (d.Activities != null && d.Activities.ToLower().Contains(term))
                );
            }

            // Price Filter
            if (parameters.MinPrice.HasValue)
            {
                query = query.Where(d =>
                    d.Price >= parameters.MinPrice.Value);
            }

            if (parameters.MaxPrice.HasValue)
            {
                query = query.Where(d =>
                    d.Price <= parameters.MaxPrice.Value);
            }

            // Sort
            query = parameters.SortBy switch
            {
                "price_desc" => query.OrderByDescending(d => d.Price),
                "price_asc" => query.OrderBy(d => d.Price),
                _ => query.OrderBy(d => d.Id)
            };

            // Pagination
            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Destination>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }

        public async Task<Destination?> GetByIdAsyncWithGuide(int id)
        {
            return await _context.Destinations
                .Include(d => d.Guide)
                .FirstOrDefaultAsync(d => d.Id == id && !d.IsDeleted);
        }
    }
}