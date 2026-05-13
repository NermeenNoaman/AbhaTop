using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Repositories
{
    public class GuideRepository
        : GenericRepository<Guide>, IGuideRepository
    {
        private readonly ApplicationDbContext _context;

        public GuideRepository(ApplicationDbContext context)
            : base(context)
        {
            _context = context;
        }

        public async Task<PagedResult<Guide>> GetAllAsync(GuideQueryParameters parameters)
        {
            var query = _context.Guides
                .Where(g => !g.IsDeleted)
                .AsQueryable();

            // Search
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower();

                query = query.Where(g =>
                    g.NameEn.ToLower().Contains(term) ||
                    g.NameAr.ToLower().Contains(term));
            }

            // Language
            if (!string.IsNullOrWhiteSpace(parameters.Language))
            {
                var lang = parameters.Language.ToLower();
                query = query.Where(g =>
                    (g.LanguagesEn != null && g.LanguagesEn.ToLower().Contains(lang)) ||
                    (g.LanguagesAr != null && g.LanguagesAr.ToLower().Contains(lang)));
            }

            // Specialization
            if (!string.IsNullOrWhiteSpace(parameters.Specialization))
            {
                var specialization = parameters.Specialization.ToLower();
                query = query.Where(g =>
                    (g.SpecializationsEn != null && g.SpecializationsEn.ToLower().Contains(specialization)) ||
                    (g.SpecializationsAr != null && g.SpecializationsAr.ToLower().Contains(specialization)));
            }


            // Pagination
            var totalCount = await query.CountAsync();

            var data = await query
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return new PagedResult<Guide>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }
    }
}
