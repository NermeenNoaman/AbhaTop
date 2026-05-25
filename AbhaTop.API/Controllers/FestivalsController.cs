using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using AutoMapper;
using AbhaTop.Domain.Models.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FestivalsController: ControllerBase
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
            if (dto.File != null)
            {
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    // رفعه كفيديو على Cloudinary
                    festival.Image = await _fileUpload.UploadVideoAsync(dto.File);
                }
                else
                {
                    // رفعه كصورة على السيرفر المحلي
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

            _mapper.Map(dto, festival);

            if (dto.File != null)
            {
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    festival.Image = await _fileUpload.UploadVideoAsync(dto.File);
                }
                else
                {
                    festival.Image = await  _fileUpload.UploadImageAsync(dto.File);
                }
            }

            _repository.Update(festival);
            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");
            festival.IsDeleted = true;
            _repository.Update(festival);

            return Ok(new { Message = "Festival deleted successfully." });
        }


        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Festivals
                .IgnoreQueryFilters()
                .Where(f => f.IsDeleted)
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


        // -------------Photos APIs-----------------

        [HttpGet("{festivalId:int}/photos")]
        public async Task<IActionResult> GetPhotos(int festivalId)
        {
            var photos = await _photoRepo.GetByEntityAsync(festivalId, EntityType.Festival);
            return Ok(_mapper.Map<IEnumerable<PhotoResponseDto>>(photos));
        }

        [HttpPost("{festivalId:int}/media")]
        [RequestSizeLimit(100 * 1024 * 1024)] // 100MB عشان الفيديو
        //[Authorize (Roles ="Admin, Employee")]
        public async Task<IActionResult> UploadMedia(int festivalId, [FromForm] PhotoUploadDto dto)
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
                EntityId = festivalId,
                EntityType = EntityType.Festival,
                Title = dto.Title,
                Photo = url,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _photoRepo.AddAsync(media);

            return CreatedAtAction(nameof(GetPhotos),
                new { festivalId },
                _mapper.Map<PhotoResponseDto>(media));
        }


        [HttpDelete("{festivalId:int}/media/{mediaId:int}")]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> DeleteMedia(int festivalId, int mediaId)
        {
            var media = await _photoRepo.GetByIdAsync(mediaId);
            if (media == null || media.EntityId != festivalId
                              || media.EntityType != EntityType.Festival)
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
