// AbhaTop.API/Controllers/EquipmentsController.cs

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

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class EquipmentsController : ControllerBase
    {
        private readonly IEquipmentRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IFileUploadService _fileUploadService;

        public EquipmentsController(
            IEquipmentRepository repository,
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
        public async Task<IActionResult> GetAll([FromQuery] EquipmentQueryParameters parameters)
        {
            var (equipments, totalCount) = await _repository.GetAllWithPhotosAsync(parameters);
            var mappedData = _mapper.Map<IEnumerable<EquipmentResponseDto>>(equipments);

            return Ok(new PagedResult<EquipmentResponseDto>
            {
                Data = mappedData,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            });
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create([FromForm] CreateEquipmentDto dto)
        {
            var equipment = _mapper.Map<Equipment>(dto);

            // رفع الصورة وحفظ المسار في MainImage
            if (dto.PhotoFile != null)
            {
                equipment.MainImage = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
            }

            await _repository.AddAsync(equipment);
            return Ok(_mapper.Map<EquipmentResponseDto>(equipment));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateEquipmentDto dto)
        {
            var equipment = await _repository.GetByIdAsync(id);
            if (equipment == null)
                return NotFound($"Equipment with ID {id} not found.");

            // تحديث البيانات الأساسية
            _mapper.Map(dto, equipment);

            // لو في صورة جديدة ارفعيها وحديثي الـ MainImage
            if (dto.PhotoFile != null)
            {
                equipment.MainImage = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
            }

            _repository.Update(equipment);
            return Ok(_mapper.Map<EquipmentResponseDto>(equipment));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var equipment = await _repository.GetByIdAsync(id);
            if (equipment == null)
                return NotFound($"Equipment with ID {id} not found.");

            equipment.IsDeleted = true;
            _repository.Update(equipment);

            return Ok(new { Message = "Equipment deleted successfully." });
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Equipments
                .IgnoreQueryFilters()
                .Where(e => e.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<EquipmentResponseDto>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var equipment = await _context.Equipments
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(e => e.Id == id && e.IsDeleted);

            if (equipment == null)
                return NotFound($"Deleted equipment with ID {id} not found.");

            equipment.IsDeleted = false;
            _repository.Update(equipment);

            return Ok(new { Message = "Equipment restored successfully." });
        }
    }
}