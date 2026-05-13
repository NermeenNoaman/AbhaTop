using AbhaTop.Domain.QueryParameters;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Domain.Interfaces
{
    public interface IGenericRepository<T> where T : class
    {
        Task<T?> GetByIdAsync(int id);
        Task<PagedResult<T>> GetAllAsync(BaseQueryParameters parameters);
        Task AddAsync(T entity);
        void Update(T entity);
        void Delete(T entity);
    }
}
