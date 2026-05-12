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
        private readonly IFileUploadService _fileUploadService;

        public DestinationsController(IDestinationRepository destinationRepository, IMapper mapper, ApplicationDbContext context, IFileUploadService fileUploadService)
        {
            _destinationRepository = destinationRepository;
            _mapper = mapper;
            _context = context;
            _fileUploadService = fileUploadService;
        }

        // 1. GET ALL: Public access to see all destinations from all guides
        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] DestinationQueryParameters parameters)
        {
            var (destinations, totalCount) = await _destinationRepository.GetAllWithPhotosAsync(parameters);
            var destinationDtos = _mapper.Map<IEnumerable<DestinationResponseDto>>(destinations);

            var result = new PagedResult<DestinationResponseDto>
            {
                Data = destinationDtos,
                TotalCount = totalCount,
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
            var destination = await _context.Destinations
                .Include(d => d.Guide)
                .ThenInclude(g => g.User)
                .Include(d => d.EntitiesPhotos)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (destination == null) return NotFound();

            var dto = _mapper.Map<DestinationResponseDto>(destination);

            // Populate Guide Info for the public view
            dto.GuideName = destination.Guide.NameAr;
            dto.GuidePhoto = destination.Guide.ProfilePhoto;

            return Ok(dto);
        }

        // 4. MY DESTINATIONS: Private access for the logged-in Guide to see their own data in Dashboard
        [HttpGet("my-destinations")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetMyDestinations()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null) return NotFound("Guide profile not found.");

            var destinations = await _context.Destinations
                .Where(d => d.GuideId == guide.GuideId && !d.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<DestinationResponseDto>>(destinations));
        }

        // 5. CREATE: Authorized guides only
        [HttpPost]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Create([FromForm] CreateDestinationDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null) return Unauthorized("User must be a registered guide.");

            var destination = _mapper.Map<Destination>(dto);
            destination.GuideId = guide.GuideId;

            if (dto.PhotoFile != null)
            {
                var contentType = dto.PhotoFile.ContentType.ToLower();

                // Check if the file is a video to upload to Cloudinary
                if (contentType.Contains("video"))
                {
                    destination.MainPhoto = await _fileUploadService.UploadVideoAsync(dto.PhotoFile);
                }
                else
                {
                    // If it's an image, it will use the default local upload
                    destination.MainPhoto = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
                }
            }

            await _destinationRepository.AddAsync(destination);
            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        // 6. UPDATE: Ensure guide only edits their own destination
        [HttpPut("{id}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateDestinationDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var destination = await _destinationRepository.GetByIdAsync(id);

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
        [Authorize(Roles = "TourGuide,Admin")]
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

        // 9. RESTORE: Recover soft-deleted items
        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "TourGuide,Admin")]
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
    }
}