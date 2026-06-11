using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Services;

namespace AbhaTop.Infrastructure.Jobs;

public class BookingReminderJob
{
    private readonly IReminderRepository _reminderRepo;
    private readonly IReviewRepository _reviewRepo;
    private readonly IEmailService _emailService;

    public BookingReminderJob(
        IReminderRepository reminderRepo,
        IReviewRepository reviewRepo,
        IEmailService emailService)
    {
        _reminderRepo = reminderRepo;
        _reviewRepo = reviewRepo;
        _emailService = emailService;
    }

    public async Task ExecuteAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.Now);
        await SendTripRemindersAsync(today);
        await SendReviewRequestsAsync(today);
    }

    // ─── 1. Reminders قبل الرحلة ──────────────────────────────────────
    private async Task SendTripRemindersAsync(DateOnly today)
    {
        var bookings = await _reminderRepo.GetBookingsNeedingRemindersAsync(today);

        Console.WriteLine($"[ReminderJob] Today: {today}, Bookings found: {bookings.Count}");

        foreach (var booking in bookings)
        {
            var daysLeft = booking.StartDate.DayNumber - today.DayNumber;

            var reminderType = daysLeft == 2
                ? ReminderType.TwoDaysBefore
                : ReminderType.OneDayBefore;

            // تحقق مبعتناش قبل كده
            var alreadySent = await _reminderRepo
                .ReminderAlreadySentAsync(booking.BookingNumber, reminderType);

            if (alreadySent) continue;

            var detail = booking.BookingDetails
                .FirstOrDefault(d => d.EntityType == BookingEntityType.Destination ||
                d.EntityType == BookingEntityType.AbroadDestination);

            if (detail == null) continue;

            var daysText = daysLeft == 2 ? "يومين" : "يوم واحد";

            // ─── إيميل للـ Tourist ───────────────────────────────
            Console.WriteLine($"[ReviewRequest] User Email: '{booking.User?.Email}', FullName: '{booking.User?.FullName}'");

            if (!string.IsNullOrEmpty(booking.User?.Email))
            {
                await _emailService.SendEmailAsync(
                    booking.User.Email,
                    $"🎒 رحلتك بعد {daysText}! - منصة أبها توب",
                    $@"
                    <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; 
                                border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                        <h2 style='color: #F59E0B; text-align: center;'>
                            رحلتك اقتربت! 🎒
                        </h2>
                        <p>مرحباً <b>{booking.User.FullName}</b>،</p>
                        <p>نذكرك بأن رحلتك ستبدأ بعد <b>{daysText}</b>.</p>

                        <div style='background: #f8f9fa; padding: 15px; border-radius: 8px; 
                                    margin: 20px 0; border: 1px solid #e5e7eb;'>
                            <h3 style='color: #374151; margin-top: 0; 
                                       border-bottom: 1px solid #eee; padding-bottom: 8px;'>
                                تفاصيل الرحلة:
                            </h3>
                            <p style='margin: 8px 0;'>
                                <b>رقم الحجز:</b> #{booking.BookingNumber}
                            </p>
                            <p style='margin: 8px 0;'>
                                <b>تاريخ البداية:</b> {booking.StartDate:yyyy-MM-dd}
                            </p>
                            <p style='margin: 8px 0;'>
                                <b>تاريخ النهاية:</b> {booking.EndDate:yyyy-MM-dd}
                            </p>
                        </div>

                        <div style='background: #fffbeb; padding: 15px; border-radius: 8px; 
                                    border: 1px solid #fef3c7; text-align: center;'>
                            <p style='margin: 0; color: #b45309;'>
                                🌟 نتمنى لك رحلة ممتعة!
                            </p>
                        </div>

                        <p style='text-align: center; color: #888; 
                                  font-size: 12px; margin-top: 25px;'>
                            إدارة منصة أبها توب
                        </p>
                    </div>"
                );
            }

            // ─── إيميل للـ TourGuide ──────────────────────────────
            if (detail.Guide?.User != null &&
                !string.IsNullOrEmpty(detail.Guide.User.Email))
            {
                await _emailService.SendEmailAsync(
                    detail.Guide.User.Email,
                    $"📋 لديك رحلة بعد {daysText}! - منصة أبها توب",
                    $@"
                    <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; 
                                border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                        <h2 style='color: #3B82F6; text-align: center;'>
                            تذكير بالرحلة القادمة 📋
                        </h2>
                        <p>مرحباً <b>{detail.Guide.NameAr}</b>،</p>
                        <p>لديك رحلة مع سائح بعد <b>{daysText}</b>، يرجى الاستعداد.</p>

                        <div style='background: #f8f9fa; padding: 15px; border-radius: 8px; 
                                    margin: 20px 0; border: 1px solid #e5e7eb;'>
                            <h3 style='color: #374151; margin-top: 0; 
                                       border-bottom: 1px solid #eee; padding-bottom: 8px;'>
                                تفاصيل الرحلة:
                            </h3>
                            <p style='margin: 8px 0;'>
                                <b>رقم الحجز:</b> #{booking.BookingNumber}
                            </p>
                            <p style='margin: 8px 0;'>
                                <b>اسم السائح:</b> {booking.User?.FullName}
                            </p>
                            <p style='margin: 8px 0;'>
                                <b>تاريخ البداية:</b> {booking.StartDate:yyyy-MM-dd}
                            </p>
                            <p style='margin: 8px 0;'>
                                <b>تاريخ النهاية:</b> {booking.EndDate:yyyy-MM-dd}
                            </p>
                        </div>

                        <p style='text-align: center; color: #888; 
                                  font-size: 12px; margin-top: 25px;'>
                            إدارة منصة أبها توب
                        </p>
                    </div>"
                );
            }

            // ─── سجل الـ Reminder ─────────────────────────────────
            await _reminderRepo.AddReminderAsync(new BookingReminder
            {
                BookingNumber = booking.BookingNumber,
                ReminderType = reminderType,
                SentToTourist = !string.IsNullOrEmpty(booking.User?.Email),
                SentToGuide = detail.Guide?.User?.Email != null
            });

            await _reminderRepo.SaveChangesAsync();
        }
    }

    // ─── 2. Review Request بعد انتهاء الرحلة ─────────────────────────
    private async Task SendReviewRequestsAsync(DateOnly today)
    {
        var bookings = await _reminderRepo.GetBookingsNeedingReviewRequestAsync(today);
        Console.WriteLine($"[ReviewRequest] Today: {today}, Bookings found: {bookings.Count}");

        foreach (var booking in bookings)
        {
            // عمل Token جديد
            var token = new ReviewToken
            {
                BookingNumber = booking.BookingNumber,
                Token = Guid.NewGuid().ToString(),
                ExpiresAt = DateTime.UtcNow.AddDays(5)
            };

            await _reviewRepo.AddTokenAsync(token);
            await _reviewRepo.SaveChangesAsync();

            var reviewLink = $"https://abhatoptou.com/";

            // ─── إيميل للـ Tourist ────────────────────────────────
            if (!string.IsNullOrEmpty(booking.User?.Email))
            {
                try
                {
                    Console.WriteLine($"SENDING REVIEW EMAIL TO: {booking.User.Email}");

                    await _emailService.SendEmailAsync(
                        booking.User.Email,
                        $"⭐ قيّم تجربتك في رحلة رقم #{booking.BookingNumber} - منصة أبها توب",
                        $@"
                        <div style='direction:ltr; font-family:Arial, sans-serif; padding:20px; border:1px solid #e5e7eb; border-radius:12px; max-width:600px; margin:auto; background:#ffffff;'>

                            <h2 style='color:#F59E0B; text-align:center;'>
                                Thank You for Traveling with AbhaTop ✨
                            </h2>

                            <p>Hello <b>{booking.User.FullName}</b>,</p>

                            <p>
                                We hope you had an amazing experience on your recent trip with us! 🌍
                            </p>

                            <p>
                                Your feedback means a lot and helps us improve our services and create even better experiences for future travelers.
                            </p>

                            <div style='background:#f9fafb; padding:15px; border-radius:10px; margin:20px 0; border:1px solid #e5e7eb;'>
                                <p><b>Booking Number:</b> #{booking.BookingNumber}</p>
                                <p><b>Trip Date:</b> {booking.StartDate:yyyy-MM-dd}</p>
                            </div>

                            <div style='text-align:center; margin:30px 0;'>
                                <a href='{reviewLink}'
                                    style='background:#F59E0B; color:white; padding:14px 32px;
                                            text-decoration:none; border-radius:8px;
                                            font-size:16px; font-weight:bold;'>
                                    Leave a Review ⭐
                                </a>
                            </div>

                            <div style='background:#fffbeb; padding:15px; border-radius:10px;
                                        border:1px solid #fde68a; text-align:center;'>
                                <p style='margin:0; color:#92400e;'>
                                    ⏳ This review link will expire in 5 days.
                                </p>
                            </div>

                            <p style='margin-top:25px;'>
                                Thank you for choosing <b>AbhaTop</b>. We look forward to seeing you again on your next adventure! 💛
                            </p>

                            <p style='margin-top:30px;'>
                                Best Regards,<br>
                                <b>AbhaTop Team</b>
                            </p>

                        </div>
                        "
                    );

                    Console.WriteLine("REVIEW EMAIL SENT SUCCESSFULLY");
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"REVIEW EMAIL ERROR: {ex.Message}");
                }
            }

            // ─── سجل الـ Reminder ─────────────────────────────────
            await _reminderRepo.AddReminderAsync(new BookingReminder
            {
                BookingNumber = booking.BookingNumber,
                ReminderType = ReminderType.ReviewRequest,
                SentToTourist = true
            });

            await _reminderRepo.SaveChangesAsync();
        }
    }
}
