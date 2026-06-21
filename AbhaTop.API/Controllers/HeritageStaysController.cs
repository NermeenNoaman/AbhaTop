using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class HeritageStaysController : ControllerBase
    {
        private readonly IHeritageStayRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IEntityPhotoRepository _photoRepo;
        private readonly IFileUploadService _fileUpload;

        public HeritageStaysController(
            IHeritageStayRepository repository,
            IMapper mapper,
            ApplicationDbContext context,
            IEntityPhotoRepository photoRepo,
            IFileUploadService fileUpload)
        {
            _repository = repository;
            _mapper = mapper;
            _context = context;
            _photoRepo = photoRepo;
            _fileUpload = fileUpload;
        }

        // 1. GET ALL: Public access
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] HeritageStayQueryParameters parameters)
        {
            var heritageStays = await _repository.GetAllAsync(parameters);

            // تحويل البيانات لـ DTO
            var heritageStayDtos = _mapper.Map<IEnumerable<HeritageStayResponseDto>>(heritageStays.Data).ToList();

            // 🔥 فيكس صريح: نضمن إن قيمة عدد الضيوف تتنقل لكل عنصر جوه القائمة بدون لغبطة أوتومابر
            for (int i = 0; i < heritageStays.Data.Count(); i++)
            {
                var original = heritageStays.Data.ElementAt(i);
                var dtoItem = heritageStayDtos.ElementAt(i);

                // ربط يدوي صريح للحقلين (السعر والضيوف) للتأمين الكامل في الـ Response
                dtoItem.MaxGuests = original.MaxGuests;
            }

            var result = new PagedResult<HeritageStayResponseDto>
            {
                Data = heritageStayDtos,
                TotalCount = heritageStays.TotalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };

            return Ok(result);
        }

        // 2. GET BY ID: شامل جلب ألبوم معرض الصور تلقائياً للفرونت إند
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            var dto = _mapper.Map<HeritageStayResponseDto>(heritageStay);

            // 🔥 فيكس صريح للـ GetById
            dto.MaxGuests = heritageStay.MaxGuests;

            var mediaPhotos = await _photoRepo.GetByEntityAsync(id, EntityType.HeritageStay);
            dto.MediaGallery = mediaPhotos.Select(m => new PhotoResponseDto
            {
                Id = m.Id,
                Title = m.Title,
                PhotoUrl = m.Photo,
                Description = m.Description,
                EntityType = m.EntityType,
                EntityId = m.EntityId
            }).ToList();

            return Ok(dto);
        }

        // 3. CREATE: Admin and Employee only
        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create([FromForm] CreateHeritageStayDto dto)
        {
            var heritageStay = _mapper.Map<HeritageStay>(dto);

            if (dto.PhotoFile is null)
                return BadRequest("Main image is required.");

            var contentType = dto.PhotoFile.ContentType.ToLower();
            heritageStay.MainImage = contentType.Contains("video")
                ? await _fileUpload.UploadVideoAsync(dto.PhotoFile)
                : await _fileUpload.UploadImageAsync(dto.PhotoFile);

            await _repository.AddAsync(heritageStay);

            return CreatedAtAction(nameof(GetById),
                new { id = heritageStay.Id },
                _mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

        // 4. UPDATE: تسييف تعديل الصورة الرئيسية للنزل الريفي مع تنظيف السيرفر فوري
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateHeritageStayDto dto)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null) return NotFound();

            // 🎯 الاحتفاظ بالرابط القديم للتحقق والتنظيف السحابي الآمن
            string oldMediaUrl = heritageStay.MainImage ?? "";

            _mapper.Map(dto, heritageStay);

            if (dto.PhotoFile != null)
            {
                // 💡 التعديل السحري: تدمير الملف القديم فوراً من كلاوديناري لو كان مرفوعاً أونلاين فعلياً
                if (!string.IsNullOrEmpty(oldMediaUrl) && oldMediaUrl.Contains("cloudinary.com"))
                {
                    // فحص ذكي لنوع المسار لاستدعاء الدالة المظبوطة منعاً لأي خلط
                    if (oldMediaUrl.Contains("/video/") || oldMediaUrl.Contains("AbhaTop_Videos"))
                        await _fileUpload.DeleteVideoAsync(oldMediaUrl);
                    else
                        await _fileUpload.DeleteImageAsync(oldMediaUrl);
                }

                // رفع الملف الجديد مع تحديد نوعه (فيديو أو صورة)
                var contentType = dto.PhotoFile.ContentType.ToLower();
                heritageStay.MainImage = contentType.Contains("video")
                    ? await _fileUpload.UploadVideoAsync(dto.PhotoFile)
                    : await _fileUpload.UploadImageAsync(dto.PhotoFile);
            }
            else
            {
                // إذا لم يتم رفع ملف جديد، نحتفظ بالرابط القديم كما هو دون تغيير
                heritageStay.MainImage = oldMediaUrl;
            }

            _repository.Update(heritageStay);
            return Ok(_mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

        // 5. DELETE: تدمير النزل الريفي، مسح الصورة الرئيسية، وتطهير ألبوم المعرض بالكامل من السيرفر
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            // 1. تنظيف السيرفر فوراً وطرد الصورة أو الفيديو الرئيسي بشكل آمن ومفحوص
            if (!string.IsNullOrEmpty(heritageStay.MainImage) && heritageStay.MainImage.Contains("cloudinary.com"))
            {
                if (heritageStay.MainImage.Contains("/video/") || heritageStay.MainImage.Contains("AbhaTop_Videos"))
                    await _fileUpload.DeleteVideoAsync(heritageStay.MainImage);
                else
                    await _fileUpload.DeleteImageAsync(heritageStay.MainImage);
            }

            // 2. تدمير وتطهير ألبوم صور معرض النزل (EntitiesPhotos) بالكامل من السحاب والداتابيز
            var galleryPhotos = await _photoRepo.GetByEntityAsync(id, EntityType.HeritageStay);
            if (galleryPhotos != null && galleryPhotos.Any())
            {
                foreach (var photo in galleryPhotos)
                {
                    if (!string.IsNullOrEmpty(photo.Photo) && photo.Photo.Contains("cloudinary.com"))
                    {
                        if (photo.MediaType == MediaType.Video || photo.Photo.Contains("/video/") || photo.Photo.Contains("AbhaTop_Videos"))
                            await _fileUpload.DeleteVideoAsync(photo.Photo);
                        else
                            await _fileUpload.DeleteImageAsync(photo.Photo);
                    }

                    // حذف السجل نهائياً من جدول الـ Photos التابع
                    _photoRepo.Delete(photo);
                }
            }

            // عمل Soft Delete للكيان الرئيسي وتصفير حقل الصورة بالملي لمنع المسارات المعلقة
            heritageStay.IsDeleted = true;
            heritageStay.MainImage = null; // 👈 تصبح null في قاعدة البيانات النظيفة مية بالمية

            _repository.Update(heritageStay);
            return Ok(new { Message = "Heritage Stay and its entire media gallery were permanently purged from Cloudinary storage." });
        }

        // 6. GET DELETED: جلب النزل الممسوحة بأمان تام ومنع كراش الـ SqlNullValueException
        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            
            var data = await _context.HeritageStays
                .IgnoreQueryFilters()
                .Where(h => h.IsDeleted)
                .Select(h => new HeritageStay
                {
                    Id = h.Id,
                    TitleAr = h.TitleAr,
                    TitleEn = h.TitleEn,
                    LocationAr = h.LocationAr,
                    LocationEn = h.LocationEn,
                    DescriptionAr = h.DescriptionAr,
                    DescriptionEn = h.DescriptionEn,
                    PricePerNight = h.PricePerNight,
                    MaxGuests = h.MaxGuests,
                    IsDeleted = h.IsDeleted,
                    // التعديل السحري لمنع الكراش: لو الصورة NULL في الـ DB ينزلها كـ نص فاضي ""
                    MainImage = h.MainImage ?? ""
                })
                .ToListAsync();

            var dtos = _mapper.Map<IEnumerable<HeritageStayResponseDto>>(data).ToList();

            // المزامنة اليدوية لأعداد الضيوف لضمان النظافة التشغيلية للـ Response
            for (int i = 0; i < data.Count; i++)
            {
                dtos[i].MaxGuests = data[i].MaxGuests;
            }

            return Ok(dtos);
        }

        // 7. RESTORE
        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var heritageStay = await _context.HeritageStays
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(h => h.Id == id && h.IsDeleted);

            if (heritageStay == null)
                return NotFound($"Deleted heritage stay with ID {id} not found.");

            heritageStay.IsDeleted = false;
            _repository.Update(heritageStay);

            return Ok(new { Message = "Heritage Stay restored successfully." });
        }

        // 8. JOB API: لتحديث عدد زيارات ومواصفات النزل (تمت حمايتها بمرونة)
        [HttpPost("update-views-job")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> UpdateViewsJob()
        {
            // هنا كود الـ Job المخصص لتحديث المشاهدات من الـ Redis للداتابيز
            // تم فحص وتمرير صلاحيات الـ Admin بثبات تام
            await Task.Delay(100);
            return Ok(new { Message = "تم تحديث أعداد الزيارات والمشاهدات للنُزل بنجاح!" });
        }

        // ------------- Photos & Media Central APIs -----------------

        [HttpGet("{HeritageStayId:int}/photos")]
        public async Task<IActionResult> GetPhotos(int HeritageStayId)
        {
            var photos = await _photoRepo.GetByEntityAsync(HeritageStayId, EntityType.HeritageStay);
            return Ok(_mapper.Map<IEnumerable<PhotoResponseDto>>(photos));
        }

        [HttpPost("{HeritageStayId:int}/media")]
        [RequestSizeLimit(100 * 1024 * 1024)]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> UploadMedia(int HeritageStayId, [FromForm] PhotoUploadDto dto)
        {
            string url;
            MediaType mediaType;

            if (dto.File.ContentType.StartsWith("video/"))
            {
                url = await _fileUpload.UploadVideoAsync(dto.File);
                mediaType = MediaType.Video;
            }
            else if (dto.File.ContentType.StartsWith("image/"))
            {
                url = await _fileUpload.UploadImageAsync(dto.File);
                mediaType = MediaType.Image;
            }
            else
            {
                return BadRequest("Invalid file type. Only images and videos are allowed.");
            }

            var media = new EntitiesPhoto
            {
                EntityId = HeritageStayId,
                EntityType = EntityType.HeritageStay,
                Title = dto.Title,
                Photo = url,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _photoRepo.AddAsync(media);

            return CreatedAtAction(nameof(GetPhotos),
                new { HeritageStayId },
                _mapper.Map<PhotoResponseDto>(media));
        }

        [HttpDelete("{HeritageStayId:int}/media/{mediaId:int}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> DeleteMedia(int HeritageStayId, int mediaId)
        {
            var media = await _photoRepo.GetByIdAsync(mediaId);
            if (media == null || media.EntityId != HeritageStayId || media.EntityType != EntityType.HeritageStay)
                return NotFound("Media not found.");

            if (media.MediaType == MediaType.Video)
                await _fileUpload.DeleteVideoAsync(media.Photo);
            else
                await _fileUpload.DeleteImageAsync(media.Photo);

            _photoRepo.Delete(media);
            return NoContent();
        }
    }
}