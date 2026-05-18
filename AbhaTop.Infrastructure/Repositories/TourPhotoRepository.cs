using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.Infrastructure.Repositories
{
    public class TourPhotoRepository : ITourPhotoRepository
    {
        private readonly ApplicationDbContext _context;

        public TourPhotoRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<TourPhoto>> GetByGuideIdAsync(int guideId)
        {
            // بنجيب الداتا اللي مش ممسوحة soft delete
            return await _context.TourPhotos
                .Where(tp => tp.GuideId == guideId && !tp.IsDeleted)
                .ToListAsync();
        }

        public async Task<TourPhoto?> GetByIdAsync(int id)
        {
            return await _context.TourPhotos.FirstOrDefaultAsync(tp => tp.Id == id && !tp.IsDeleted);
        }

        public async Task AddAsync(TourPhoto tourPhoto)
        {
            await _context.TourPhotos.AddAsync(tourPhoto);
            await _context.SaveChangesAsync();
        }

        public void Update(TourPhoto tourPhoto)
        {
            _context.TourPhotos.Update(tourPhoto);
            _context.SaveChanges();
        }

        public void Delete(TourPhoto tourPhoto)
        {
            // هنعمل مسح حقيقي هنا طالما ميديا عشان نشيلها من الهارد/الكلاود برضه
            _context.TourPhotos.Remove(tourPhoto);
            _context.SaveChanges();
        }
    }
}