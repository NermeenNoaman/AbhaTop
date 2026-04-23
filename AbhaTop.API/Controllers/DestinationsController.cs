using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DestinationsController : ControllerBase
    {
        private readonly IGenericRepository<Destination> _destinationRepo;
        private readonly IMapper _mapper;

        public DestinationsController(IGenericRepository<Destination> destinationRepo, IMapper mapper)
        {
            _destinationRepo = destinationRepo;
            _mapper = mapper;
        }

        // GET: api/Destinations
        [HttpGet]
        public async Task<ActionResult<IEnumerable<DestinationDTO>>> GetAllDestinations()
        {
            var destinations = await _destinationRepo.GetAllAsync();
            var result = _mapper.Map<IEnumerable<DestinationDTO>>(destinations);
            return Ok(result);
        }

        // GET: api/Destinations/5
        [HttpGet("{id}")]
        public async Task<ActionResult<DestinationDTO>> GetDestinationById(int id)
        {
            var destination = await _destinationRepo.GetByIdAsync(id);

            if (destination == null)
            {
                return NotFound(new { Message = "Destination not found" });
            }

            return Ok(_mapper.Map<DestinationDTO>(destination));
        }

        // POST: api/Destinations
        [HttpPost]
        public async Task<ActionResult<DestinationDTO>> CreateDestination([FromBody] DestinationDTO destinationDto)
        {
            if (destinationDto == null) return BadRequest();

            // Map DTO to Entity
            var destination = _mapper.Map<Destination>(destinationDto);

            // Add and Save through Repository
            await _destinationRepo.AddAsync(destination);

            // Map back to DTO to return the created object with its New ID
            var result = _mapper.Map<DestinationDTO>(destination);
            return CreatedAtAction(nameof(GetDestinationById), new { id = result.Id }, result);
        }

        // PUT: api/Destinations/5
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateDestination(int id, [FromBody] DestinationDTO destinationDto)
        {
            if (id != destinationDto.Id) return BadRequest("ID mismatch");

            var existingDestination = await _destinationRepo.GetByIdAsync(id);
            if (existingDestination == null) return NotFound();

            // Map updated values
            _mapper.Map(destinationDto, existingDestination);

            _destinationRepo.Update(existingDestination);

            return NoContent();
        }

        // DELETE: api/Destinations/5
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteDestination(int id)
        {
            var destination = await _destinationRepo.GetByIdAsync(id);
            if (destination == null) return NotFound();

            _destinationRepo.Delete(destination);

            return NoContent();
        }
    }
}