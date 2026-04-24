using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Repositories;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FestivalsController: ControllerBase
    {
        private readonly IFestivalRepository _repository;
        private readonly IMapper _mapper;

        public FestivalsController(IFestivalRepository repository, IMapper mapper)
        {
            _repository = repository;
            _mapper = mapper;
        }

        [HttpGet]
        //[AllowAnonymous]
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
        //[AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var festival = await _repository.GetByIdWithPhotosAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpPost]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create(CreateFestivalDto dto)
        {
            var festival = _mapper.Map<Festival>(dto);
            await _repository.AddAsync(festival);

            return CreatedAtAction(nameof(GetById),
                new { id = festival.Id },
                _mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpPut("{id}")]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, UpdateFestivalDto dto)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");

            _mapper.Map(dto, festival);
            _repository.Update(festival);

            return Ok(_mapper.Map<FestivalResponseDto>(festival));
        }

        [HttpDelete("{id}")]
        //[Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var festival = await _repository.GetByIdAsync(id);
            if (festival == null)
                return NotFound($"Festival with ID {id} not found.");
            // ✅ Soft Delete
            festival.IsDeleted = true;
            _repository.Update(festival);

            return Ok(new { Message = "Festival deleted successfully." });
        }

    }
}
