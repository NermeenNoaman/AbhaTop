using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class SouvenirsController : ControllerBase
    {
        private readonly IGenericRepository<Souvenir> _souvenirRepo;
        private readonly IMapper _mapper;

        public SouvenirsController(IGenericRepository<Souvenir> souvenirRepo, IMapper mapper)
        {
            _souvenirRepo = souvenirRepo;
            _mapper = mapper;
        }

        [AllowAnonymous]
        [HttpGet("all")]
        public async Task<ActionResult<IEnumerable<SouvenirDTO>>> GetAll()
        {
            var items = await _souvenirRepo.GetAllAsync();
            var result = _mapper.Map<IEnumerable<SouvenirDTO>>(items);
            return Ok(result);
        }

        // الفلتر المظبوط بناءً على TypeAr و TypeEn
        [AllowAnonymous]
        [HttpGet("filter")]
        public async Task<ActionResult> GetFilteredSouvenirs(
            [FromQuery] string? type, // الفئة اللي السائح هيختارها
            [FromQuery] decimal? minPrice,
            [FromQuery] decimal? maxPrice)
        {
            // جلب البيانات من الـ Repository
            var query = await _souvenirRepo.GetAllAsync();
            var items = query.AsQueryable();

            // 1. الفلترة حسب النوع (بندور في العربي والإنجليزي عشان نضمن النتيجة)
            if (!string.IsNullOrEmpty(type) && type != "كل الفئات" && type != "All")
            {
                // بنستخدم TypeAr و TypeEn زي ما هما في الـ Entity بتاعتك
                items = items.Where(s => s.TypeAr == type || s.TypeEn == type);
            }

            // 2. الفلترة حسب السعر (Price هو الاسم المظبوط عندك)
            if (minPrice.HasValue)
            {
                items = items.Where(s => s.Price >= minPrice.Value);
            }

            if (maxPrice.HasValue)
            {
                items = items.Where(s => s.Price <= maxPrice.Value);
            }

            var result = _mapper.Map<IEnumerable<SouvenirDTO>>(items.ToList());
            return Ok(result);
        }

        [Authorize(Roles = "Admin")]
        [HttpPost("create")]
        public async Task<ActionResult<SouvenirDTO>> Create([FromBody] SouvenirDTO dto)
        {
            var item = _mapper.Map<Souvenir>(dto);
            await _souvenirRepo.AddAsync(item);
            return Ok(_mapper.Map<SouvenirDTO>(item));
        }

        [Authorize(Roles = "Admin")]
        [HttpPut("update/{id}")]
        public async Task<IActionResult> Update(int id, [FromBody] SouvenirDTO dto)
        {
            if (id != dto.Id) return BadRequest("ID mismatch");

            var existingItem = await _souvenirRepo.GetByIdAsync(id);
            if (existingItem == null) return NotFound(new { Message = "Souvenir not found" });

            _mapper.Map(dto, existingItem);
            _souvenirRepo.Update(existingItem);

            return NoContent();
        }

        [Authorize(Roles = "Admin")]
        [HttpDelete("delete/{id}")]
        public async Task<IActionResult> Delete(int id)
        {
            var item = await _souvenirRepo.GetByIdAsync(id);
            if (item == null) return NotFound();

            _souvenirRepo.Delete(item);
            return NoContent();
        }
    }
}