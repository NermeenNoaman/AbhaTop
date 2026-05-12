using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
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
        [HttpGet("my-cart")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> GetMyCart()
        {
            var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier).Value);

            var cart = await _cartRepo.GetCartByUserIdAsync(userId);
            if (cart == null) return Ok(new CartDTO());

            var cartDto = _mapper.Map<CartDTO>(cart);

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

        // 2. Add item to cart
        [HttpPost("add")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> AddToCart([FromBody] CartItemDTO itemDto)
        {
            var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier).Value);

            var item = _mapper.Map<CartItem>(itemDto);
            await _cartRepo.AddItemToCartAsync(userId, item);

            return Ok(new { Message = "Item added to cart successfully" });
        }



        [HttpPut("update-quantity/{cartItemId}")]
        public async Task<IActionResult> UpdateQuantity(int cartItemId, [FromQuery] int quantity)
        {
            if (quantity <= 0) return BadRequest(new { Message = "Quantity must be at least 1" });

            await _cartRepo.UpdateItemQuantityAsync(cartItemId, quantity);
            return Ok(new { Message = "Quantity updated successfully" });
        }

        [HttpDelete("item/{cartItemId}")]
        [Authorize(Roles = "Admin,Employee,Tourist")]

        public async Task<IActionResult> RemoveItem(int cartItemId)
        {
            await _cartRepo.RemoveItemFromCartAsync(cartItemId);
            return Ok(new { Message = "Item removed successfully" });
        }

        // 5. Clear the Cart
        [HttpDelete("clear")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> ClearCart()
        {
            var userId = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier).Value);

            await _cartRepo.ClearCartAsync(userId);
            return Ok(new { Message = "Cart cleared successfully" });
        }


        [HttpPost("checkout")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> Checkout([FromQuery] string paymentMethod = "Cash")
        {
            try
            {
                var userIdFromToken = int.Parse(User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier).Value);

                var orderNumber = await _cartRepo.CheckoutAsync(userIdFromToken, paymentMethod);

                return Ok(new { Message = "Order created successfully!", OrderNumber = orderNumber });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }
    }
}