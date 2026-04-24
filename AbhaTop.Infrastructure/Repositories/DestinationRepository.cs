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
    public class DestinationRepository : GenericRepository<Destination>,IDestinationRepository
    {
        private readonly ApplicationDbContext _context;
        public DestinationRepository(ApplicationDbContext context) : base(context)
        {
            _context = context;
        }


        public async Task<(IEnumerable<Destination> Data, int TotalCount)> GetAllWithPhotosAsync(DestinationQueryParameters parameters)
        {
            var query = _context.Destinations.Include(d => d.EntitiesPhotos).Where(d => !d.IsDeleted).AsQueryable();
            
            if (!string.IsNullOrEmpty(parameters.SearchTerm))
            {
                query = query.Where(d =>
                        parameters.Lang == "en"
                            ? d.TitleEn.Contains(parameters.SearchTerm)
                            : d.TitleAr.Contains(parameters.SearchTerm));
            }


            if (!string.IsNullOrEmpty(parameters.Location))
            {
                query = query.Where(d => d.LocationAr.Contains(parameters.Location) || d.LocationEn.Contains(parameters.Location));
            }
            
            
            if (parameters.MinPrice.HasValue)
            {
                query = query.Where(d => d.Price >= parameters.MinPrice.Value);
            }
            if (parameters.MaxPrice.HasValue)
            {
                query = query.Where(d => d.Price <= parameters.MaxPrice.Value);
            }
           
            query = parameters.SortBy?.ToLower() switch
            {
                "title_asc" => parameters.Lang == "en"
                    ? query.OrderBy(d => d.TitleEn)      // ✅ English
                    : query.OrderBy(d => d.TitleAr),      // ✅ Arabic

                "title_desc" => parameters.Lang == "en"
                    ? query.OrderByDescending(d => d.TitleEn)
                    : query.OrderByDescending(d => d.TitleAr),

                "price_asc" => query.OrderBy(d => d.Price),
                "newest" => query.OrderByDescending(d => d.Id),
                _ => parameters.Lang == "en"
                    ? query.OrderBy(d => d.TitleEn)
                    : query.OrderBy(d => d.TitleAr)
            };

            var totalCount = await query.CountAsync();


            var data = await query
            .Skip((parameters.PageNumber - 1) * parameters.PageSize)
            .Take(parameters.PageSize)
            .ToListAsync();


            return (data, totalCount);
           
        }

        

        public async Task<Destination?> GetByIdWithPhotosAsync(int id)
        {
            return await _context.Destinations
            .Include(d => d.EntitiesPhotos)
            .FirstOrDefaultAsync(d => d.Id == id && !d.IsDeleted);
        }
    }
}
