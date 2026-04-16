using AbhaTop.Domain.Entities;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace AbhaTop.Infrastructure.Repositories
{
    public class CartRepository : ICartRepository
    {
        private readonly ApplicationDbContext _context;

        public CartRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<Cart?> GetCartByUserIdAsync(int userId)
        {
            return await _context.Carts
                .Include(c => c.CartItems)
                .FirstOrDefaultAsync(c => c.UserId == userId && !c.IsDeleted);
        }

        public async Task AddItemToCartAsync(int userId, CartItem newItem)
        {

            // 1. Ensure the product is in stock and the quantity is correct
            var product = await _context.Souvenirs.FindAsync(newItem.EntityId);

            if (product == null) throw new Exception("المنتج غير موجود");
            if (newItem.Quantity <= 0) throw new Exception("الكمية يجب أن تكون أكبر من صفر");
            if (product.Stock < newItem.Quantity) throw new Exception("الكمية المطلوبة غير متوفرة في المخزن");

            // 2. Get user's cart or create a new one
            var cart = await GetCartByUserIdAsync(userId);
            if (cart == null)
            {
                cart = new Cart { UserId = userId, CreatedAt = DateOnly.FromDateTime(DateTime.Now) };
                await _context.Carts.AddAsync(cart);
                await _context.SaveChangesAsync();
            }

            // 3. Check if the product already exists in the cart
            var existingItem = cart.CartItems
                .FirstOrDefault(i => i.EntityId == newItem.EntityId && i.EntityType == "Product");

            if (existingItem != null)
            {
                // Update quantity if exists
                existingItem.Quantity += newItem.Quantity;
            }
            else
            {
                // Add as new item
                newItem.CartId = cart.Id;
                newItem.EntityType = "Product"; // Fixed since it's only for the store
                await _context.CartItems.AddAsync(newItem);
            }

            


            await _context.SaveChangesAsync();
        }

        public async Task RemoveItemFromCartAsync(int cartItemId)
        {
            var item = await _context.CartItems.FindAsync(cartItemId);
            if (item != null)
            {
                _context.CartItems.Remove(item);
                await _context.SaveChangesAsync();
            }
        }

        public async Task ClearCartAsync(int userId)
        {
            var cart = await GetCartByUserIdAsync(userId);
            if (cart != null)
            {
                _context.CartItems.RemoveRange(cart.CartItems);
                await _context.SaveChangesAsync();
            }
        }
    }
}