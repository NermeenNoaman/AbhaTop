using AbhaTop.Domain.Entities;
using AbhaTop.Infrastructure.Data;

namespace AbhaTop.Domain.Interfaces
{
    public interface ICartRepository
    {
        Task<Cart?> GetCartByUserIdAsync(int userId);
        Task AddItemToCartAsync(int userId, CartItem item);
        Task UpdateItemQuantityAsync(int cartItemId, int newQuantity);
        Task RemoveItemFromCartAsync(int cartItemId);
        Task ClearCartAsync(int userId);
        Task<int> CheckoutAsync(int userId, string paymentMethod);
    }
}