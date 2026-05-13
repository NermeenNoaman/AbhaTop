using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Org.BouncyCastle.Asn1;
using System.Diagnostics.Metrics;

namespace AbhaTop.Infrastructure.Repositories
{
    public class GenericRepository<T> : IGenericRepository<T> where T : class
    {
        private readonly ApplicationDbContext _context;
        protected readonly DbSet<T> _dbSet;
        public GenericRepository(ApplicationDbContext context)
        {
            _context = context;
            _dbSet = context.Set<T>();
        }

        public virtual async Task<PagedResult<T>> GetAllAsync(BaseQueryParameters parameters)
        {
            var query = _dbSet.AsQueryable();

            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<T>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }
        public async Task<T?> GetByIdAsync(int id) => await _dbSet.FindAsync(id);

        public async Task AddAsync(T entity)
        {
            await _dbSet.AddAsync(entity);
            await _context.SaveChangesAsync(); // This line ensures data is saved to SQL
        }

        public void Update(T entity)
        {
            _dbSet.Update(entity);
            _context.SaveChanges(); // Persist changes after update
        }

        public void Delete(T entity)
        {
            _dbSet.Remove(entity);
            _context.SaveChanges(); // Persist changes after delete
        }
    }
}