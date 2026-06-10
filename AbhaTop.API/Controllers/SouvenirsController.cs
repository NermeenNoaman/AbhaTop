using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SouvenirsController : ControllerBase
    {
        private readonly IGenericRepository<Souvenir> _souvenirRepo;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IFileUploadService _fileUploadService;

        public SouvenirsController(IGenericRepository<Souvenir> souvenirRepo, IMapper mapper, ApplicationDbContext context, IFileUploadService fileUploadService)
        {
            _souvenirRepo = souvenirRepo;
            _mapper = mapper;
            _context = context;
            _fileUploadService = fileUploadService;
        }

        // 1. Get all souvenirs for the store
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<SouvenirDTO>>> GetAll([FromQuery] BaseQueryParameters parameters)
        {
            var query = _context.Souvenirs.Where(s => !s.IsDeleted);

            if (parameters.PageNumber > 0 && parameters.PageSize > 0)
            {
                query = query.Skip((parameters.PageNumber - 1) * parameters.PageSize).Take(parameters.PageSize);
            }

            var items = await query.ToListAsync();

            // تأمين الحقول النصية لايف أثناء الجلب منعاً لأي NULL مباغت
            foreach (var item in items)
            {
                if (string.IsNullOrEmpty(item.MainImage))
                {
                    item.MainImage = "default_product.jpg";
                }
            }

            var result = _mapper.Map<IEnumerable<SouvenirDTO>>(items);
            return Ok(result);
        }

        // 2. Add a new souvenir (Product)
        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<SouvenirDTO>> Create([FromForm] CreateSouvenirDto dto)
        {
            var item = _mapper.Map<Souvenir>(dto);

            if (dto.File != null)
            {
                // رفع صورة التحفة للمجلد المحلي (SmarterASP)
                item.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }
            else
            {
                item.MainImage = "default_product.jpg"; // صورة افتراضية لو مش مرفق ملف
            }

            item.IsDeleted = false;

            await _souvenirRepo.AddAsync(item);
            return Ok(_mapper.Map<SouvenirDTO>(item));
        }

        // 3. Update an existing souvenir (Price, Stock, etc.)
        // PUT: api/Souvenirs/5
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateSouvenirDto dto)
        {
            if (id != dto.Id) return BadRequest("ID mismatch");

            var existingItem = await _context.Souvenirs.FirstOrDefaultAsync(s => s.Id == id);
            if (existingItem == null) return NotFound(new { Message = "Souvenir not found" });

<<<<<<< Updated upstream
=======
            string oldImagePath = existingItem.MainImage;

>>>>>>> Stashed changes
            _mapper.Map(dto, existingItem);

            if (dto.File != null)
            {
<<<<<<< Updated upstream
                // تحديث الصورة في حال رفع ملف جديد
                existingItem.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }
=======
                if (!string.IsNullOrEmpty(oldImagePath) && oldImagePath != "default_product.jpg" && oldImagePath != "deleted_asset.jpg")
                {
                    await _fileUploadService.DeleteImageAsync(oldImagePath);
                }

                existingItem.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }
            else
            {
                existingItem.MainImage = string.IsNullOrEmpty(oldImagePath) ? "default_product.jpg" : oldImagePath;
            }
>>>>>>> Stashed changes

            _context.Souvenirs.Update(existingItem);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // 4. Delete a souvenir
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var item = await _context.Souvenirs.FirstOrDefaultAsync(s => s.Id == id);
            if (item == null) return NotFound();

<<<<<<< Updated upstream
            item.IsDeleted = true; 
            _souvenirRepo.Update(item);

            return Ok(new { Message = "Souvenir deleted successfully (Soft Delete)." });
=======
            // 1. مسح الملف الفيزيائي الفعلي من السيرفر لتوفير المساحة
            if (!string.IsNullOrEmpty(item.MainImage) && item.MainImage != "default_product.jpg" && item.MainImage != "deleted_asset.jpg")
            {
                try
                {
                    await _fileUploadService.DeleteImageAsync(item.MainImage);
                }
                catch
                {
                    // جارد لحماية التنفيذ لو الملف ممسوح مسبقاً
                }
            }

            // 2. تحديث الحالة إلى ممسوح
            item.IsDeleted = true;

            // 💡 الحل العبقري: بدل ما نخليه NULL، بنديله اسم ثابت عشان كود الكارد والـ Mapper يقروه بأمان وميحصلش انهيار
            item.MainImage = "deleted_asset.jpg";

            _context.Souvenirs.Update(item);
            await _context.SaveChangesAsync();
            return Ok(new { Message = "Souvenir deleted successfully and image asset purged safely." });
>>>>>>> Stashed changes
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Souvenirs
                .IgnoreQueryFilters()
                .Where(t => t.IsDeleted)
                .ToListAsync();

            // 💡 تأمين البيانات القديمة: لو فيه أي منتج ممسوح قديم وصورته NULL في الجدول، بنحقن مكانها اسم الصورة فوراً قبل الـ Mapper
            foreach (var item in data)
            {
                if (string.IsNullOrEmpty(item.MainImage))
                {
                    item.MainImage = "deleted_asset.jpg";
                }
            }

            return Ok(_mapper.Map<IEnumerable<SouvenirDTO>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var souvenir = await _context.Souvenirs
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(t => t.Id == id && t.IsDeleted);

            if (souvenir == null)
                return NotFound($"Deleted souvenir with ID {id} not found.");

            souvenir.IsDeleted = false;

            // لو راجع والـ image بتاعته ممسوحة بنديله الصورة الافتراضية لحين ما الأدمن يعمل له Update
            if (souvenir.MainImage == "deleted_asset.jpg" || string.IsNullOrEmpty(souvenir.MainImage))
            {
                souvenir.MainImage = "default_product.jpg";
            }

            _context.Souvenirs.Update(souvenir);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "Souvenir restored successfully." });
        }
    }
}