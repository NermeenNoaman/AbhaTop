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
        public TransportationRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<(IEnumerable<Transportation> Data, int TotalCount)> GetAllAsync(TransportationQueryParameters parameters)
        {
            var query = _context.Transportations
            .Where(t => !t.IsDeleted)
            .AsQueryable();

            // ── Search ──────────────────────────────────
            if (!string.IsNullOrEmpty(parameters.SearchTerm))
                query = query.Where(t => parameters.Lang == "en"
                    ? t.TitleEn.Contains(parameters.SearchTerm)
                    : t.TitleAr.Contains(parameters.SearchTerm));

            // ── Vehicle Type Filter ─────────────────────
            if (!string.IsNullOrEmpty(parameters.VehicleType))
                query = query.Where(t => parameters.Lang == "en"
                    ?t.VehcleTypeEn!.Contains(parameters.VehicleType) 
                    :t.VehcleTypeAr!.Contains(parameters.VehicleType));

            // ── IsWithDriver Filter ─────────────────────
            if (parameters.IsWithDriver.HasValue)
                query = query.Where(t => t.IsWithDriver == parameters.IsWithDriver);

            // ── IsAvailable Filter ──────────────────────
            if (parameters.IsAvailable.HasValue)
                query = query.Where(t => t.IsAvailable == parameters.IsAvailable);

            // ── Capacity Filter ─────────────────────────
            if (parameters.MinCapacity.HasValue)
                query = query.Where(t => t.Capacity >= parameters.MinCapacity);

            // ── Sorting ─────────────────────────────────
            query = parameters.SortBy?.ToLower() switch
            {
                "capacity_asc" => query.OrderBy(t => t.Capacity),
                "capacity_desc" => query.OrderByDescending(t => t.Capacity),
                "title_asc" => parameters.Lang == "en"
                    ? query.OrderBy(t => t.TitleEn)
                    : query.OrderBy(t => t.TitleAr),
                "title_desc" => parameters.Lang == "en"
                    ? query.OrderByDescending(t => t.TitleEn)
                    : query.OrderByDescending(t => t.TitleAr),
                _ => query.OrderBy(t => t.TitleEn)
            };

            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return (data, totalCount);
        }
    }
}
