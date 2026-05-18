using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class TourMediaController : ControllerBase
    {
        private readonly ITourPhotoRepository _tourPhotoRepo;
        private readonly IFileUploadService _fileUpload;
        private readonly ApplicationDbContext _context;
        private readonly IMapper _mapper;

        public TourMediaController(
            ITourPhotoRepository tourPhotoRepo,
            IFileUploadService fileUpload,
            ApplicationDbContext context,
            IMapper mapper)
        {
            _tourPhotoRepo = tourPhotoRepo;
            _fileUpload = fileUpload;
            _context = context;
            _mapper = mapper;
        }

        // 1. جلب معرض الميديا الخاص بمرشد معين (متاح للجميع للرؤية بالـ Front)
        [HttpGet("guide/{guideId:int}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetGuideGallery(int guideId)
        {
            var mediaItems = await _tourPhotoRepo.GetByGuideIdAsync(guideId);
            var dtos = _mapper.Map<IEnumerable<TourMediaResponseDto>>(mediaItems);
            return Ok(dtos);
        }

        // 2. المرشد الحالي يرفع صورة أو فيديو لمعرضه الشخصي
        [HttpPost("upload")]
        [Authorize(Roles = "TourGuide")]
        [RequestSizeLimit(100 * 1024 * 1024)] // تحديد حد أقصى 100 ميجا للفيديوهات
        public async Task<IActionResult> UploadMedia([FromForm] CreateTourMediaDto dto)
        {
            // 1. بنجيب الـ UserId من التوكن
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            // 2. بنجيب الـ GuideId المقابل للـ UserId من جدول الـ Guides الأساسي
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound("حساب المرشد السياحي غير موجود في السيستم.");

            string fileUrl;
            MediaType mediaType;

            // 3. ذكاء فحص نوع الملف المرفوع تلقائياً
            var contentType = dto.File.ContentType.ToLower();
            if (contentType.StartsWith("video/"))
            {
                // الرفع على Cloudinary
                fileUrl = await _fileUpload.UploadVideoAsync(dto.File);
                mediaType = MediaType.Video;
            }
            else if (contentType.StartsWith("image/"))
            {
                // الرفع محلياً على wwwroot/uploads
                fileUrl = await _fileUpload.UploadImageAsync(dto.File);
                mediaType = MediaType.Image;
            }
            else
            {
                return BadRequest("نوع الملف غير مدعوم، يرجى رفع صور أو فيديوهات فقط.");
            }

            // 4. حفظ البيانات في الـ Database
            var tourMedia = new TourPhoto
            {
                GuideId = guide.GuideId, // ربطها بالمرشد الصح
                Photo = fileUrl,         // حفظ مسار الـ uploads أو لينك الـ Cloudinary
                Title = dto.Title,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _tourPhotoRepo.AddAsync(tourMedia);

            var responseDto = _mapper.Map<TourMediaResponseDto>(tourMedia);
            return Ok(new { Message = "تم رفع الملف ومعالجته بنجاح في المعرض الخاص بك.", Data = responseDto });
        }

        // 1. جلب الميديا الخاصة بالمرشد المسجل حالياً لتعرض في لوحة تحكمه
        [HttpGet("my-gallery")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetMyGallery()
        {
            // 1. جلب الـ UserId من التوكن بطريقة نظيفة ومختصرة
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            // 2. جلب الـ GuideId المقابل له
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound("حساب المرشد غير موجود.");

            // 3. 🛑 تعديل الاسم لـ GetByGuideIdAsync ليطابق الـ Repository بالملي
            var mediaItems = await _tourPhotoRepo.GetByGuideIdAsync(guide.GuideId);

            var dtos = _mapper.Map<IEnumerable<TourMediaResponseDto>>(mediaItems);
            return Ok(dtos);
        }

        // 2. تعديل بيانات ملف ميديا (العنوان أو الوصف)
        [HttpPut("update/{mediaId:int}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> UpdateMedia(int mediaId, [FromBody] CreateTourMediaDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            // 🛑 تعديل الاسم هنا لـ GetByIdAsync ليطابق الـ Repository بالملي
            var media = await _tourPhotoRepo.GetByIdAsync(mediaId);
            if (media == null) return NotFound("الملف غير موجود بالمعرض.");

            // التأكد إن المرشد هو صاحب الملف ده
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (media.GuideId != guide?.GuideId)
                return Forbid("ليس لديك صلاحية لتعديل هذا الملف.");

            // تحديث البيانات
            media.Title = dto.Title;
            media.Description = dto.Description;

            _tourPhotoRepo.Update(media);

            return Ok(new { Message = "تم تحديث بيانات الملف بنجاح.", Data = _mapper.Map<TourMediaResponseDto>(media) });
        }

        // 3. مسح ملف من المعرض (المرشد يمسح ملفه الحلي)
        [HttpDelete("delete/{mediaId:int}")]
        [Authorize(Roles = "TourGuide,Admin")]
        public async Task<IActionResult> DeleteMedia(int mediaId)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var media = await _tourPhotoRepo.GetByIdAsync(mediaId);

            if (media == null) return NotFound("الملف غير موجود بالمعرض.");

            // لو اليوزر مرشد، نتأكد إنه بيمسح ميديا تخصه هو مش بتاعة مرشد تاني
            if (User.IsInRole("TourGuide"))
            {
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
                if (media.GuideId != guide?.GuideId)
                    return Forbid("ليس لديك صلاحية لحذف هذا الملف من معرض مرشد آخر.");
            }

            // 4. حذف الملف من السيرفر الفيزيائي أو الكلاود بناء على نوعه لمنع تراكم الملفات الزيادة
            if (media.MediaType == MediaType.Video)
                await _fileUpload.DeleteVideoAsync(media.Photo); // حذف من Cloudinary
            else
                await _fileUpload.DeleteImageAsync(media.Photo); // حذف من wwwroot

            _tourPhotoRepo.Delete(media);

            return Ok(new { Message = "تم حذف الملف نهائياً من المعرض ومن السيرفر المضيف." });
        }
    }
}