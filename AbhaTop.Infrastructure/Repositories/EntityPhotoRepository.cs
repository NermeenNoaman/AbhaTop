using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Repositories
{
    public class EntityPhotoRepository : GenericRepository<EntitiesPhoto>, IEntityPhotoRepository
    {
        private readonly ApplicationDbContext _context;

        public EntityPhotoRepository(ApplicationDbContext context) : base(context)
            => _context = context;

        public async Task<IEnumerable<EntitiesPhoto>> GetByEntityAsync(int entityId, EntityType entityType)
            => await _context.EntitiesPhotos
                .Where(p => p.EntityId == entityId
                         && p.EntityType == entityType
                         && !p.IsDeleted)
                .ToListAsync();
    }
}
