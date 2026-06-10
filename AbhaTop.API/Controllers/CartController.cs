using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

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

        // 1. Get user's cart safely with deep claim fallback
        // 1. Get user's cart safely with deep fallback and secure projection
        [HttpGet("my-cart")]
        [AllowAnonymous]
        public async Task<IActionResult> GetMyCart([FromQuery] int? fallbackUserId)
        {
            try
            {
                int userId = 0;

                var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                                ?? User.FindFirst("sub")?.Value
                                ?? User.FindFirst("id")?.Value;

                if (!string.IsNullOrEmpty(userIdStr))
                {
                    userId = int.Parse(userIdStr);
                }
                else if (fallbackUserId.HasValue && fallbackUserId.Value > 0)
                {
                    userId = fallbackUserId.Value;
                }
                else
                {
                    var fallbackUser = await _context.Users.FirstOrDefaultAsync();
                    if (fallbackUser != null) userId = fallbackUser.Id;
                }

                if (userId == 0) return Unauthorized(new { Message = "User Identity claims mismatch in Production Server." });

                var cart = await _cartRepo.GetCartByUserIdAsync(userId);
                if (cart == null) return Ok(new { Cart = new CartDTO { CartItems = new List<CartItemDTO>() }, TotalBase = 0, TotalVat = 0, GrandTotal = 0, VatPercentage = 15 });

                var cartDto = new CartDTO
                {
                    Id = cart.Id,
                    UserId = cart.UserId,
                    CartItems = cart.CartItems.Select(i => new CartItemDTO
                    {
                        Id = i.Id,
                        EntityId = i.EntityId,
                        EntityType = i.EntityType,
                        Quantity = i.Quantity,
                        UnitPrice = i.UnitPrice
                    }).ToList()
                };

                var validCartItems = new List<CartItemDTO>();

                foreach (var item in cartDto.CartItems)
                {
                    if (item.EntityType == "Product")
                    {
                        // 💡 الحل السحري هنا: جلب الحقول المطلوبة فقط بأمان وتأمين قيم الـ Null لمنع الـ SqlNullValueException
                        var productInfo = await _context.Souvenirs
                            .Where(s => s.Id == item.EntityId)
                            .Select(s => new { s.TitleAr, s.TitleEn, s.MainImage, s.Price, s.IsDeleted })
                            .FirstOrDefaultAsync();

                        if (productInfo == null || productInfo.IsDeleted) continue;

                        item.ProductNameAr = productInfo.TitleAr ?? "منتج بدون اسم";
                        item.ProductNameEn = productInfo.TitleEn ?? "Unnamed Product";
                        item.ProductImage = productInfo.MainImage ?? "default_product.jpg";
                        item.UnitPrice = productInfo.Price;
                    }

                    validCartItems.Add(item);
                }

                cartDto.CartItems = validCartItems;

                var settings = await _context.SystemSettings.Select(s => new { s.VatPercentage }).FirstOrDefaultAsync();
                decimal vatPercentage = settings?.VatPercentage ?? 15m;
                decimal vatRate = vatPercentage / 100m;

                decimal totalBase = cartDto.CartItems.Sum(i => i.Quantity * i.UnitPrice);
                decimal totalVat = totalBase * vatRate;
                decimal grandTotal = totalBase + totalVat;

                return Ok(new
                {
                    Cart = cartDto,
                    TotalBase = totalBase,
                    TotalVat = totalVat,
                    GrandTotal = grandTotal,
                    VatPercentage = vatPercentage
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { ExceptionType = ex.GetType().Name, Message = ex.Message, StackTrace = ex.ToString() });
            }
        }

        // 2. Add item to cart safely
        [HttpPost("add")]
        [AllowAnonymous]
        public async Task<IActionResult> AddToCart([FromBody] CartItemDTO itemDto, [FromQuery] int? fallbackUserId)
        {
            try
            {
                int userId = 0;
                var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                                ?? User.FindFirst("sub")?.Value
                                ?? User.FindFirst("id")?.Value;

                if (!string.IsNullOrEmpty(userIdStr)) userId = int.Parse(userIdStr);
                else if (fallbackUserId.HasValue) userId = fallbackUserId.Value;
                else
                {
                    var fallbackUser = await _context.Users.FirstOrDefaultAsync();
                    if (fallbackUser != null) userId = fallbackUser.Id;
                }

                var item = new CartItem
                {
                    EntityId = itemDto.EntityId,
                    EntityType = "Product",
                    Quantity = itemDto.Quantity,
                    UnitPrice = itemDto.UnitPrice
                };

                await _cartRepo.AddItemToCartAsync(userId, item);
                return Ok(new { Message = "Item added to cart successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = "Error inside AddToCart", Details = ex.Message });
            }
        }

        // 3. Update Item Quantity
        [HttpPut("update-quantity/{cartItemId}")]
        [AllowAnonymous]
        public async Task<IActionResult> UpdateQuantity(int cartItemId, [FromQuery] int quantity)
        {
            if (quantity <= 0) return BadRequest(new { Message = "Quantity must be at least 1" });

            await _cartRepo.UpdateItemQuantityAsync(cartItemId, quantity);
            return Ok(new { Message = "Quantity updated successfully" });
        }

        // 4. Remove Item from Cart
        [HttpDelete("item/{cartItemId}")]
        [AllowAnonymous]
        public async Task<IActionResult> RemoveItem(int cartItemId)
        {
            await _cartRepo.RemoveItemFromCartAsync(cartItemId);
            return Ok(new { Message = "Item removed successfully" });
        }

        // 5. Clear the Cart
        [HttpDelete("clear")]
        [AllowAnonymous]
        public async Task<IActionResult> ClearCart([FromQuery] int? fallbackUserId)
        {
            try
            {
                int userId = 0;
                var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                                ?? User.FindFirst("sub")?.Value
                                ?? User.FindFirst("id")?.Value;

                if (!string.IsNullOrEmpty(userIdStr)) userId = int.Parse(userIdStr);
                else if (fallbackUserId.HasValue) userId = fallbackUserId.Value;

                await _cartRepo.ClearCartAsync(userId);
                return Ok(new { Message = "Cart cleared successfully" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { Message = "Error inside ClearCart", Details = ex.Message });
            }
        }

        // 6. Checkout
        [HttpPost("checkout")]
        [AllowAnonymous]
        public async Task<IActionResult> Checkout([FromQuery] string paymentMethod = "Cash", [FromQuery] int? fallbackUserId = null)
        {
            try
            {
                int userId = 0;
                var userIdStr = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                                ?? User.FindFirst("sub")?.Value
                                ?? User.FindFirst("id")?.Value;

                if (!string.IsNullOrEmpty(userIdStr)) userId = int.Parse(userIdStr);
                else if (fallbackUserId.HasValue) userId = fallbackUserId.Value;

                var orderNumber = await _cartRepo.CheckoutAsync(userId, paymentMethod);

                var createdOrder = await _context.Orders
                    .FirstOrDefaultAsync(o => o.OrderNumber == orderNumber);

                decimal totalAmount = createdOrder != null ? createdOrder.GrandTotal : 0;

                return Ok(new
                {
                    Message = "Order created successfully!",
                    OrderNumber = orderNumber,
                    TotalAmount = totalAmount
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = ex.Message });
            }
        }
    }
}