using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class HeritageStaysController : ControllerBase
    {
        private readonly IHeritageStayRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext  _context;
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
            _photoRepo= photoRepo;
            _fileUpload= fileUpload;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] HeritageStayQueryParameters parameters)
        {
            var heritageStays = await _repository.GetAllAsync(parameters);
            var heritageStayDtos = _mapper.Map<IEnumerable<HeritageStayResponseDto>>(heritageStays.Data);
            var result = new PagedResult<HeritageStayResponseDto>
            {
                Data = heritageStayDtos,
                TotalCount = heritageStays.TotalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };


            return Ok(result);
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            return Ok(_mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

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

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateHeritageStayDto dto)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null) return NotFound();

            _mapper.Map(dto, heritageStay);

            if (dto.PhotoFile != null)
            {
                var contentType = dto.PhotoFile.ContentType.ToLower();
            }

            _repository.Update(heritageStay);
            return Ok(_mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            heritageStay.IsDeleted = true;
            _repository.Update(heritageStay);

            return Ok(new { Message = "Heritage Stay deleted successfully." });
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.HeritageStays
                .IgnoreQueryFilters()
                .Where(h => h.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<HeritageStayResponseDto>>(data));
        }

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

        // -------------Photos APIs-----------------

        [HttpGet("{HeritageStayId:int}/photos")]
        public async Task<IActionResult> GetPhotos(int HeritageStayId)
        {
            var photos = await _photoRepo.GetByEntityAsync(HeritageStayId, EntityType.HeritageStay);
            return Ok(_mapper.Map<IEnumerable<PhotoResponseDto>>(photos));
        }


        [HttpPost("{HeritageStayId:int}/media")]
        [RequestSizeLimit(100 * 1024 * 1024)] // 100MB عشان الفيديو
        [Authorize (Roles ="Admin, Employee")]
        public async Task<IActionResult> UploadMedia(int HeritageStayId, [FromForm] PhotoUploadDto dto)
        {
            string url;
            MediaType mediaType;

            // بنعرف النوع من الـ ContentType
            if (dto.File.ContentType.StartsWith("video/"))
            {
                url = await _fileUpload.UploadVideoAsync(dto.File); // Cloudinary
                mediaType = MediaType.Video;
            }
            else if (dto.File.ContentType.StartsWith("image/"))
            {
                url = await _fileUpload.UploadImageAsync(dto.File); // wwwroot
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
            if (media == null || media.EntityId != HeritageStayId
                              || media.EntityType != EntityType.HeritageStay)
                return NotFound("Media not found.");

            // بنشيل من الـ storage الصح
            if (media.MediaType == MediaType.Video)
                await _fileUpload.DeleteVideoAsync(media.Photo);
            else
                await _fileUpload.DeleteImageAsync(media.Photo);

            _photoRepo.Delete(media);
            return NoContent();
        }
    }
}
