using AutoMapper;
using Microsoft.AspNetCore.Mvc;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Application.DTOs;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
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

        // 1. Get user's cart with product details
        // GET: api/Cart/user/5
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<CartDTO>> GetCart(int userId)
        {
            var cart = await _cartRepo.GetCartByUserIdAsync(userId);
            if (cart == null) return NotFound(new { Message = "Cart is empty" });

            var cartDto = _mapper.Map<CartDTO>(cart);

            // Populate product details for each cart item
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

        // 2. Add item to cart (handles quantity from frontend)
        // POST: api/Cart/add
        [HttpPost("add")]
        public async Task<IActionResult> AddToCart([FromBody] CartItemDTO itemDto)
        {
            // Placeholder UserId until Authentication is implemented
            int userId = 1;

            var item = _mapper.Map<CartItem>(itemDto);
            await _cartRepo.AddItemToCartAsync(userId, item);

            return Ok(new { Message = "Item added to cart successfully" });
        }

        // 3. Update item quantity in cart
        // PUT: api/Cart/update-quantity/5?quantity=3
        [HttpPut("update-quantity/{cartItemId}")]
        public async Task<IActionResult> UpdateQuantity(int cartItemId, [FromQuery] int quantity)
        {
            if (quantity <= 0) return BadRequest(new { Message = "Quantity must be at least 1" });

            await _cartRepo.UpdateItemQuantityAsync(cartItemId, quantity);
            return Ok(new { Message = "Quantity updated successfully" });
        }

        // 4. Remove specific item from cart
        // DELETE: api/Cart/item/10
        [HttpDelete("item/{cartItemId}")]
        public async Task<IActionResult> RemoveItem(int cartItemId)
        {
            await _cartRepo.RemoveItemFromCartAsync(cartItemId);
            return Ok(new { Message = "Item removed successfully" });
        }

        // 5. Clear all items from user's cart
        // DELETE: api/Cart/clear/1
        [HttpDelete("clear/{userId}")]
        public async Task<IActionResult> ClearCart(int userId)
        {
            await _cartRepo.ClearCartAsync(userId);
            return Ok(new { Message = "Cart cleared successfully" });
        }

        // POST: api/Cart/checkout/1?paymentMethod=CreditCard
        [HttpPost("checkout/{userId}")]
        public async Task<IActionResult> Checkout(int userId, [FromQuery] string paymentMethod = "Cash")
        {
            try
            {
                var orderNumber = await _cartRepo.CheckoutAsync(userId, paymentMethod);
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