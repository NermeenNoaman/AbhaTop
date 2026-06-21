using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    // تأمين الكنترولر بالكامل لقراءة وفك تشفير الـ JWT Token المبعوث من الفرونت إند
    [Authorize(AuthenticationSchemes = JwtBearerDefaults.AuthenticationScheme)]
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

        // 1. GET ALL: جلب وسائل المواصلات النشطة (متاح للجميع)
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

        // 2. CREATE: إضافة سيارة جديدة (أدمن وموظف)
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

        // 3. UPDATE: تعديل بيانات السيارة وتنظيف كلاوديناري
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateTransportationDTO dto)
        {
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            string oldImagePath = transportation.MainImage ?? "";

            _mapper.Map(dto, transportation);

            if (dto.File != null)
            {
                if (!string.IsNullOrEmpty(oldImagePath) && oldImagePath.Contains("cloudinary.com"))
                {
                    await _fileUploadService.DeleteImageAsync(oldImagePath);
                }

                transportation.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }
            else
            {
                transportation.MainImage = oldImagePath;
            }

            _repository.Update(transportation);
            return Ok(_mapper.Map<TransportationResponseDTO>(transportation));
        }

        // 4. DELETE: حذف السيارة نهائياً وتطهير ميديا كلاوديناري فوراً بالـ Public ID
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var transportation = await _context.Transportations
                .FirstOrDefaultAsync(t => t.Id == id && !t.IsDeleted);

            if (transportation == null)
                return NotFound($"Transportation with ID {id} not found.");

            // تدمير الصورة من كلاوديناري تماماً
            if (!string.IsNullOrEmpty(transportation.MainImage) && transportation.MainImage.Contains("cloudinary.com"))
            {
                try
                {
                    var uri = new System.Uri(transportation.MainImage);
                    var segments = uri.AbsolutePath.Split('/');
                    var folderAndFile = segments[segments.Length - 2] + "/" + System.IO.Path.GetFileNameWithoutExtension(segments[segments.Length - 1]);

                    await _fileUploadService.DeleteImageAsync(folderAndFile);
                }
                catch { }
            }

            // تحويل الحالة وتصفير الحقل في قاعدة البيانات
            transportation.IsDeleted = true;
            transportation.MainImage = null;

            _context.Transportations.Update(transportation);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "Transportation deleted successfully and its image asset purged cleanly from Cloudinary." });
        }
    }
}