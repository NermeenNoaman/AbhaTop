using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Services;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DestinationsController : ControllerBase
    {
        private readonly IDestinationRepository _destinationRepository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IEntityPhotoRepository _photoRepo;
        private readonly IFileUploadService _fileUpload;

        public DestinationsController(
            IDestinationRepository destinationRepository,
            IMapper mapper,
            ApplicationDbContext context,
            IEntityPhotoRepository photoRepo,
            IFileUploadService fileUpload)
        {
            _destinationRepository = destinationRepository;
            _mapper = mapper;
            _context = context;
            _photoRepo = photoRepo;
            _fileUpload = fileUpload;
        }

        // 1. GET ALL: Public access to see all active destinations with multi-language guide profiles
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] DestinationQueryParameters parameters)
        {
            var destinations = await _destinationRepository.GetAllAsync(parameters);

            // تصفية القائمة واستبعاد أي وجهة معلّمة كـ ممسوحة (IsDeleted == true)
            var activeDestinations = destinations.Data.Where(d => !d.IsDeleted).ToList();

            var dtos = new List<DestinationResponseDto>();

            foreach (var dest in activeDestinations)
            {
                var dto = _mapper.Map<DestinationResponseDto>(dest);

                // 🎯 جلب تفاصيل المرشد مباشرة من قاعدة البيانات وتأمين الحقول ضد الـ Null والتصفير
                var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.GuideId == dest.GuideId);
                if (guide != null)
                {
                    dto.GuideNameAr = guide.NameAr ?? "";
                    dto.GuideNameEn = !string.IsNullOrEmpty(guide.NameEn) ? guide.NameEn : (guide.NameAr ?? "");
                    dto.GuidePhoto = guide.ProfilePhoto;
                }

                dto.Activities = !string.IsNullOrEmpty(dest.Activities)
                    ? dest.Activities.Split(", ").ToList()
                    : new List<string>();

                dtos.Add(dto);
            }

            var result = new PagedResult<DestinationResponseDto>
            {
                Data = dtos,
                TotalCount = activeDestinations.Count,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };

            return Ok(result);
        }

        // 2. GET BY GUIDE ID: Public access to see destinations belonging to a specific guide
        [HttpGet("guide/{guideId}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetByGuideId(int guideId)
        {
            var destinations = await _context.Destinations
                .Include(d => d.Guide)
                .Where(d => d.GuideId == guideId && !d.IsDeleted)
                .ToListAsync();

            if (!destinations.Any())
                return NotFound("No destinations found for this guide.");

            var dtos = new List<DestinationResponseDto>();

            foreach (var dest in destinations)
            {
                var dto = _mapper.Map<DestinationResponseDto>(dest);

                // تأمين حقن الأسماء من الكائن المرفق مباشرة
                if (dest.Guide != null)
                {
                    dto.GuideNameAr = dest.Guide.NameAr ?? "";
                    dto.GuideNameEn = !string.IsNullOrEmpty(dest.Guide.NameEn) ? dest.Guide.NameEn : (dest.Guide.NameAr ?? "");
                    dto.GuidePhoto = dest.Guide.ProfilePhoto;
                }

                dto.Activities = !string.IsNullOrEmpty(dest.Activities)
                    ? dest.Activities.Split(", ").ToList()
                    : new List<string>();

                dtos.Add(dto);
            }

            return Ok(dtos);
        }

        // 3. GET BY ID: جلب تفاصيل وجهة واحدة شاملة ألبوم الصور والفيديوهات والأسماء كاملة للتبديل الفوري
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var destination = await _destinationRepository.GetByIdAsyncWithGuide(id);
            if (destination is null) return NotFound($"Destination with ID {id} not found.");

            var dto = _mapper.Map<DestinationResponseDto>(destination);

            // تأمين حقن الأسماء للوجهة المنفردة بدقة
            if (destination.Guide != null)
            {
                dto.GuideNameAr = destination.Guide.NameAr ?? "";
                dto.GuideNameEn = !string.IsNullOrEmpty(destination.Guide.NameEn) ? destination.Guide.NameEn : (destination.Guide.NameAr ?? "");
                dto.GuidePhoto = destination.Guide.ProfilePhoto;
            }

            dto.Activities = !string.IsNullOrEmpty(destination.Activities)
                ? destination.Activities.Split(", ").ToList()
                : new List<string>();

            var mediaPhotos = await _photoRepo.GetByEntityAsync(id, EntityType.Destination);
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

        // 5. CREATE: Authorized guides only
        [HttpPost]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Create([FromForm] CreateDestinationDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null) return Unauthorized("يجب أن تكون مرشداً مسجلاً لإضافة وجهة.");

            var destination = _mapper.Map<Destination>(dto);
            destination.GuideId = guide.GuideId;
            destination.Guide = guide;

            if (dto.Activities != null && dto.Activities.Any())
            {
                destination.Activities = string.Join(", ", dto.Activities);
            }

            if (dto.PhotoFile is null)
                return BadRequest("Main photo is required.");

            var contentType = dto.PhotoFile.ContentType.ToLower();
            destination.MainPhoto = contentType.Contains("video")
                ? await _fileUpload.UploadVideoAsync(dto.PhotoFile)
                : await _fileUpload.UploadImageAsync(dto.PhotoFile);

            await _destinationRepository.AddAsync(destination);

            var responseDto = _mapper.Map<DestinationResponseDto>(destination);

            responseDto.GuideNameAr = guide.NameAr ?? "";
            responseDto.GuideNameEn = !string.IsNullOrEmpty(guide.NameEn) ? guide.NameEn : (guide.NameAr ?? "");
            responseDto.Activities = dto.Activities;

            return Ok(responseDto);
        }

        // 6. UPDATE
        [HttpPut("{id}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateDestinationDto dto)
        {
            var guideId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination is null) return NotFound($"Destination with ID {id} not found.");

            var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == guideId);
            if (guide is null) return Forbid("Guide profile not found.");

            if (destination.GuideId != guide.GuideId)
                return Forbid("You do not have permission to edit this destination.");

            // 🎯 قفش رابط الميديا الحالي قبل التعديل لضمان تنظيفه سحابياً
            string oldMediaUrl = destination.MainPhoto ?? "";

            _mapper.Map(dto, destination);

            if (dto.Activities != null)
            {
                destination.Activities = string.Join(", ", dto.Activities);
            }

            if (dto.PhotoFile != null)
            {
                // 💡 التعديل السحري: طرد الملف القديم فوراً من كلاوديناري لو كان مرفوعاً أونلاين
                if (!string.IsNullOrEmpty(oldMediaUrl) && oldMediaUrl.Contains("cloudinary.com"))
                {
                    if (oldMediaUrl.Contains("/video/") || oldMediaUrl.Contains("AbhaTop_Videos"))
                        await _fileUpload.DeleteVideoAsync(oldMediaUrl);
                    else
                        await _fileUpload.DeleteImageAsync(oldMediaUrl);
                }

                // رفع الملف الجديد (صورة أو فيديو) وحفظ المسار الجديد
                var contentType = dto.PhotoFile.ContentType.ToLower();
                destination.MainPhoto = contentType.Contains("video")
                    ? await _fileUpload.UploadVideoAsync(dto.PhotoFile)
                    : await _fileUpload.UploadImageAsync(dto.PhotoFile);
            }
            else
            {
                // إذا لم يتم اختيار ملف جديد، نحتفظ بالقديم كما هو
                destination.MainPhoto = oldMediaUrl;
            }

            _destinationRepository.Update(destination);

            var responseDto = _mapper.Map<DestinationResponseDto>(destination);
            responseDto.GuideNameAr = guide.NameAr ?? "";
            responseDto.GuideNameEn = !string.IsNullOrEmpty(guide.NameEn) ? guide.NameEn : (guide.NameAr ?? "");
            responseDto.Activities = dto.Activities;

            return Ok(responseDto);
        }


        // 7. DELETE
        [HttpDelete("{id}")]
        [Authorize(Roles = "TourGuide,Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination == null) return NotFound();

            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();
            bool hasAdminAccess = userRoles.Contains("Admin") || userRoles.Contains("Employee");

            if (!hasAdminAccess)
            {
                var guide = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide is null || destination.GuideId != guide.GuideId)
                    return Forbid();
            }

            // 🎯 التعديل السحري 1: تصفية الملف الأساسي (MainPhoto) فيزيائياً من كلاوديناري فوراً
            if (!string.IsNullOrEmpty(destination.MainPhoto) && destination.MainPhoto.Contains("cloudinary.com"))
            {
                if (destination.MainPhoto.Contains("/video/") || destination.MainPhoto.Contains("AbhaTop_Videos"))
                    await _fileUpload.DeleteVideoAsync(destination.MainPhoto);
                else
                    await _fileUpload.DeleteImageAsync(destination.MainPhoto);
            }

            // 🎯 التعديل السحري 2: لف على ألبوم الصور المربوط بالوجهة وصَفّيه بالكامل من كلاوديناري لمنع تراكم الفراغات
            var galleryMedia = await _photoRepo.GetByEntityAsync(id, EntityType.Destination);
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

                    _photoRepo.Delete(media); // مسح سجلات المعرض التابع فوراً
                }
            }

            // عمل Soft Delete للكيان الرئيسي النصي في قاعدة البيانات وتصفير حقل الصورة بالملي كما طلبتِ
            destination.IsDeleted = true;
            destination.MainPhoto = null; // 👈 تصبح null لعدم ترك مسار معلق

            _destinationRepository.Update(destination);
            return Ok(new { Message = "Destination cleanly cleared, and all associated media assets were permanently wiped from Cloudinary storage." });
        }

        // 8. ADMIN: Get all soft-deleted items
        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Destinations
                .IgnoreQueryFilters()
                .Where(d => d.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<DestinationResponseDto>>(data));
        }

        // 9. GET CURRENT GUIDE DESTINATIONS
        [HttpGet("my-destinations")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetMyDestinations()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound("Guide profile not found.");

            var destinations = await _context.Destinations
                .Include(d => d.Guide)
                .Where(d => d.GuideId == guide.GuideId && !d.IsDeleted)
                .ToListAsync();

            var dtos = new List<DestinationResponseDto>();
            foreach (var dest in destinations)
            {
                var dto = _mapper.Map<DestinationResponseDto>(dest);

                dto.GuideNameAr = guide.NameAr ?? "";
                dto.GuideNameEn = !string.IsNullOrEmpty(guide.NameEn) ? guide.NameEn : (guide.NameAr ?? "");
                dto.GuidePhoto = guide.ProfilePhoto;
                dto.Activities = !string.IsNullOrEmpty(dest.Activities)
                    ? dest.Activities.Split(", ").ToList()
                    : new List<string>();

                dtos.Add(dto);
            }

            return Ok(dtos);
        }

        [HttpGet("your-deleted")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetDeletedForTourGuide()
        {
            var guideId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == guideId);
            if (guide is null) return Forbid("Guide profile not found.");
            var data = await _context.Destinations
                .IgnoreQueryFilters()
                .Where(d => d.IsDeleted && d.GuideId == guide.GuideId)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<DestinationResponseDto>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee,TourGuide")]
        public async Task<IActionResult> Restore(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var destination = await _context.Destinations
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(d => d.Id == id && d.IsDeleted);

            if (destination == null) return NotFound();

            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();

            // Admin أو Employee يقدر يرجع أي destination
            if (userRoles.Contains("Admin") || userRoles.Contains("Employee"))
            {
                destination.IsDeleted = false;
                _destinationRepository.Update(destination);
                return Ok(new { Message = "Destination restored successfully." });
            }

            // TourGuide يقدر يرجع بتاعته بس
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide is null || destination.GuideId != guide.GuideId)
                return Forbid();

            destination.IsDeleted = false;
            _destinationRepository.Update(destination);
            return Ok(new { Message = "Destination restored successfully." });
        }


        // -------------Photos APIs-----------------

        [HttpGet("{destinationId:int}/photos")]
        public async Task<IActionResult> GetPhotos(int destinationId)
        {
            var photos = await _photoRepo.GetByEntityAsync(destinationId, EntityType.Destination);
            return Ok(_mapper.Map<IEnumerable<PhotoResponseDto>>(photos));
        }

        [HttpPost("{destinationId:int}/media")]
        [RequestSizeLimit(100 * 1024 * 1024)]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> UploadMedia(int destinationId, [FromForm] PhotoUploadDto dto)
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
                EntityId = destinationId,
                EntityType = EntityType.Destination,
                Title = dto.Title,
                Photo = url,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _photoRepo.AddAsync(media);

            return CreatedAtAction(nameof(GetPhotos),
                new { destinationId },
                _mapper.Map<PhotoResponseDto>(media));
        }

        [HttpDelete("{destinationId:int}/media/{mediaId:int}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> DeleteMedia(int destinationId, int mediaId)
        {
            var media = await _photoRepo.GetByIdAsync(mediaId);
            if (media == null || media.EntityId != destinationId || media.EntityType != EntityType.Destination)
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