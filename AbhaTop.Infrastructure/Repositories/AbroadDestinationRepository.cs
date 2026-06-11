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
    public class AbroadDestinationRepository : GenericRepository<AbroadDestination>, IAbroadDestinationRepository
    {
        private readonly ApplicationDbContext _context;

        public AbroadDestinationRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }

        public async Task<PagedResult<AbroadDestination>> GetAllAsync(DestinationQueryParameters parameters)
        {
            var query = _context.AbroadDestinations
                .Where(d => !d.isDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower().Trim();
                query = query.Where(d =>
                    d.TitleEn.ToLower().Contains(term) ||
                    d.TitleAr.ToLower().Contains(term) ||
                    d.LocationAr.ToLower().Contains(term) ||
                    d.LocationEn.ToLower().Contains(term) ||
                    (d.ActivitiesAr != null && d.ActivitiesAr.ToLower().Contains(term)) ||
                    (d.ActivitiesEn != null && d.ActivitiesEn.ToLower().Contains(term))
                );
            }

            // Price Filter
            if (parameters.MinPrice.HasValue)
                query = query.Where(d => d.price >= parameters.MinPrice.Value);

            if (parameters.MaxPrice.HasValue)
                query = query.Where(d => d.price <= parameters.MaxPrice.Value);

            // Sort
            query = parameters.SortBy switch
            {
                "price_desc" => query.OrderByDescending(d => d.price),
                "price_asc" => query.OrderBy(d => d.price),
                _ => query.OrderBy(d => d.id)
            };

            var totalCount = await query.CountAsync();

            var data = await query
                .Select(d => new AbroadDestination
                {
                    id = d.id,
                    price = d.price,
                    DurationInDays = d.DurationInDays,
                    isDeleted = d.isDeleted,
                    TitleAr = d.TitleAr ?? "",
                    TitleEn = d.TitleEn ?? "",
                    LocationAr = d.LocationAr ?? "",
                    LocationEn = d.LocationEn ?? "",
                    DescriptionAr = d.DescriptionAr ?? "",
                    DescriptionEn = d.DescriptionEn ?? "",
                    MainPhoto = d.MainPhoto ?? "",
                    ActivitiesAr = d.ActivitiesAr ?? "",
                    ActivitiesEn = d.ActivitiesEn ?? ""
                })
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize) 
                .ToListAsync();

            return new PagedResult<AbroadDestination>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }

        public async Task<AbroadDestination?> GetByIdAsync(int id)
        {
            return await _context.AbroadDestinations
                .FirstOrDefaultAsync(d => d.id == id && !d.isDeleted);
        }
    }
}
