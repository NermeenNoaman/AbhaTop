using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Tourist")] // Only Tourists can access cart operations
    public class CartController : ControllerBase
    {
        private readonly ICartRepository _cartRepo;
        private readonly IMapper _mapper;
        private readonly ApplicationDbContext _context;

        public CartController(ICartRepository cartRepo, IMapper mapper, ApplicationDbContext context)
        {
            _cartRepo = cartRepo;
            _mapper = mapper;
            _context = context;
        }

        // Helper to get the logged-in User ID from JWT Claims
        private string GetCurrentUserId() => User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        // 1. Get current logged-in user's cart with product details
        // GET: api/Cart/my-cart
        [HttpGet("my-cart")]
        public async Task<ActionResult<CartDTO>> GetCart()
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var cart = await _cartRepo.GetCartByUserIdAsync(int.Parse(userId));
            if (cart == null) return NotFound(new { Message = "Cart is empty" });

            var cartDto = _mapper.Map<CartDTO>(cart);

            // Populate product details (Souvenirs)
            foreach (var item in cartDto.CartItems)
            {
                if (item.EntityType == "Product")
                {
                    var product = await _context.Souvenirs.FindAsync(item.EntityId);
                    if (product != null)
                    {
                        item.ProductNameAr = product.TitleAr;
                        item.ProductNameEn = product.TitleEn;
                        item.ProductImage = product.MainImage;
                    }
                }
            }

            return Ok(cartDto);
        }

        // 2. Add item to current user's cart
        // POST: api/Cart/add
        [HttpPost("add")]
        public async Task<IActionResult> AddToCart([FromBody] CartItemDTO itemDto)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            var item = _mapper.Map<CartItem>(itemDto);
            await _cartRepo.AddItemToCartAsync(int.Parse(userId), item);

            return Ok(new { Message = "Item added to your cart successfully" });
        }

        // 3. Update item quantity in cart
        // PUT: api/Cart/update-quantity/5?quantity=3
        [HttpPut("update-quantity/{cartItemId}")]
        public async Task<IActionResult> UpdateQuantity(int cartItemId, [FromQuery] int quantity)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            if (quantity <= 0) return BadRequest(new { Message = "Quantity must be at least 1" });

            await _cartRepo.UpdateItemQuantityAsync(cartItemId, quantity);
            return Ok(new { Message = "Quantity updated successfully" });
        }

        // 4. Remove specific item from cart
        // DELETE: api/Cart/item/10
        [HttpDelete("item/{cartItemId}")]
        public async Task<IActionResult> RemoveItem(int cartItemId)
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            await _cartRepo.RemoveItemFromCartAsync(cartItemId);
            return Ok(new { Message = "Item removed successfully" });
        }

        // 5. Clear all items from current user's cart
        // DELETE: api/Cart/clear
        [HttpDelete("clear")]
        public async Task<IActionResult> ClearCart()
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            await _cartRepo.ClearCartAsync(int.Parse(userId));
            return Ok(new { Message = "Cart cleared successfully" });
        }

        // 6. Checkout for the current user
        // POST: api/Cart/checkout?paymentMethod=CreditCard
        [HttpPost("checkout")]
        public async Task<IActionResult> Checkout([FromQuery] string paymentMethod = "Cash")
        {
            var userId = GetCurrentUserId();
            if (userId == null) return Unauthorized();

            try
            {
                var orderNumber = await _cartRepo.CheckoutAsync(int.Parse(userId), paymentMethod);
                return Ok(new
                {
                    Message = "Order created successfully!",
                    OrderNumber = orderNumber
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }
    }
}