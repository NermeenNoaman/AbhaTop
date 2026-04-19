using AbhaTop.Domain.Models.Entities;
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

            if (product == null) throw new Exception("Product not found");
            if (newItem.Quantity <= 0) throw new Exception("Quantity must be greater than zero");
            if (product.Stock < newItem.Quantity) throw new Exception("Requested quantity not available in stock");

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
                newItem.EntityType = "Product";
                await _context.CartItems.AddAsync(newItem);
            }

            await _context.SaveChangesAsync();
        }

        // Implementation of the new UpdateItemQuantityAsync method
        public async Task UpdateItemQuantityAsync(int cartItemId, int newQuantity)
        {
            var item = await _context.CartItems.FindAsync(cartItemId);
            if (item != null && newQuantity > 0)
            {
                item.Quantity = newQuantity;
                await _context.SaveChangesAsync();
            }
            else if (item != null && newQuantity <= 0)
            {
                // Optional: If quantity is 0, we can remove the item
                _context.CartItems.Remove(item);
                await _context.SaveChangesAsync();
            }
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

        public async Task<int> CheckoutAsync(int userId, string paymentMethod)
        {
            // 1. Get the cart with its items and ensure it's not empty
            var cart = await GetCartByUserIdAsync(userId);
            if (cart == null || !cart.CartItems.Any())
                throw new Exception("Cart is empty");

            // 2. Fetch system settings to get the VAT percentage
            var settings = await _context.SystemSettings.FirstOrDefaultAsync();

            // Use VatPercentage from the SystemSetting table and divide by 100
            // Default to 15% (0.15m) if settings are not found in the database
            decimal vatRate = (settings?.VatPercentage ?? 15m) / 100m;

            // 3. Financial calculations (Commission is excluded as it's for tour guides only)
            decimal totalBase = cart.CartItems.Sum(i => i.Quantity * i.UnitPrice);
            decimal totalVat = totalBase * vatRate;
            decimal grandTotal = totalBase + totalVat;

            // 4. Create the Order entity
            var order = new Order
            {
                UserId = userId,
                Status = "Pending",
                PaymentStatus = "Unpaid",
                PaymentMethod = paymentMethod,
                TotalBase = totalBase,
                TotalVat = totalVat,
                TotalInsurance = 0, // Commission is zero for souvenir shop orders
                GrandTotal = grandTotal,

                // Map CartItems to OrderItems
                OrderItems = cart.CartItems.Select(ci => new OrderItem
                {
                    EntityType = ci.EntityType,
                    EntityId = ci.EntityId,
                    FinalPrice = ci.UnitPrice * ci.Quantity
                    // DurationInHours is not applicable for souvenirs and remains null
                }).ToList()
            };

            // 5. Update Stock in Souvenirs table (for products only)
            foreach (var cartItem in cart.CartItems)
            {
                if (cartItem.EntityType == "Product")
                {
                    var product = await _context.Souvenirs.FindAsync(cartItem.EntityId);
                    if (product != null)
                    {
                        if (product.Stock < cartItem.Quantity)
                            throw new Exception($"Sorry, the product {product.TitleEn} is out of stock!");

                        product.Stock -= cartItem.Quantity;
                    }
                }
            }

            // 6. Save the order to the database and clear the user's cart
            await _context.Orders.AddAsync(order);
            _context.CartItems.RemoveRange(cart.CartItems);

            await _context.SaveChangesAsync();

            // Return the generated OrderNumber (Primary Key)
            return order.OrderNumber;
        }
    }
}