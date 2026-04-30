using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Repositories;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FestivalsController: ControllerBase
    {
        private readonly IFestivalRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;
        private readonly IFileUploadService _fileUploadService;

        public FestivalsController(IFestivalRepository repository, IMapper mapper, ApplicationDbContext context, IFileUploadService fileUploadService)
        {
            _repository = repository;
            _mapper = mapper;
            _context = context;
            _fileUploadService = fileUploadService;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] FestivalQueryParameters parameters)
        {
            var (festivals, totalCount) = await _repository.GetAllWithPhotosAsync(parameters);
            var mappedData = _mapper.Map<IEnumerable<FestivalResponseDto>>(festivals);

            return Ok(new PagedResult<FestivalResponseDto>
            {
                Data = mappedData,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            });
        }

        [HttpGet("{id}")]
        [AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var festival = await _repository.GetByIdWithPhotosAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create([FromForm] CreateFestivalDto dto)
        {
            var festival = _mapper.Map<Festival>(dto);
            if (dto.File != null)
            {
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    // رفعه كفيديو على Cloudinary
                    festival.Image = await _fileUploadService.UploadVideoAsync(dto.File);
                }
                else
                {
                    // رفعه كصورة على السيرفر المحلي
                    festival.Image = await _fileUploadService.UploadImageAsync(dto.File);
                }
            }
            await _repository.AddAsync(festival);

            return CreatedAtAction(nameof(GetById),
                new { id = festival.Id },
                _mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromForm] UpdateFestivalDto dto)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            _mapper.Map(dto, festival);

            if (dto.File != null)
            {
                var contentType = dto.File.ContentType.ToLower();
                if (contentType.Contains("video"))
                {
                    festival.Image = await _fileUploadService.UploadVideoAsync(dto.File);
                }
                else
                {
                    festival.Image = await _fileUploadService.UploadImageAsync(dto.File);
                }
            }

            _repository.Update(festival);
            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");
            festival.IsDeleted = true;
            _repository.Update(festival);

            return Ok(new { Message = "Festival deleted successfully." });
        }


        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Festivals
                .IgnoreQueryFilters()
                .Where(f => f.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<FestivalResponseDto>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var festival = await _context.Festivals
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(f => f.Id == id && f.IsDeleted);

            if (festival == null)
                return NotFound($"Deleted festival with ID {id} not found.");

            festival.IsDeleted = false;
            _repository.Update(festival);

            return Ok(new { Message = "Festival restored successfully." });
        }
    }
}
