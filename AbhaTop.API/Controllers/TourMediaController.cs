using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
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
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound("حساب المرشد السياحي غير موجود في السيستم.");

            if (dto.File == null || dto.File.Length == 0)
                return BadRequest("يرجى اختيار ملف صورة أو فيديو لرفعه.");

            string fileUrl;
            MediaType mediaType;

            var contentType = dto.File.ContentType.ToLower();
            if (contentType.StartsWith("video/"))
            {
                fileUrl = await _fileUpload.UploadVideoAsync(dto.File);
                mediaType = MediaType.Video;
            }
            else if (contentType.StartsWith("image/"))
            {
                fileUrl = await _fileUpload.UploadImageAsync(dto.File);
                mediaType = MediaType.Image;
            }
            else
            {
                return BadRequest("نوع الملف غير مدعوم، يرجى رفع صور أو فيديوهات فقط.");
            }

            var tourMedia = new TourPhoto
            {
                GuideId = guide.GuideId,
                Photo = fileUrl,
                Title = dto.Title,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _tourPhotoRepo.AddAsync(tourMedia);

            var responseDto = _mapper.Map<TourMediaResponseDto>(tourMedia);
            return Ok(new { Message = "تم رفع الملف ومعالجته بنجاح في المعرض الخاص بك.", Data = responseDto });
        }

        // 3. جلب الميديا الخاصة بالمرشد المسجل حالياً لتعرض في لوحة تحكمه
        [HttpGet("my-gallery")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetMyGallery()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound("حساب المرشد غير موجود.");

            var mediaItems = await _tourPhotoRepo.GetByGuideIdAsync(guide.GuideId);
            var dtos = _mapper.Map<IEnumerable<TourMediaResponseDto>>(mediaItems);
            return Ok(dtos);
        }

        // 4. تعديل بيانات ملف ميديا أو استبدال الصورة/الفيديو بالكامل (🎯 تم التأمين والتنظيف الفوري)
        [HttpPut("update/{mediaId:int}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> UpdateMedia(int mediaId, [FromForm] CreateTourMediaDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var media = await _tourPhotoRepo.GetByIdAsync(mediaId);
            if (media == null) return NotFound("الملف غير موجود بالمعرض.");

            var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null || media.GuideId != guide.GuideId)
                return Forbid("ليس لديك صلاحية لتعديل هذا الملف.");

            // 🎯 تأمين قفش رابط الميديا الحالي والنوع قبل التعديل لمنع الـ NullReferenceException
            string oldMediaUrl = media.Photo ?? "";
            MediaType oldMediaType = media.MediaType;

            media.Title = dto.Title;
            media.Description = dto.Description;

            // لو المرشد رفع ملف ميديا جديد، طيّر القديم فوراً ونزّل مكانه الجديد
            if (dto.File != null && dto.File.Length > 0)
            {
                // 💡 التعديل السحري: طرد الميديا القديمة لو كانت مرفوعة أونلاين فعلياً على كلاوديناري
                if (!string.IsNullOrEmpty(oldMediaUrl) && oldMediaUrl.Contains("cloudinary.com"))
                {
                    // فحص مزدوج بناءً على الـ Enum وبناءً على المسار الفعلي لضمان أعلى استقرار
                    if (oldMediaType == MediaType.Video || oldMediaUrl.Contains("/video/") || oldMediaUrl.Contains("AbhaTop_Videos"))
                        await _fileUpload.DeleteVideoAsync(oldMediaUrl);
                    else
                        await _fileUpload.DeleteImageAsync(oldMediaUrl);
                }

                var contentType = dto.File.ContentType.ToLower();
                if (contentType.StartsWith("video/"))
                {
                    media.Photo = await _fileUpload.UploadVideoAsync(dto.File);
                    media.MediaType = MediaType.Video;
                }
                else if (contentType.StartsWith("image/"))
                {
                    media.Photo = await _fileUpload.UploadImageAsync(dto.File);
                    media.MediaType = MediaType.Image;
                }
            }

            _tourPhotoRepo.Update(media);

            return Ok(new { Message = "تم تحديث بيانات وملف الميديا بنجاح وجاري المزامنة.", Data = _mapper.Map<TourMediaResponseDto>(media) });
        }

        // 5. مسح ملف من المعرض نهائياً وتنظيف السيرفر السحابي
        [HttpDelete("delete/{mediaId:int}")]
        [Authorize(Roles = "TourGuide,Admin")]
        public async Task<IActionResult> DeleteMedia(int mediaId)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
            var media = await _tourPhotoRepo.GetByIdAsync(mediaId);

            if (media == null) return NotFound("الملف غير موجود بالمعرض.");

            if (User.IsInRole("TourGuide"))
            {
                var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null || media.GuideId != guide.GuideId)
                    return Forbid("ليس لديك صلاحية لحذف هذا الملف من معرض مرشد آخر.");
            }

            // 💡 التعديل السحري: تدمير الملف الفيزيائي من كلاوديناري فوراً لو الرابط ينتمي له فعلياً
            if (!string.IsNullOrEmpty(media.Photo) && media.Photo.Contains("cloudinary.com"))
            {
                if (media.MediaType == MediaType.Video || media.Photo.Contains("/video/") || media.Photo.Contains("AbhaTop_Videos"))
                    await _fileUpload.DeleteVideoAsync(media.Photo);
                else
                    await _fileUpload.DeleteImageAsync(media.Photo);
            }

            // حذف السجل نهائياً من قاعدة البيانات
            _tourPhotoRepo.Delete(media);

            return Ok(new { Message = "تم حذف الملف نهائياً من المعرض ومن السيرفر المضيف بنجاح." });
        }
    }
    }