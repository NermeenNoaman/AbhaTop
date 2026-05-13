using AbhaTop.Domain.Models.Entities;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IEntityPhotoRepository : IGenericRepository<EntitiesPhoto>
    {
        Task<IEnumerable<EntitiesPhoto>> GetByEntityAsync(int entityId, EntityType entityType);
    }
}
