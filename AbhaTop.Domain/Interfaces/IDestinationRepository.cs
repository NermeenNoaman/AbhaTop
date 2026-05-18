
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IDestinationRepository:IGenericRepository<Destination>
    {
        Task<PagedResult<Destination>> GetAllAsync(DestinationQueryParameters parameters);
        Task<Destination?> GetByIdAsyncWithGuide(int id);



    }
}
