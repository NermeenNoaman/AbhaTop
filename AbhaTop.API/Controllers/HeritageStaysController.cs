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
    public class HeritageStaysController : ControllerBase
    {
        private readonly IHeritageStayRepository _repository;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext  _context;

        public HeritageStaysController(
            IHeritageStayRepository repository,
            IMapper mapper,
            ApplicationDbContext context)
        {
            _repository = repository;
            _mapper = mapper;
            _context = context;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] HeritageStayQueryParameters parameters)
        {
            var (heritageStays, totalCount) = await _repository.GetAllWithPhotosAsync(parameters);
            var mappedData = _mapper.Map<IEnumerable<HeritageStayResponseDto>>(heritageStays);

            return Ok(new PagedResult<HeritageStayResponseDto>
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
            var heritageStay = await _repository.GetByIdWithPhotosAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            return Ok(_mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create(CreateHeritageStayDto dto)
        {
            var heritageStay = _mapper.Map<HeritageStay>(dto);
            await _repository.AddAsync(heritageStay);

            return CreatedAtAction(nameof(GetById),
                new { id = heritageStay.Id },
                _mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, UpdateHeritageStayDto dto)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            _mapper.Map(dto, heritageStay);
            _repository.Update(heritageStay);

            return Ok(_mapper.Map<HeritageStayResponseDto>(heritageStay));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            heritageStay.IsDeleted = true;
            _repository.Update(heritageStay);

            return Ok(new { Message = "Heritage Stay deleted successfully." });
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.HeritageStays
                .IgnoreQueryFilters()
                .Where(h => h.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<HeritageStayResponseDto>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var heritageStay = await _context.HeritageStays
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(h => h.Id == id && h.IsDeleted);

            if (heritageStay == null)
                return NotFound($"Deleted heritage stay with ID {id} not found.");

            heritageStay.IsDeleted = false;
            _repository.Update(heritageStay);

            return Ok(new { Message = "Heritage Stay restored successfully." });
        }
    }
}
