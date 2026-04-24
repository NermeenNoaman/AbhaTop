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


        public async Task<(IEnumerable<Festival> Data, int TotalCount)> GetAllWithPhotosAsync(FestivalQueryParameters parameters)
        {
            var query = _context.Festivals.Include(f => f.EntitiesPhotos).Where(f => !f.IsDeleted).AsQueryable();

            if (!string.IsNullOrEmpty(parameters.SearchTerm))
                query = query.Where(f => parameters.Lang == "en"
                            ? f.TitleEn.Contains(parameters.SearchTerm)
                            : f.TitleAr.Contains(parameters.SearchTerm));

            // ── Location Filter ─────────────────────────
            if (!string.IsNullOrEmpty(parameters.Location))
                query = query.Where(f =>
                    f.LocationEn.Contains(parameters.Location) ||
                    f.LocationAr.Contains(parameters.Location));

            // ── Price Filter ────────────────────────────
            if (parameters.MinPrice.HasValue)
                query = query.Where(f => f.TicketPrice >= parameters.MinPrice);

            if (parameters.MaxPrice.HasValue)
                query = query.Where(f => f.TicketPrice <= parameters.MaxPrice);

            // ── Date Filter ─────────────────────────────
            if (parameters.FromDate.HasValue)
                query = query.Where(f => f.StartDate >= parameters.FromDate);

            if (parameters.ToDate.HasValue)
                query = query.Where(f => f.EndDate <= parameters.ToDate);

            // ── Sorting ─────────────────────────────────
            query = parameters.SortBy?.ToLower() switch
            {
                "price_asc" => query.OrderBy(f => f.TicketPrice),
                "date_asc" => query.OrderBy(f => f.StartDate),
                "date_desc" => query.OrderByDescending(f => f.StartDate),
                "title_asc" => parameters.Lang == "en"
                    ? query.OrderBy(f => f.TitleEn)
                    : query.OrderBy(f => f.TitleAr),
                "title_desc" => parameters.Lang == "en"
                    ? query.OrderByDescending(f => f.TitleEn)
                    : query.OrderByDescending(f => f.TitleAr),
                _ => query.OrderBy(f => f.StartDate)
            };

            var totalCount = await query.CountAsync();

            var data = await query.Skip((parameters.PageNumber - 1) * parameters.PageSize).Take(parameters.PageSize).ToListAsync();

            return (data, totalCount);

        }

        public async Task<Festival?> GetByIdWithPhotosAsync(int id)
        {
            return await _context.Festivals
            .Include(f => f.EntitiesPhotos)
            .FirstOrDefaultAsync(f => f.Id == id && !f.IsDeleted);
        }
    }
}
