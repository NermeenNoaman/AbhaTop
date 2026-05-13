using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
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
        public async Task<IActionResult> Create([FromForm] CreateTransportationDTO dto) // استخدام [FromForm]
        {
            var transportation = _mapper.Map<Transportation>(dto);

            if (dto.File != null)
            {
                // رفع الصورة للمجلد المحلي (SmarterASP)
                transportation.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
            }

            await _repository.AddAsync(transportation);
            return Ok(_mapper.Map<TransportationResponseDTO>(transportation));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateTransportationDTO dto) // استخدام [FromForm]
        {
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            _mapper.Map(dto, transportation);

            if (dto.File != null)
            {
                // تحديث الصورة لو المسؤول رفع صورة جديدة
                transportation.MainImage = await _fileUploadService.UploadImageAsync(dto.File);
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

            transportation.IsDeleted = true;
            _repository.Update(transportation);

            return Ok(new { Message = "Transportation deleted successfully." });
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
