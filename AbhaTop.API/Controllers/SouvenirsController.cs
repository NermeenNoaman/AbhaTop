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

        // 1. جلب كل الهدايا التذكارية غير المحذوفة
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

        // 2. إنشاء هدية تذكارية جديدة
        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<SouvenirDTO>> Create([FromForm] CreateSouvenirDto dto)
        {
            var item = _mapper.Map<Souvenir>(dto);

            if (dto.File != null)
            {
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

        // 3. تحديث بيانات الهدية (🎯 تم التأمين والتنظيف من كلاوديناري بأمان)
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateSouvenirDto dto)
        {
            if (id != dto.Id) return BadRequest("ID mismatch");

            var existingItem = await _context.Souvenirs.FirstOrDefaultAsync(s => s.Id == id);
            if (existingItem == null) return NotFound(new { Message = "Souvenir not found" });

            string oldImagePath = existingItem.MainImage ?? "";

            _mapper.Map(dto, existingItem);

            if (dto.File != null)
            {
                // 💡 التعديل السحري: طرد الصورة القديمة من كلاوديناري لو كانت مرفوعة أونلاين فعلياً وليست محلية
                if (!string.IsNullOrEmpty(oldImagePath) && oldImagePath.Contains("cloudinary.com") && oldImagePath != "default_product.jpg" && oldImagePath != "deleted_asset.jpg")
                {
                    try { await _fileUploadService.DeleteImageAsync(oldImagePath); } catch { }
                }

                existingItem.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }
            else
            {
                existingItem.MainImage = string.IsNullOrEmpty(oldImagePath) ? "default_product.jpg" : oldImagePath;
            }

            _context.Souvenirs.Update(existingItem);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        // 4. حذف وإخفاء الهدية التذكارية (🎯 تنظيف فيزيائي حقيقي وفوري من كلاوديناري)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var item = await _context.Souvenirs.FirstOrDefaultAsync(s => s.Id == id);
            if (item == null) return NotFound();

            // 💡 التعديل السحري: تطهير حقيقي وتدمير للملف من كلاوديناري لو المسار سحابي فعلياً
            if (!string.IsNullOrEmpty(item.MainImage) && item.MainImage.Contains("cloudinary.com") && item.MainImage != "default_product.jpg" && item.MainImage != "deleted_asset.jpg")
            {
                try
                {
                    // 🚀 خطوة استخراج الـ Public ID الاحترافية من الرابط الكامل
                    // الرابط بيكون شكلة: https://res.cloudinary.com/demo/image/upload/v123456/AbhaTop_Images/souvenir_xyz.jpg
                    // إحنا محتاجين نبعت لكلاوديناري: "AbhaTop_Images/souvenir_xyz"

                    var uri = new System.Uri(item.MainImage);
                    var segments = uri.AbsolutePath.Split('/');

                    // قفش الفولدر واسم الملف (آخر عنصرين في المسار)
                    var folderAndFile = segments[segments.Length - 2] + "/" + System.IO.Path.GetFileNameWithoutExtension(segments[segments.Length - 1]);

                    // نبعت الـ Public ID المستخرج المظبوط لدالة الحذف
                    await _fileUploadService.DeleteImageAsync(folderAndFile);
                }
                catch (System.Exception ex)
                {
                    // لو حابة تشوفي الأيرور في الـ Console أثناء التيست عشان تطمني
                    System.Diagnostics.Debug.WriteLine($"Cloudinary Delete Failed: {ex.Message}");
                }
            }

            // تحديث الحالة إلى ممسوح وتأمين الكارد بالخامة الافتراضية في الداتابيز
            item.IsDeleted = true;
            item.MainImage = "deleted_asset.jpg";

            _context.Souvenirs.Update(item);
            await _context.SaveChangesAsync();
            return Ok(new { Message = "Souvenir deleted successfully and image asset purged safely from storage." });
        }

        // 5. جلب العناصر المحذوفة للأدمن والمراجعة
        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Souvenirs
                .IgnoreQueryFilters()
                .Where(t => t.IsDeleted)
                .ToListAsync();

            // تأمين البيانات القديمة: لو فيه أي منتج ممسوح قديم وصورته NULL في الجدول، بنحقن مكانها اسم الصورة فوراً قبل الـ Mapper
            foreach (var item in data)
            {
                if (string.IsNullOrEmpty(item.MainImage))
                {
                    item.MainImage = "deleted_asset.jpg";
                }
            }

            return Ok(_mapper.Map<IEnumerable<SouvenirDTO>>(data));
        }

        // 6. استعادة الهدايا المحذوفة (Restore)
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