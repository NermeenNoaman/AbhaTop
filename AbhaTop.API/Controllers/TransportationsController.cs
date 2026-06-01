using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TransportationsController : ControllerBase
    {
        private readonly ITransportationRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IFileUploadService _fileUploadService;

        public TransportationsController(
            ITransportationRepository repository,
            IMapper mapper,
            ApplicationDbContext context,
            IFileUploadService fileUploadService)
        {
            _repository = repository;
            _mapper = mapper;
            _context = context;
            _fileUploadService = fileUploadService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] TransportationQueryParameters parameters)
        {
            var transportations = await _repository.GetAllAsync(parameters);
            var transportationDtos = _mapper.Map<IEnumerable<TransportationResponseDTO>>(transportations.Data);
            var result = new PagedResult<TransportationResponseDTO>
            {
                Data = transportationDtos,
                TotalCount = transportations.TotalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };

            return Ok(result);
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create([FromForm] CreateTransportationDTO dto)
        {
            var transportation = _mapper.Map<Transportation>(dto);

            if (dto.File != null)
            {
                transportation.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }

            await _repository.AddAsync(transportation);
            return Ok(_mapper.Map<TransportationResponseDTO>(transportation));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateTransportationDTO dto)
        {
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            string oldImagePath = transportation.MainImage;

            _mapper.Map(dto, transportation);

            if (dto.File != null)
            {
                // تنظيف صورة السيارة القديمة من السيرفر فوري قبل وضع الجديدة
                if (!string.IsNullOrEmpty(oldImagePath))
                {
                    await _fileUploadService.DeleteImageAsync(oldImagePath);
                }

                transportation.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }
            else
            {
                transportation.MainImage = oldImagePath; // حماية الرابط الأصلي من المسح العشوائي
            }

            _repository.Update(transportation);
            return Ok(_mapper.Map<TransportationResponseDTO>(transportation));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            // 🎯 تنظيف السيرفر فيزيائياً من صورة السيارة المحذوفة فوراً
            if (!string.IsNullOrEmpty(transportation.MainImage))
            {
                await _fileUploadService.DeleteImageAsync(transportation.MainImage);
            }

            transportation.IsDeleted = true;
            transportation.MainImage = null; // تصفير الحقل في قاعدة البيانات مية في المية

            _repository.Update(transportation);
            return Ok(new { Message = "Transportation deleted successfully and its image asset purged." });
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Transportations
                .IgnoreQueryFilters()
                .Where(t => t.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<TransportationResponseDTO>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var transportation = await _context.Transportations
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(t => t.Id == id && t.IsDeleted);

            if (transportation == null)
                return NotFound($"Deleted transportation with ID {id} not found.");

            transportation.IsDeleted = false;
            _repository.Update(transportation);

            return Ok(new { Message = "Transportation restored successfully." });
        }
    }
}