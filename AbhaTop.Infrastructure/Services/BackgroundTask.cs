using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace AbhaTop.API.Services
{
    // دالة خلفية تعمل تلقائياً على السيرفر لتحديث حالات حجوزات النزل الريفية
    public class HeritageStayFulfillmentService : BackgroundService
    {
        private readonly IServiceProvider _serviceProvider;

        public HeritageStayFulfillmentService(IServiceProvider serviceProvider)
        {
            _serviceProvider = serviceProvider;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    using (var scope = _serviceProvider.CreateScope())
                    {
                        var context = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
                        var today = DateOnly.FromDateTime(DateTime.Today);

                        // جلب حجوزات النزل الريفية المعلقة أو المؤكدة والتي انتهى تاريخ إقامتها بالكامل
                        var expiredStays = await context.Bookings
                            .Include(b => b.BookingDetails)
                            .Where(b => (b.Status == "Pending" || b.Status == "Confirmed")
                                     && b.EndDate < today
                                     && b.BookingDetails.Any(d => d.EntityType == BookingEntityType.HeritageStay))
                            .ToListAsync();

                        if (expiredStays.Any())
                        {
                            foreach (var booking in expiredStays)
                            {
                                string oldStatus = booking.Status;
                                booking.Status = "Completed";

                                // تسجيل التغيير في جدول حركة الحجوزات
                                context.BookingStatuses.Add(new BookingStatus
                                {
                                    UserId = 1, // معرف النظام أو الأدمن التلقائي
                                    BookingId = booking.BookingNumber,
                                    OldStatus = oldStatus,
                                    NewStatus = "Completed",
                                    DateChange = today
                                });
                            }

                            await context.SaveChangesAsync();
                            Console.WriteLine($"[System] Successfully moved {expiredStays.Count} heritage stay bookings to Completed.");
                        }
                    }
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"[Error] Heritage background worker failed: {ex.Message}");
                }

                // تجعل الدالة تنام وتكرر الفحص كل 12 ساعة
                await Task.Delay(TimeSpan.FromHours(12), stoppingToken);
            }
        }
    }
}