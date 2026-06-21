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

            // 🎯 قفش رابط الصورة الحالي قبل ما المابينج يغير البيانات لضمان تنظيفه
            string oldImagePath = equipment.MainImage ?? "";

            // تحديث البيانات الأساسية
            _mapper.Map(dto, equipment);

            if (dto.PhotoFile != null)
            {
                // 💡 التعديل السحري: طرد الصورة القديمة فوراً من كلاوديناري لو كانت مرفوعة أونلاين فعلياً
                if (!string.IsNullOrEmpty(oldImagePath) && oldImagePath.Contains("cloudinary.com"))
                {
                    await _fileUploadService.DeleteImageAsync(oldImagePath);
                }

                // رفع الصورة الجديدة وحفظ الرابط الحديث في قاعدة البيانات
                equipment.MainImage = await _fileUploadService.UploadImageAsync(dto.PhotoFile);
            }
            else
            {
                // إذا لم يتم رفع ملف جديد، نحتفظ بالرابط القديم كما هو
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

            // 🎯 التعديل السحري: مسح الصورة فيزيائياً من سيرفر كلاوديناري فوراً لو الرابط ينتمي له
            if (!string.IsNullOrEmpty(equipment.MainImage) && equipment.MainImage.Contains("cloudinary.com"))
            {
                await _fileUploadService.DeleteImageAsync(equipment.MainImage);
            }

            // الحفاظ على السجل النصي للإحصائيات في الداتابيز (Soft Delete) وتصفير خانة الصورة تماماً بالملي
            equipment.IsDeleted = true;
            equipment.MainImage = null; // 👈 تصبح null في الداتابيز لضمان نظافة البيانات كما طلبتِ

            _repository.Update(equipment);
            return Ok(new { Message = "Equipment deleted softly, and its physical image asset was permanently wiped from storage." });
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            // 1. جلب المعدات المعلمة كمحذوفة فقط مع تجاهل الفلاتر العامة
            var data = await _context.Equipments
                .IgnoreQueryFilters()
                .Where(e => e.IsDeleted)
                .ToListAsync();

            // 🎯 التأمين الاحترافي: لو أي معدة ممسوحة صورتها أصبحت NULL في الداتابيز، 
            // بنحقن مكانها خامة افتراضية فوراً قبل الـ Mapper لمنع الـ NullReferenceException والكراش
            foreach (var item in data)
            {
                if (string.IsNullOrEmpty(item.MainImage))
                {
                    item.MainImage = "deleted_asset.jpg"; // تقدري تغيريها لـ default_product.jpg حسب رغبتكِ
                }
            }

            // 2. تحويل الداتا النظيفة والمؤمنة للـ DTO بأمان تام زيرو كراش
            var equipmentDtos = _mapper.Map<IEnumerable<EquipmentResponseDto>>(data);
            return Ok(equipmentDtos);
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

            // تأمين الاستعادة: لو راجع وصورته ممسوحة أو null، بنديله خامة افتراضية للشاشات النشطة
            if (equipment.MainImage == "deleted_asset.jpg" || string.IsNullOrEmpty(equipment.MainImage))
            {
                equipment.MainImage = "default_product.jpg";
            }

            _repository.Update(equipment);
            return Ok(new { Message = "Equipment restored successfully." });
        }
    }
}