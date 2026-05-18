using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.Models.Entities;

namespace AbhaTop.Domain.Interfaces
{
    public interface ITourPhotoRepository
    {
        Task<IEnumerable<TourPhoto>> GetByGuideIdAsync(int guideId);
        Task<TourPhoto?> GetByIdAsync(int id);
        Task AddAsync(TourPhoto tourPhoto);
        void Update(TourPhoto tourPhoto);
        void Delete(TourPhoto tourPhoto);
    }
}
