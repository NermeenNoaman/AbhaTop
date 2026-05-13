using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.AbhaTop.Application.DTOs;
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
    [Route("api/[controller]")]
    [ApiController]
    public class SouvenirsController : ControllerBase
    {
        private readonly IGenericRepository<Souvenir> _souvenirRepo;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;

        public SouvenirsController(IGenericRepository<Souvenir> souvenirRepo, IMapper mapper, ApplicationDbContext context)
        {
            _souvenirRepo = souvenirRepo;
            _mapper = mapper;
            _context = context;
        }

        // 1. Get all souvenirs for the store
        [HttpGet]
        [AllowAnonymous]
        public async Task<ActionResult<IEnumerable<SouvenirDTO>>> GetAll([FromQuery] BaseQueryParameters parameters)
        {
            var items = await _souvenirRepo.GetAllAsync(parameters);
            var result = _mapper.Map<IEnumerable<SouvenirDTO>>(items.Data);
            return Ok(result);
        }

        // 2. Add a new souvenir (Product)
        [HttpPost]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<ActionResult<SouvenirDTO>> Create([FromBody] SouvenirDTO dto)
        {
            var item = _mapper.Map<Souvenir>(dto);
            await _souvenirRepo.AddAsync(item);

            var result = _mapper.Map<SouvenirDTO>(item);
            return Ok(result);
        }

        // 3. Update an existing souvenir (Price, Stock, etc.)
        // PUT: api/Souvenirs/5
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Update(int id, [FromBody] SouvenirDTO dto)
        {
            // Security check: Ensure the ID in URL matches the ID in the body
            if (id != dto.Id) return BadRequest("ID mismatch");

            // Check if the item exists in the database
            var existingItem = await _souvenirRepo.GetByIdAsync(id);
            if (existingItem == null) return NotFound(new { Message = "Souvenir not found" });

            // Use AutoMapper to copy updated values from DTO to the tracked entity
            _mapper.Map(dto, existingItem);

            // Save changes via Generic Repository
            _souvenirRepo.Update(existingItem);

            return NoContent(); // Success (204)
        }

        // 4. Delete a souvenir
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Delete(int id)
        {
            var item = await _souvenirRepo.GetByIdAsync(id);
            if (item == null) return NotFound();

            _souvenirRepo.Delete(item);
            return NoContent();
        }

        [HttpGet("deleted")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetDeleted()
        {
            var data = await _context.Souvenirs
                .IgnoreQueryFilters()
                .Where(t => t.IsDeleted)
                .ToListAsync();

            return Ok(_mapper.Map<IEnumerable<SouvenirDTO>>(data));
        }

        [HttpPatch("restore/{id}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> Restore(int id)
        {
            var souvenir = await _context.Souvenirs
                .IgnoreQueryFilters()
                .FirstOrDefaultAsync(t => t.Id == id && t.IsDeleted);

            if (souvenir == null)
                return NotFound($"Deleted souvenir with ID {id} not found.");

            souvenir.IsDeleted = false;
            _souvenirRepo.Update(souvenir);

            return Ok(new { Message = "Souvenir restored successfully." });
        }
    }
}