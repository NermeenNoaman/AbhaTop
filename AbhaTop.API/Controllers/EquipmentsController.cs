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
    public class EquipmentsController : ControllerBase
    {
        private readonly IEquipmentRepository _repository;
        private readonly IMapper _mapper;

        public EquipmentsController(
            IEquipmentRepository repository,
            IMapper mapper)
        {
            _repository = repository;
            _mapper = mapper;
        }

        [HttpGet]
        [AllowAnonymous]
        public async Task<IActionResult> GetAll([FromQuery] EquipmentQueryParameters parameters)
        {
            var (equipments, totalCount) = await _repository.GetAllWithPhotosAsync(parameters);
            var mappedData = _mapper.Map<IEnumerable<EquipmentResponseDto>>(equipments);

            return Ok(new PagedResult<EquipmentResponseDto>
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
            var equipment = await _repository.GetByIdWithPhotosAsync(id);
            if (equipment == null)
                return NotFound($"Equipment with ID {id} not found.");

            return Ok(_mapper.Map<EquipmentResponseDto>(equipment));
        }

        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Create(CreateEquipmentDto dto)
        {
            var equipment = _mapper.Map<Equipment>(dto);
            await _repository.AddAsync(equipment);

            return CreatedAtAction(nameof(GetById),
                new { id = equipment.Id },
                _mapper.Map<EquipmentResponseDto>(equipment));
        }

        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, UpdateEquipmentDto dto)
        {
            var equipment = await _repository.GetByIdAsync(id);
            if (equipment == null)
                return NotFound($"Equipment with ID {id} not found.");

            _mapper.Map(dto, equipment);
            _repository.Update(equipment);

            return Ok(_mapper.Map<EquipmentResponseDto>(equipment));
        }

        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Delete(int id)
        {
            var equipment = await _repository.GetByIdAsync(id);
            if (equipment == null)
                return NotFound($"Equipment with ID {id} not found.");

            equipment.IsDeleted = true;
            _repository.Update(equipment);

            return Ok(new { Message = "Equipment deleted successfully." });
        }
    }
}
