using AbhaTop.Domain.QueryParameters;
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
    public class DestinationRepository : GenericRepository<Destination>, IDestinationRepository
    {
        private readonly ApplicationDbContext _context;

        public DestinationRepository(ApplicationDbContext context)
            : base(context)
        {
            _context = context;
        }

        public async Task<PagedResult<Destination>> GetAllAsync(DestinationQueryParameters parameters)
        {
            var query = _context.Destinations.AsQueryable();

            // 🔥 لوجيك البحث والفلترة ليشمل الأنشطة واللوكيشن مع حماية كاملة ضد الـ Null
            if (!string.IsNullOrWhiteSpace(parameters.SearchTerm))
            {
                var term = parameters.SearchTerm.ToLower().Trim();

                query = query.Where(d =>
                    d.TitleEn.ToLower().Contains(term) ||
                    d.TitleAr.ToLower().Contains(term) ||
                    d.LocationAr.ToLower().Contains(term) ||
                    d.LocationEn.ToLower().Contains(term) ||
                    (d.Activities != null && d.Activities.ToLower().Contains(term))
                );
            }

            // Price Filter
            if (parameters.MinPrice.HasValue)
            {
                query = query.Where(d => d.Price >= parameters.MinPrice.Value);
            }

            if (parameters.MaxPrice.HasValue)
            {
                query = query.Where(d => d.Price <= parameters.MaxPrice.Value);
            }

            // Sort
            query = parameters.SortBy switch
            {
                "price_desc" => query.OrderByDescending(d => d.Price),
                "price_asc" => query.OrderBy(d => d.Price),
                _ => query.OrderBy(d => d.Id) // ترتيب تصاعدي افتراضي بالـ Id
            };

            // 1. حساب العدد الإجمالي للـ PagedResult أولاً
            var totalCount = await query.CountAsync();

            // 2. 🎯 التأمين الشامل وجلب الداتا بأمان كامل ضد الـ Null
            var data = await query
                .Select(d => new Destination
                {
                    Id = d.Id,
                    GuideId = d.GuideId,
                    Price = d.Price,
                    DurationInDays = d.DurationInDays,
                    IsDeleted = d.IsDeleted,

                    // تحصين كل الحقول النصية لمنع كراش الـ SqlNullValueException
                    TitleAr = d.TitleAr ?? "",
                    TitleEn = d.TitleEn ?? "",
                    LocationAr = d.LocationAr ?? "",
                    LocationEn = d.LocationEn ?? "",
                    DescriptionAr = d.DescriptionAr ?? "",
                    DescriptionEn = d.DescriptionEn ?? "",
                    MainPhoto = d.MainPhoto ?? "",
                    Activities = d.Activities ?? ""
                })
                .Skip((parameters.PageNumber - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            // 3. إرجاع النتيجة بالهيكل المطلوب للـ Interface
            return new PagedResult<Destination>
            {
                Data = data,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };
        }

        public async Task<Destination?> GetByIdAsyncWithGuide(int id)
        {
            return await _context.Destinations
                .Include(d => d.Guide)
                .FirstOrDefaultAsync(d => d.Id == id && !d.IsDeleted);
        }
    }
}