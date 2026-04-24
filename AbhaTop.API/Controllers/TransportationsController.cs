using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class TransportationsController : ControllerBase
    {
        private readonly ITransportationRepository _repository;
        private readonly IMapper _mapper;

        public TransportationsController(
            ITransportationRepository repository,
            IMapper mapper)
        {
            _repository = repository;
            _mapper = mapper;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] TransportationQueryParameters parameters)
        {
            var (transportations, totalCount) = await _repository.GetAllAsync(parameters);
            var mappedData = _mapper.Map<IEnumerable<TransportationResponseDTO>>(transportations);

            return Ok(new PagedResult<TransportationResponseDTO >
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
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            return Ok(_mapper.Map<TransportationResponseDTO>(transportation));
        }

        [HttpPost]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create(CreateTransportationDTO dto)
        {
            var transportation = _mapper.Map<Transportation>(dto);
            await _repository.AddAsync(transportation);

            return CreatedAtAction(nameof(GetById),
                new { id = transportation.Id },
                _mapper.Map<TransportationResponseDTO>(transportation));
        }

        [HttpPut("{id}")]
        //[Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, UpdateTransportationDTO dto)
        {
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            _mapper.Map(dto, transportation);
            _repository.Update(transportation);

            return Ok(_mapper.Map<TransportationResponseDTO>(transportation));
        }

        [HttpDelete("{id}")]
        //[Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var transportation = await _repository.GetByIdAsync(id);
            if (transportation == null || transportation.IsDeleted)
                return NotFound($"Transportation with ID {id} not found.");

            transportation.IsDeleted = true;
            _repository.Update(transportation);

            return Ok(new { Message = "Transportation deleted successfully." });
        }
    }
    }
