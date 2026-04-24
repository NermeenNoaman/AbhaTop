using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class HeritageStaysController : ControllerBase
    {
        private readonly IHeritageStayRepository _repository;
        private readonly IMapper _mapper;

        public HeritageStaysController(
            IHeritageStayRepository repository,
            IMapper mapper)
        {
            _repository = repository;
            _mapper = mapper;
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
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var heritageStay = await _repository.GetByIdAsync(id);
            if (heritageStay == null)
                return NotFound($"Heritage Stay with ID {id} not found.");

            heritageStay.IsDeleted = true;
            _repository.Update(heritageStay);

            return Ok(new { Message = "Heritage Stay deleted successfully." });
        }
    }
}
