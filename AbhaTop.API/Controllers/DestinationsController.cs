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

        // 1. GET ALL: Public access to see all destinations from all guides
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] DestinationQueryParameters parameters)
        {
            var destinations = await _destinationRepository.GetAllAsync(parameters);
            var destinationDtos = _mapper.Map<IEnumerable<DestinationResponseDto>>(destinations.Data);
            var result = new PagedResult<DestinationResponseDto>
            {
                Data = destinationDtos,
                TotalCount = destinations.TotalCount,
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

            var dtos = _mapper.Map<IEnumerable<DestinationResponseDto>>(destinations);

            // Manually mapping Guide details if AutoMapper profile is not fully configured
            foreach (var dto in dtos)
            {
                var guide = destinations.First(d => d.GuideId == dto.GuideId).Guide;
                dto.GuideName = guide.NameAr;
                dto.GuidePhoto = guide.ProfilePhoto;
            }

            return Ok(dtos);
        }

        // 3. GET BY ID: Public access to view detailed information of a single destination
        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination is null) return NotFound($"Destination with ID {id} not found.");
            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        // 5. CREATE: Authorized guides only
        [HttpPost]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Create(CreateDestinationDto dto)
        {
            var guideId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var destination = _mapper.Map<Destination>(dto);
            destination.GuideId = guideId; // بياخده من التوكن

            await _destinationRepository.AddAsync(destination);
            return CreatedAtAction(nameof(GetById), new { id = destination.Id },
                _mapper.Map<DestinationResponseDto>(destination));
        }

      
        [HttpPut("{id}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Update(int id, UpdateDestinationDto dto)
        {
            var guideId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination is null) return NotFound($"Destination with ID {id} not found.");

            // بيتأكد إن الـ Destination دي بتاعته هو
            if (destination.GuideId != guideId) return Forbid($"Destination with ID {id} is not owned by the current guide.");

            if (destination == null) return NotFound();

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (destination.GuideId != guide?.GuideId) return Forbid("You do not have permission to edit this destination.");

            // Map existing fields
            _mapper.Map(dto, destination);

            if (dto.PhotoFile != null)
            {
                var contentType = dto.PhotoFile.ContentType.ToLower();

                // Check content type during update as well
                if (contentType.Contains("video"))
                {
                    destination.MainPhoto = await _fileUploadService.UploadVideoAsync(dto.PhotoFile);
                }
                else
                {
                    destination.MainPhoto = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
                }
            }

            _destinationRepository.Update(destination);
            return Ok(_mapper.Map<DestinationResponseDto>(destination));

        }

        // 7. DELETE: Soft delete logic
        [HttpDelete("{id}")]
        [Authorize(Roles = "TourGuide,Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination == null) return NotFound();

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();

            if (destination.GuideId != guide?.GuideId && !userRoles.Contains("Admin"))
                return Forbid();

            destination.IsDeleted = true;
            _destinationRepository.Update(destination);
            return Ok(new { Message = "Destination deleted successfully." });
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

        [HttpGet("your-deleted")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetDeletedForTourGuide()
        {
            var guideId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)!.Value);

            var data = await _context.Destinations
                .IgnoreQueryFilters()
                .Where(d => d.IsDeleted && d.GuideId == guideId)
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

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (destination.GuideId != guide?.GuideId && !User.IsInRole("Admin"))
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
        [RequestSizeLimit(100 * 1024 * 1024)] // 100MB عشان الفيديو
        //[Authorize (Roles ="Admin, Employee")]
        public async Task<IActionResult> UploadMedia(int destinationId, [FromForm] PhotoUploadDto dto)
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
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> DeleteMedia(int destinationId, int mediaId)
        {
            var media = await _photoRepo.GetByIdAsync(mediaId);
            if (media == null || media.EntityId != destinationId
                              || media.EntityType != EntityType.Destination)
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