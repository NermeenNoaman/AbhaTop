using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IEquipmentRepository: IGenericRepository<Equipment>
    {
        Task<(IEnumerable<Equipment> Data, int TotalCount)> GetAllWithPhotosAsync(
        EquipmentQueryParameters parameters);
        Task<Equipment?> GetByIdWithPhotosAsync(int id);
    }
}
