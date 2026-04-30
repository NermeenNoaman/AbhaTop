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
        public DestinationsController(IDestinationRepository destinationRepository, IMapper mapper,ApplicationDbContext context, IFileUploadService fileUploadService)
        {
            _destinationRepository = destinationRepository;
            _mapper = mapper;
            _context = context;
            _fileUploadService = fileUploadService;
        }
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

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var destination = await _destinationRepository.GetByIdWithPhotosAsync(id);
            if (destination == null)
                return NotFound($"Destination with ID {id} not found.");

            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        [HttpPost]
        [Authorize(Roles = "TourGuide")] // المرشد فقط هو من ينشئ
        public async Task<IActionResult> Create([FromForm] CreateDestinationDto dto)
        {
            // 1. جلب بيانات المرشد الحالي من الـ Token
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null) return Unauthorized("يجب أن تكون مرشداً مسجلاً لإضافة وجهة.");

            var destination = _mapper.Map<Destination>(dto);
            destination.GuideId = guide.GuideId; // ربط الوجهة بالمرشد الحالي

            // 2. رفع الصورة
            if (dto.PhotoFile != null)
            {
                destination.MainPhoto = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
            }

            await _destinationRepository.AddAsync(destination);
            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateDestinationDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var destination = await _destinationRepository.GetByIdAsync(id);

            if (destination == null) return NotFound();

            // تأكيد أن المرشد يحاول تعديل وجهته الخاصة وليس وجهة شخص آخر
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (destination.GuideId != guide?.GuideId) return Forbid("لا تملك صلاحية تعديل هذه الوجهة.");

            _mapper.Map(dto, destination);

            if (dto.PhotoFile != null)
            {
                destination.MainPhoto = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
            }

            _destinationRepository.Update(destination);
            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "TourGuide,Admin")] // المرشد أو الأدمن يقدر يحذف
        public async Task<IActionResult> Delete(int id)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination == null) return NotFound();

            // فحص الصلاحية (صاحب الوجهة أو أدمن)
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();

            if (destination.GuideId != guide?.GuideId && !userRoles.Contains("Admin"))
                return Forbid();

            destination.IsDeleted = true;
            _destinationRepository.Update(destination);
            return Ok(new { Message = "تم حذف الوجهة بنجاح." });
        }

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
            return Ok(new { Message = "تم استعادة الوجهة بنجاح." });
        }

    }
}