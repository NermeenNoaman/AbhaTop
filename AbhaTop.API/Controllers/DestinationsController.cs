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
    [Authorize]
    public class DestinationsController : ControllerBase
    {
        private readonly IGenericRepository<Destination> _destinationRepo;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;

        public DestinationsController(
            IGenericRepository<Destination> destinationRepo,
            IMapper mapper,
            ApplicationDbContext context)
        {
            _destinationRepo = destinationRepo;
            _mapper = mapper;
            _context = context;
        }

        // 1. عرض كل الواجهات (لكل المرشدين)
        [AllowAnonymous]
        [HttpGet("all-public")]
        public async Task<ActionResult> GetAllPublicDestinations()
        {
            var destinations = await _context.Destinations
                .Include(d => d.Guide)
                .Select(d => new {
                    d.Id,
                    d.TitleAr,
                    d.TitleEn,
                    d.DescriptionAr,
                    d.DescriptionEn,
                    Photo = d.MainPhoto, // تم التعديل لـ MainPhoto
                    d.Price,
                    GuideName = d.Guide.NameAr,
                    GuideId = d.GuideId,
                    GuideProfilePic = d.Guide.ProfilePhoto
                })
                .ToListAsync();

            return Ok(destinations);
        }

        // 2. عرض وجهات مرشد معين
        [AllowAnonymous]
        [HttpGet("guide/{guideId}")]
        public async Task<ActionResult> GetDestinationsByGuide(int guideId)
        {
            var destinations = await _context.Destinations
                .Where(d => d.GuideId == guideId)
                .Select(d => new {
                    d.Id,
                    d.TitleAr,
                    d.MainPhoto, // تم التعديل لـ MainPhoto
                    d.Price,
                    d.DescriptionAr
                })
                .ToListAsync();

            if (destinations == null || !destinations.Any())
            {
                return Ok(new List<object>());
            }

            return Ok(destinations);
        }

        // 3. جلب تفاصيل وجهة واحدة محددة
        [AllowAnonymous]
        [HttpGet("{id}")]
        public async Task<ActionResult> GetDestinationById(int id)
        {
            var destination = await _context.Destinations
                .Include(d => d.Guide)
                .FirstOrDefaultAsync(d => d.Id == id);

            if (destination == null)
            {
                return NotFound(new { Message = "Destination not found" });
            }

            return Ok(new
            {
                destination.Id,
                destination.TitleAr,
                destination.DescriptionAr,
                Photo = destination.MainPhoto, // تم التعديل لـ MainPhoto
                destination.Price,
                GuideName = destination.Guide.NameAr,
                GuideId = destination.GuideId
            });
        }

        // 4. إضافة وجهة جديدة
        [Authorize(Roles = "TourGuide")]
        [HttpPost("create")]
        public async Task<ActionResult> CreateDestination([FromBody] DestinationDTO destinationDto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();

            int userId = int.Parse(userIdString);

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null || !guide.IsApproved)
            {
                return BadRequest(new { Message = "You must be an approved guide to create destinations." });
            }

            var destination = _mapper.Map<Destination>(destinationDto);
            destination.GuideId = guide.GuideId;

            await _destinationRepo.AddAsync(destination);

            return Ok(new { Message = "Destination created and linked to your profile." });
        }

        // 5. تعديل وجهة
        [Authorize(Roles = "TourGuide")]
        [HttpPut("update/{id}")]
        public async Task<IActionResult> UpdateDestination(int id, [FromBody] DestinationDTO destinationDto)
        {
            var existingDestination = await _destinationRepo.GetByIdAsync(id);
            if (existingDestination == null) return NotFound();

            _mapper.Map(destinationDto, existingDestination);
            _destinationRepo.Update(existingDestination);

            return Ok(new { Message = "Destination updated successfully" });
        }

        // 6. حذف وجهة
        [Authorize(Roles = "TourGuide")]
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDestination(int id)
        {
            var destination = await _destinationRepo.GetByIdAsync(id);
            if (destination == null) return NotFound();

            _destinationRepo.Delete(destination);

            return Ok(new { Message = "Destination deleted successfully" });
        }
    }
}