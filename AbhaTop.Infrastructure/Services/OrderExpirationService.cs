using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace AbhaTop.Infrastructure.Services
{
    public class OrderExpirationService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;
        private readonly ILogger<OrderExpirationService> _logger;
        private readonly TimeSpan _checkInterval = TimeSpan.FromMinutes(10); // الوقت بين كل تشيك والتاني
        private readonly TimeSpan _orderTimeout = TimeSpan.FromMinutes(30);   // المهلة المسموحة للدفع (30 دقيقة)

        public OrderExpirationService(IServiceProvider serviceProvider, ILogger<OrderExpirationService> logger)
        {
            _serviceProvider = serviceProvider;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("Order Expiration Background Service is starting.");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await CancelExpiredOrdersAsync();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "An error occurred while checking expired orders.");
                }

                // انتظر 10 دقائق قبل الفحص التالي
                await Task.Delay(_checkInterval, stoppingToken);
            }

            _logger.LogInformation("Order Expiration Background Service is stopping.");
        }

        private async Task CancelExpiredOrdersAsync()
        {
            using var scope = _serviceProvider.CreateScope();
            var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

            // تحديد الوقت اللي لو الأوردر اتكريت قبله يعتبر منتهي الصلاحية
            var expirationTime = DateTime.Now.Subtract(_orderTimeout);

            // جلب الأوردرات المعلقة (غير المدفوعة) وتخطت الـ 30 دقيقة
            var expiredOrders = await context.Orders
                .Include(o => o.OrderItems)
                .Where(o => o.PaymentStatus != "Paid" && o.Status == "Pending" && o.CreatedAt <= expirationTime)
                .ToListAsync();

            if (expiredOrders.Any())
            {
                _logger.LogInformation($"Found {expiredOrders.Count} expired orders to cancel.");

                foreach (var order in expiredOrders)
                {
                    order.Status = "Canceled";
                    order.PaymentStatus = "Failed"; // أو كنسل بناءً على رغبتك

                    // إرجاع المنتجات للمخزن (Stock Rollback)
                    foreach (var item in order.OrderItems)
                    {
                        var product = await context.Souvenirs.FindAsync(item.EntityId);
                        if (product != null)
                        {
                            product.Stock += item.Quantity; // إرجاع الكمية المحجوزة
                        }
                    }
                }

                await context.SaveChangesAsync();
                _logger.LogInformation("Expired orders canceled and stock rolled back successfully.");
            }
        }
    }
}