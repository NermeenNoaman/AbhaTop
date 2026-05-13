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
    public class TourPhotoRepository : GenericRepository<TourPhoto>, ITourPhotoRepository
    {
        private readonly ApplicationDbContext _context;

        public TourPhotoRepository(ApplicationDbContext context) : base(context)
            => _context = context;

        public async Task<IEnumerable<TourPhoto>> GetByGuideAsync(int guideId)
            => await _context.TourPhotos
                .Where(p => p.GuideId == guideId && !p.IsDeleted)
                .ToListAsync();

        
    }
}
