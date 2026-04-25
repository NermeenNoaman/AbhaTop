using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Sockets;
using System.Reflection.Emit;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface ITransportationRepository: IGenericRepository<Transportation>
    {
        Task<(IEnumerable<Transportation> Data, int TotalCount)> GetAllAsync(
        TransportationQueryParameters parameters);


    }
}
