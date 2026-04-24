using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IHeritageStayRepository: IGenericRepository<HeritageStay>
    {
        Task<(IEnumerable<HeritageStay> Data, int TotalCount)> GetAllWithPhotosAsync(
        HeritageStayQueryParameters parameters);
        Task<HeritageStay?> GetByIdWithPhotosAsync(int id);
    }
}
