using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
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

        // 💡 دالة الـ Checkout المحدثة بالكامل بدون تكرار وبدون استخدام حقل UnitPrice الناقص
        public async Task<int> CheckoutAsync(int userId, string paymentMethod)
        {
            // 1. جلب منتجات السلة الحالية للعميل
            var cart = await GetCartByUserIdAsync(userId);
            if (cart == null || !cart.CartItems.Any())
            {
                throw new Exception("Cart is empty");
            }

            // حساب الحسابات المالية
            decimal totalBase = cart.CartItems.Sum(i => i.Quantity * i.UnitPrice);

            var settings = await _context.SystemSettings.FirstOrDefaultAsync();
            decimal vatPercentage = settings?.VatPercentage ?? 15m;
            decimal totalVat = totalBase * (vatPercentage / 100m);
            decimal grandTotal = totalBase + totalVat;

            // 💡 أولاً: قبل ما نعدل الأوردر، لازم نرجع الـ Stock القديم اللي كان محجوز للأوردر ده (لو موجود)
            // عشان لو العميل غير الكميات في السلة ورجع داس Checkout تاني، ما نخصمش فوق الخصم القديم!
            var existingPendingOrder = await _context.Orders
                .Include(o => o.OrderItems)
                .FirstOrDefaultAsync(o => o.UserId == userId
                                       && o.Status == "Pending"
                                       && o.PaymentStatus != "Paid"
                                       && o.CreatedAt != null);

            if (existingPendingOrder != null)
            {
                // إرجاع المخزن مؤقتاً للكميات القديمة قبل تطبيق الحسبة الجديدة
                foreach (var orderItem in existingPendingOrder.OrderItems)
                {
                    if (orderItem.EntityType == "Product")
                    {
                        var product = await _context.Souvenirs.FindAsync(orderItem.EntityId);
                        if (product != null)
                        {
                            product.Stock += orderItem.Quantity;
                        }
                    }
                }

                // تحديث البيانات الأساسية للأوردر المعلق الحالي
                existingPendingOrder.TotalBase = totalBase;
                existingPendingOrder.TotalVat = totalVat;
                existingPendingOrder.GrandTotal = grandTotal;
                existingPendingOrder.PaymentMethod = paymentMethod;
                existingPendingOrder.CreatedAt = DateTime.Now; // ريست لمهلة الـ 30 دقيقة

                // مسح تفاصيل المنتجات القديمة
                _context.OrderItems.RemoveRange(existingPendingOrder.OrderItems);

                // إضافة المنتجات الجديدة بالكميات المحدثة
                foreach (var item in cart.CartItems)
                {
                    existingPendingOrder.OrderItems.Add(new OrderItem
                    {
                        EntityId = item.EntityId,
                        EntityType = item.EntityType,
                        Quantity = item.Quantity,
                        FinalPrice = item.UnitPrice * item.Quantity
                    });

                    // 💡 خصم الكمية الجديدة من المخزن (حجز فوري)
                    if (item.EntityType == "Product")
                    {
                        var product = await _context.Souvenirs.FindAsync(item.EntityId);
                        if (product != null)
                        {
                            if (product.Stock < item.Quantity)
                                throw new Exception($"عذراً، المنتج {product.TitleAr} لم يعد متوفراً بالكمية المطلوبة!");

                            product.Stock -= item.Quantity;
                        }
                    }
                }

                await _context.SaveChangesAsync();
                return existingPendingOrder.OrderNumber;
            }
            else
            {
                // إنشاء أوردر جديد تماماً لو مكنش فيه أوردر معلق
                var newOrder = new Order
                {
                    UserId = userId,
                    Status = "Pending",
                    PaymentStatus = "Pending",
                    PaymentMethod = paymentMethod,
                    TotalBase = totalBase,
                    TotalVat = totalVat,
                    GrandTotal = grandTotal,
                    CreatedAt = DateTime.Now
                };

                foreach (var item in cart.CartItems)
                {
                    newOrder.OrderItems.Add(new OrderItem
                    {
                        EntityId = item.EntityId,
                        EntityType = item.EntityType,
                        Quantity = item.Quantity,
                        FinalPrice = item.UnitPrice * item.Quantity
                    });

                    // 💡 خصم الكمية من المخزن فوراً للأوردر الجديد
                    if (item.EntityType == "Product")
                    {
                        var product = await _context.Souvenirs.FindAsync(item.EntityId);
                        if (product != null)
                        {
                            if (product.Stock < item.Quantity)
                                throw new Exception($"عذراً، المنتج {product.TitleAr} لم يعد متوفراً بالكمية المطلوبة!");

                            product.Stock -= item.Quantity;
                        }
                    }
                }

                _context.Orders.Add(newOrder);
                await _context.SaveChangesAsync();
                return newOrder.OrderNumber;
            }
        }
    }
}