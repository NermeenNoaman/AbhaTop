using AbhaTop.Domain.Models.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface ITourPhotoRepository : IGenericRepository<TourPhoto>
    {
        Task<IEnumerable<TourPhoto>> GetByGuideAsync(int guideId);
    }
}
