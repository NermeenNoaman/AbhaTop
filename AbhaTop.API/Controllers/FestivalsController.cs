using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FestivalsController : ControllerBase
    {
        private readonly IFestivalRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IEntityPhotoRepository _photoRepo;
        private readonly IFileUploadService _fileUpload;

        public FestivalsController(
            IFestivalRepository repository,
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

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] FestivalQueryParameters parameters)
        {
            var festivals = await _repository.GetAllAsync(parameters);
            var festivalDtos = _mapper.Map<IEnumerable<FestivalResponseDto>>(festivals.Data);
            var result = new PagedResult<FestivalResponseDto>
            {
                Data = festivalDtos,
                TotalCount = festivals.TotalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };

            return Ok(result);
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create([FromForm] CreateFestivalDto dto)
        {
            var festival = _mapper.Map<Festival>(dto);

            festival.AgeRange = dto.AgeRange;

            if (dto.TicketPrice.HasValue)
            {
                festival.TicketPrice = dto.TicketPrice.Value;
            }
            else
            {
                festival.TicketPrice = null; // ينزل null بأمان لو مبعوت فاضي
            }

            if (dto.File != null)
            {
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    festival.Image = await _fileUpload.UploadVideoAsync(dto.File);
                }
                else
                {
                    festival.Image = await _fileUpload.UploadImageAsync(dto.File);
                }
            }

            await _repository.AddAsync(festival);

            return CreatedAtAction(nameof(GetById),
                new { id = festival.Id },
                _mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateFestivalDto dto)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            // 🎯 قفش رابط الميديا الحالي (صورة أو فيديو) قبل التعديل لضمان طرده سحابياً
            string oldMediaUrl = festival.Image ?? "";

            _mapper.Map(dto, festival);

            festival.AgeRange = dto.AgeRange;
            festival.TicketPrice = dto.TicketPrice;

            if (dto.File != null)
            {
                // 💡 التعديل السحري: تدمير الملف القديم فوراً من كلاوديناري لو كان مرفوعاً أونلاين فعلياً
                if (!string.IsNullOrEmpty(oldMediaUrl) && oldMediaUrl.Contains("cloudinary.com"))
                {
                    // فحص ذكي لنوع الفولدر أو المسار لاستدعاء الدالة المظبوطة
                    if (oldMediaUrl.Contains("/video/") || oldMediaUrl.Contains("AbhaTop_Videos"))
                        await _fileUpload.DeleteVideoAsync(oldMediaUrl);
                    else
                        await _fileUpload.DeleteImageAsync(oldMediaUrl);
                }

                // رفع الملف الجديد مع تحديد نوعه (فيديو أو صورة)
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    festival.Image = await _fileUpload.UploadVideoAsync(dto.File);
                }
                else
                {
                    festival.Image = await _fileUpload.UploadImageAsync(dto.File);
                }
            }
            else
            {
                // إذا لم يتم رفع ملف جديد، نحتفظ بالرابط القديم كما هو
                festival.Image = oldMediaUrl;
            }

            _repository.Update(festival);
            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        // 5. DELETE: تدمير المهرجان وتطهير ألبوم ميديا المعرض بالكامل فوراً لمنع تراكم الفضلات
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            // 1. طرد وتدمير ملف المهرجان الرئيسي (صورة أو فيديو) بشكل آمن ومفحوص
            if (!string.IsNullOrEmpty(festival.Image) && festival.Image.Contains("cloudinary.com"))
            {
                if (festival.Image.Contains("/video/") || festival.Image.Contains("AbhaTop_Videos"))
                    await _fileUpload.DeleteVideoAsync(festival.Image);
                else
                    await _fileUpload.DeleteImageAsync(festival.Image);
            }

            // 2. إبادة وتطهير ألبوم ميديا المعرض (الصور والفيديوهات المتداخلة) من الهارد وكلاوديناري
            var galleryMedia = await _photoRepo.GetByEntityAsync(id, EntityType.Festival);
            if (galleryMedia != null && galleryMedia.Any())
            {
                foreach (var media in galleryMedia)
                {
                    if (!string.IsNullOrEmpty(media.Photo) && media.Photo.Contains("cloudinary.com"))
                    {
                        if (media.MediaType == MediaType.Video || media.Photo.Contains("/video/") || media.Photo.Contains("AbhaTop_Videos"))
                            await _fileUpload.DeleteVideoAsync(media.Photo);
                        else
                            await _fileUpload.DeleteImageAsync(media.Photo);
                    }

                    _photoRepo.Delete(media); // حذف السجل من جدول الـ Photos نهائياً
                }
            }

            // عمل Soft Delete للكيان الرئيسي وتصفير حقل الصورة بالملي لمنع الكراشات
            festival.IsDeleted = true;
            festival.Image = null; // 👈 تصبح null في قاعدة البيانات بالملي لتنظيف المسار القديم

            _repository.Update(festival);
            return Ok(new { Message = "Festival and its complete nested gallery assets were successfully purged from storage." });
        }

        // 6. GET DELETED: مؤمنة بالكامل لمنع الـ SqlNullValueException بسبب الحقول الـ Null
        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            // تأمين شامل لحماية الاستعلام من الانهيار عند قراءة السجلات التالفة أو الفارغة
            var data = await _context.Festivals
                .IgnoreQueryFilters()
                .Where(f => f.IsDeleted)
                .Select(f => new Festival
                {
                    Id = f.Id,
                    TitleAr = f.TitleAr ?? "",
                    TitleEn = f.TitleEn ?? "",
                    LocationAr = f.LocationAr ?? "",
                    LocationEn = f.LocationEn ?? "",
                    DescriptionAr = f.DescriptionAr ?? "",
                    DescriptionEn = f.DescriptionEn ?? "",
                    AgeRange = f.AgeRange ?? "",
                    TicketPrice = f.TicketPrice,
                    StartDate = f.StartDate,
                    EndDate = f.EndDate,
                    IsDeleted = f.IsDeleted,
                    Image = f.Image ?? "" // تحويل الـ NULL لنص فاضي آمن مية بالمية
                })
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<FestivalResponseDto>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var festival = await _context.Festivals
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(f => f.Id == id && f.IsDeleted);

            if (festival == null)
                return NotFound($"Deleted festival with ID {id} not found.");

            festival.IsDeleted = false;
            _repository.Update(festival);

            return Ok(new { Message = "Festival restored successfully." });
        }

        // ------------- Photos APIs (معرض الصور والفيديوهات) -----------------

        [HttpGet("{festivalId:int}/photos")]
        public async Task<IActionResult> GetPhotos(int festivalId)
        {
            var photos = await _photoRepo.GetByEntityAsync(festivalId, EntityType.Festival);
            return Ok(_mapper.Map<IEnumerable<PhotoResponseDto>>(photos));
        }

        // ------------- Photos APIs (معرض الصور والفيديوهات المطور) -----------------

        [HttpPost("{festivalId:int}/media")]
        [RequestSizeLimit(100 * 1024 * 1024)]
        public async Task<IActionResult> UploadMedia(int festivalId, [FromForm] PhotoUploadDto dto)
        {
            if (dto.File == null)
            {
                return BadRequest(new { title = "يرجى إرسال ملف الصورة أو الفيديو بشكل صحيح." });
            }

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
                EntityId = festivalId,
                EntityType = EntityType.Festival,
                Title = dto.Title,
                Photo = url,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _photoRepo.AddAsync(media);

            return CreatedAtAction(nameof(GetPhotos), new { festivalId }, _mapper.Map<PhotoResponseDto>(media));
        }

        [HttpDelete("{festivalId:int}/media/{mediaId:int}")]
        public async Task<IActionResult> DeleteMedia(int festivalId, int mediaId)
        {
            var media = await _photoRepo.GetByIdAsync(mediaId);
            if (media == null || media.EntityId != festivalId || media.EntityType != EntityType.Festival)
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