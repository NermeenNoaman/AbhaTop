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

        public EquipmentRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<Equipment> Data, int TotalCount)> GetAllWithPhotosAsync(
            EquipmentQueryParameters parameters)
        {
            var query = _context.Equipments
                .Include(e => e.EntitiesPhotos)
                .Where(e => !e.IsDeleted)
                .AsQueryable();

            // ── Search ──────────────────────────────────
            if (!string.IsNullOrEmpty(parameters.SearchTerm))
                query = query.Where(e => parameters.Lang == "en"
                    ? e.TitleEn.Contains(parameters.SearchTerm)
                    : e.TitleAr.Contains(parameters.SearchTerm));

            // ── UsingType Filter ────────────────────────
            if (!string.IsNullOrEmpty(parameters.UsingType))
                query = query.Where(e =>
                    e.UsingTypeEn!.Contains(parameters.UsingType) ||
                    e.UsingTypeAr!.Contains(parameters.UsingType));

            // ── IsActive Filter ─────────────────────────
            if (parameters.IsActive.HasValue)
                query = query.Where(e => e.IsActive == parameters.IsActive);

            // ── Rate Filters ────────────────────────────
            if (parameters.MaxHourlyRate.HasValue)
                query = query.Where(e => e.HourlyRate <= parameters.MaxHourlyRate);

            if (parameters.MaxDailyRate.HasValue)
                query = query.Where(e => e.DailyRate <= parameters.MaxDailyRate);

            // ── Sorting ─────────────────────────────────
            query = parameters.SortBy?.ToLower() switch
            {
                "hourly_asc" => query.OrderBy(e => e.HourlyRate),
                "hourly_desc" => query.OrderByDescending(e => e.HourlyRate),
                "daily_asc" => query.OrderBy(e => e.DailyRate),
                "daily_desc" => query.OrderByDescending(e => e.DailyRate),
                "title_asc" => parameters.Lang == "en"
                    ? query.OrderBy(e => e.TitleEn)
                    : query.OrderBy(e => e.TitleAr),
                "title_desc" => parameters.Lang == "en"
                    ? query.OrderByDescending(e => e.TitleEn)
                    : query.OrderByDescending(e => e.TitleAr),
                _ => query.OrderBy(e => e.TitleEn)
            };

            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return (data, totalCount);
        }

        public async Task<Equipment?> GetByIdWithPhotosAsync(int id)
        {
            return await _context.Equipments
                .Include(e => e.EntitiesPhotos)
                .FirstOrDefaultAsync(e => e.Id == id && !e.IsDeleted);
        }
    }
}
