using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IAbroadDestinationRepository : IGenericRepository<AbroadDestination>
    {
        Task<PagedResult<AbroadDestination>> GetAllAsync(DestinationQueryParameters parameters);
        Task<AbroadDestination?> GetByIdAsync(int id);
    }
}
