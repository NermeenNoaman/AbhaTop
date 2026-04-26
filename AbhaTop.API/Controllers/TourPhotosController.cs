using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class TourPhotosController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public TourPhotosController(ApplicationDbContext context)
        {
            _context = context;
        }

        // 1. إضافة صورة للمعرض (خاص بالمرشد المسجل دخوله)
        [Authorize(Roles = "TourGuide")]
        [HttpPost("add-photo")]
        public async Task<IActionResult> AddPhoto([FromBody] TourPhotoDTO dto)
        {
            // سحب الـ UserId من التوكن
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            // إيجاد المرشد المرتبط بهذا المستخدم
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound(new { Message = "لم يتم العثور على بروفايل المرشد." });

            // إنشاء سجل الصورة الجديد وربطه بالـ GuideID
            var newPhoto = new TourPhoto
            {
                GuideId = guide.GuideId, // الربط هنا
                Photo = dto.PhotoUrl
            };

            _context.TourPhotos.Add(newPhoto);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "تم إضافة الصورة بنجاح لمعرض أعمالك.", PhotoId = newPhoto.Id });
        }

        // 2. حذف صورة معينة
        [Authorize(Roles = "TourGuide")]
        [HttpDelete("delete-photo/{photoId}")]
        public async Task<IActionResult> DeletePhoto(int photoId)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            // التأكد أن الصورة موجودة وتابعة لهذا المرشد
            var photo = await _context.TourPhotos
                .FirstOrDefaultAsync(p => p.Id == photoId && p.GuideId == guide.GuideId);

            if (photo == null) return NotFound(new { Message = "الصورة غير موجودة أو لا تملك صلاحية حذفها." });

            _context.TourPhotos.Remove(photo);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "تم حذف الصورة بنجاح." });
        }

        // 3. جلب كل صور مرشد معين (للسياح)
        [AllowAnonymous]
        [HttpGet("guide-gallery/{guideId}")]
        public async Task<IActionResult> GetGalleryByGuideId(int guideId)
        {
            var photos = await _context.TourPhotos
                .Where(p => p.GuideId == guideId)
                .Select(p => new { p.Id, p.Photo })
                .ToListAsync();

            return Ok(photos);
        }
    }
}