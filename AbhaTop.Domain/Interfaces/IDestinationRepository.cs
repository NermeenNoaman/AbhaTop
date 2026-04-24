
using AbhaTop.Domain.Models.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IDestinationRepository:IGenericRepository<Destination>
    {
        Task<(IEnumerable<Destination> Data, int TotalCount)> GetAllWithPhotosAsync(
         QueryParameters.DestinationQueryParameters parameters);
        Task<Destination?> GetByIdWithPhotosAsync(int id);

    }
}
