using AbhaTop.Infrastructure.Data;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.EntityFrameworkCore;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace AbhaTop.Infrastructure.Services
{
    public class WalletReleaseWorker : BackgroundService
    {
        private readonly IServiceProvider _services;

        public WalletReleaseWorker(IServiceProvider services)
        {
            _services = services;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                using (var scope = _services.CreateScope())
                {
                    var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();

                    var targetDate = DateOnly.FromDateTime(DateTime.Today.AddDays(-3));

                   
                    var eligibleBookings = await context.Bookings
                        .Include(b => b.BookingDetails)
                        .Where(b => b.Status == "Completed" && b.EndDate <= targetDate)
                        .ToListAsync(stoppingToken);

                    foreach (var booking in eligibleBookings)
                    {
                        var detail = booking.BookingDetails.FirstOrDefault();
                        if (detail != null && detail.GuideId.HasValue)
                        {
                            // جلب محفظة المرشد صاحب الرحلة
                            var guide = await context.Guides.FindAsync(detail.GuideId.Value);
                            if (guide != null)
                            {
                                var wallet = await context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == guide.UserId, stoppingToken);
                                if (wallet != null && wallet.PendingBalance >= booking.TotalAmount)
                                {
                                    // التحويل السحري: خصم من المعلق وإضافة للمتاح فورا!
                                    wallet.PendingBalance -= booking.TotalAmount;
                                    wallet.Balance += booking.TotalAmount;

                                    // تغيير حالة الحجز لعلم مالي جديد "Settled" عشان السرفس متقراهوش تاني المرة الجاية
                                    booking.Status = "Settled";
                                }
                            }
                        }
                    }

                    await context.SaveChangesAsync(stoppingToken);
                }

                // الـ Worker هينام لمدة 6 ساعات وبعدين يصحى يلف لفته تاني
                await Task.Delay(TimeSpan.FromHours(6), stoppingToken);
            }
        }
    }
}