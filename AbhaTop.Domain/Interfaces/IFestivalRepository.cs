using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IFestivalRepository : IGenericRepository<Festival>
    {
        Task<(IEnumerable<Festival> Data, int TotalCount)> GetAllWithPhotosAsync(
       FestivalQueryParameters parameters);
        Task<Festival?> GetByIdWithPhotosAsync(int id);
    }
}
