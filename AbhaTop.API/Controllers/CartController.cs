using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Entities;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Mvc;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CartController : ControllerBase
    {
        private readonly ICartRepository _cartRepo;
        private readonly IMapper _mapper;

        public CartController(ICartRepository cartRepo, IMapper mapper)
        {
            _cartRepo = cartRepo;
            _mapper = mapper;
        }

        // 1. Get user's cart
        // GET: api/Cart/user/5
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<CartDTO>> GetCart(int userId)
        {
            var cart = await _cartRepo.GetCartByUserIdAsync(userId);
            if (cart == null)
            {
                return NotFound(new { Message = "Cart is empty or not found" });
            }

            return Ok(_mapper.Map<CartDTO>(cart));
        }

        // 2. Add item to cart (This handles the quantity from your frontend counter)
        // POST: api/Cart/add
        [HttpPost("add")]
        public async Task<IActionResult> AddToCart([FromBody] CartItemDTO itemDto)
        {
            // We assume the UserId comes from the logged-in user (for now we can pass it or use a fixed one)
            // Let's assume the DTO will carry the info needed.
            // For testing, I'll use a placeholder UserId = 1, we can adjust this later with Authentication
            int userId = 1;

            var item = _mapper.Map<CartItem>(itemDto);

            await _cartRepo.AddItemToCartAsync(userId, item);

            return Ok(new { Message = "Item added to cart successfully" });
        }

        // 3. Remove specific item from cart
        // DELETE: api/Cart/item/5
        [HttpDelete("item/{cartItemId}")]
        public async Task<IActionResult> RemoveItem(int cartItemId)
        {
            await _cartRepo.RemoveItemFromCartAsync(cartItemId);
            return Ok(new { Message = "Item removed" });
        }

        // 4. Clear all items from user's cart
        // DELETE: api/Cart/clear/5
        [HttpDelete("clear/{userId}")]
        public async Task<IActionResult> ClearCart(int userId)
        {
            await _cartRepo.ClearCartAsync(userId);
            return Ok(new { Message = "Cart cleared" });
        }
    }
}