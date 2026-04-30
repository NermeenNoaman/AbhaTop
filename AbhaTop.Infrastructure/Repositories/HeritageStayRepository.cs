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

        public HeritageStayRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<HeritageStay> Data, int TotalCount)> GetAllWithPhotosAsync(
            HeritageStayQueryParameters parameters)
        {
            var query = _context.HeritageStays
                .Include(h => h.EntitiesPhotos).Where(h => !h.IsDeleted)
                .AsQueryable();

            // ── Search ──────────────────────────────────
            if (!string.IsNullOrEmpty(parameters.SearchTerm))
                query = query.Where(h => parameters.Lang == "en"
                    ?h.TitleEn.Contains(parameters.SearchTerm)
                    :h.TitleAr.Contains(parameters.SearchTerm));

            // ── Location Filter ─────────────────────────
            if (!string.IsNullOrEmpty(parameters.Location))
                query = query.Where(h =>
                    h.LocationEn.Contains(parameters.Location) ||
                    h.LocationAr.Contains(parameters.Location));

            // ── Price Filter ────────────────────────────
            if (parameters.MinPrice.HasValue)
                query = query.Where(h => h.PricePerNight >= parameters.MinPrice);

            if (parameters.MaxPrice.HasValue)
                query = query.Where(h => h.PricePerNight <= parameters.MaxPrice);

            // ── IsAvailable Filter ──────────────────────
            if (parameters.IsAvailable.HasValue)
                query = query.Where(h => h.IsAvailable == parameters.IsAvailable);

            // ── MinGuests Filter ────────────────────────
            if (parameters.MinGuests.HasValue)
                query = query.Where(h => h.MaxGuests >= parameters.MinGuests);

            // ── Sorting ─────────────────────────────────
            query = parameters.SortBy?.ToLower() switch
            {
                "price_asc" => query.OrderBy(h => h.PricePerNight),
                "price_desc" => query.OrderByDescending(h => h.PricePerNight),
                "guests_asc" => query.OrderBy(h => h.MaxGuests),
                "guests_desc" => query.OrderByDescending(h => h.MaxGuests),
                "title_asc" => parameters.Lang == "en"
                    ? query.OrderBy(h => h.TitleEn)
                    : query.OrderBy(h => h.TitleAr),
                "title_desc" => parameters.Lang == "en"
                    ? query.OrderByDescending(h => h.TitleEn)
                    : query.OrderByDescending(h => h.TitleAr),
                _ => query.OrderBy(h => h.TitleEn)
            };

            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return (data, totalCount);
        }

        public async Task<HeritageStay?> GetByIdWithPhotosAsync(int id)
        {
            return await _context.HeritageStays
                .Include(h => h.EntitiesPhotos)
                .FirstOrDefaultAsync(h => h.Id == id);
        }
    }
}
