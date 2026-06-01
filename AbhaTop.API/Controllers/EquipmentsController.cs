// AbhaTop.API/Controllers/EquipmentsController.cs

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
            var equipments = await _repository.GetAllAsync(parameters);
            var equipmentDtos = _mapper.Map<IEnumerable<EquipmentResponseDto>>(equipments.Data);
            var result = new PagedResult<EquipmentResponseDto>
            {
                Data = equipmentDtos,
                TotalCount = equipments.TotalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };


            return Ok(result);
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

            string oldImagePath = equipment.MainImage;

            // تحديث البيانات الأساسية
            _mapper.Map(dto, equipment);

            if (dto.PhotoFile != null)
            {
                // 🎯 التعديل السحري 1: مسح الصورة القديمة من السيرفر فوراً قبل رفع الجديدة لمنع التراكم
                if (!string.IsNullOrEmpty(oldImagePath))
                {
                    await _fileUploadService.DeleteImageAsync(oldImagePath);
                }

                equipment.MainImage = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
            }
            else
            {
                equipment.MainImage = oldImagePath;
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

            // 🎯 التعديل السحري 2: مسح الصورة فيزيائياً من السيرفر فوراً لتوفير المساحة
            if (!string.IsNullOrEmpty(equipment.MainImage))
            {
                await _fileUploadService.DeleteImageAsync(equipment.MainImage);
            }

            // الحفاظ على السجل النصي للإحصائيات في الداتابيز وتصفير خانة الصورة
            equipment.IsDeleted = true;
            equipment.MainImage = null; // 👈 تصبح null في الداتابيز بالملي كما طلبتِ

            _repository.Update(equipment);
            return Ok(new { Message = "Equipment deleted softly, and its physical image asset was permanently wiped from storage." });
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