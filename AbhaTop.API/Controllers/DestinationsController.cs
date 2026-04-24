using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DestinationsController : ControllerBase
    {
        private readonly IDestinationRepository _destinationRepository;
        private readonly IMapper _mapper;

        public DestinationsController(IDestinationRepository destinationRepository, IMapper mapper)
        {
            _destinationRepository = destinationRepository;
            _mapper = mapper;
        }
        [HttpGet]
        //[AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] DestinationQueryParameters parameters)
        {
            var (destinations, totalCount) = await _destinationRepository.GetAllWithPhotosAsync(parameters);
            var destinationDtos = _mapper.Map<IEnumerable<DestinationResponseDto>>(destinations);
            var result = new PagedResult<DestinationResponseDto>
            {
                Data = destinationDtos,
                TotalCount = totalCount,
                PageNumber = parameters.PageNumber,
                PageSize = parameters.PageSize
            };

            return Ok(result);
        }

        [HttpGet("{id}")]
        //[AllowAnonymous]
        public async Task<IActionResult> GetById(int id)
        {
            var destination = await _destinationRepository.GetByIdWithPhotosAsync(id);
            if (destination == null)
                return NotFound($"Destination with ID {id} not found.");

            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        [HttpPost]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create(CreateDestinationDto dto)
        {
            var destination = _mapper.Map<Destination>(dto);
            await _destinationRepository.AddAsync(destination);

            return CreatedAtAction(
                nameof(GetById),
                new { id = destination.Id },
                _mapper.Map<DestinationResponseDto>(destination));
        }

        [HttpPut("{id}")]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, UpdateDestinationDto dto)
        {
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination == null)
                return NotFound($"Destination with ID {id} not found.");

            _mapper.Map(dto, destination);
            _destinationRepository.Update(destination);

            return Ok(_mapper.Map<DestinationResponseDto>(destination));
        }

        [HttpDelete("{id}")]
        //[Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var destination = await _destinationRepository.GetByIdAsync(id);
            if (destination == null)
                return NotFound($"Destination with ID {id} not found.");

            // ✅ Soft Delete
            destination.IsDeleted = true;
            _destinationRepository.Update(destination);

            return Ok(new { Message = "Destination deleted successfully." });
        }

    }
}