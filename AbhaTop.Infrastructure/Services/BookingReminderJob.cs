using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Services;

using Hangfire;

namespace AbhaTop.Infrastructure.Jobs;

[AutomaticRetry(Attempts = 0)] 
[DisableConcurrentExecution(timeoutInSeconds: 60)]
public class BookingReminderJob
{
    private readonly IReminderRepository _reminderRepo;
    private readonly IReviewRepository _reviewRepo;
    private readonly IEmailService _emailService;
    private readonly IBackgroundJobClient _backgroundJobClient;

    public BookingReminderJob(
        IReminderRepository reminderRepo,
        IReviewRepository reviewRepo,
        IEmailService emailService,
        IBackgroundJobClient backgroundJobClient)
    {
        _reminderRepo = reminderRepo;
        _reviewRepo = reviewRepo;
        _emailService = emailService;
        _backgroundJobClient = backgroundJobClient;
    }

    // ─── Main Job: بتجيب الحجوزات وتوزعها على Jobs منفصلة ───────────
    public async Task ExecuteAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.Now);

        // ─── 1. Reminders قبل الرحلة ──────────────────────────────
        var reminderBookings = await _reminderRepo.GetBookingsNeedingRemindersAsync(today);
        Console.WriteLine($"[ReminderJob] Today: {today}, Bookings found: {reminderBookings.Count}");

        foreach (var booking in reminderBookings)
        {
            var bookingNumber = booking.BookingNumber;
            _backgroundJobClient.Enqueue<BookingReminderJob>(
                job => job.SendTripReminderAsync(bookingNumber, today)
            );
        }

        // ─── 2. Review Requests بعد انتهاء الرحلة ─────────────────
        var reviewBookings = await _reminderRepo.GetBookingsNeedingReviewRequestAsync(today);
        Console.WriteLine($"[ReviewRequest] Today: {today}, Bookings found: {reviewBookings.Count}");

        foreach (var booking in reviewBookings)
        {
            var bookingNumber = booking.BookingNumber;
            _backgroundJobClient.Enqueue<BookingReminderJob>(
                job => job.SendReviewRequestAsync(bookingNumber)
            );
        }
    }

    // ─── Sub-Job: Reminder لكل حجز لوحده ─────────────────────────────
    [AutomaticRetry(Attempts = 3, DelaysInSeconds = new[] { 60, 120, 300 })]
    public async Task SendTripReminderAsync(int bookingNumber, DateOnly today)
    {
        var booking = await _reminderRepo.GetBookingByNumberAsync(bookingNumber);
        if (booking == null) return;

        var daysLeft = booking.StartDate.DayNumber - today.DayNumber;

        var reminderType = daysLeft == 2
            ? ReminderType.TwoDaysBefore
            : ReminderType.OneDayBefore;

        // تحقق مبعتناش قبل كده
        var alreadySent = await _reminderRepo
            .ReminderAlreadySentAsync(booking.BookingNumber, reminderType);
        if (alreadySent) return;

        var detail = booking.BookingDetails
            .FirstOrDefault(d => d.EntityType == BookingEntityType.Destination ||
                                 d.EntityType == BookingEntityType.AbroadDestination);
        if (detail == null) return;

        var daysText = daysLeft == 2 ? "يومين" : "يوم واحد";

        // ─── إيميل للـ Tourist ───────────────────────────────────
        Console.WriteLine($"[ReminderJob] User Email: '{booking.User?.Email}', FullName: '{booking.User?.FullName}'");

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

        // ─── إيميل للـ TourGuide ─────────────────────────────────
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

        // ─── سجل الـ Reminder ─────────────────────────────────────
        await _reminderRepo.AddReminderAsync(new BookingReminder
        {
            BookingNumber = booking.BookingNumber,
            ReminderType = reminderType,
            SentToTourist = !string.IsNullOrEmpty(booking.User?.Email),
            SentToGuide = detail.Guide?.User?.Email != null
        });

        await _reminderRepo.SaveChangesAsync();
    }

    // ─── Sub-Job: Review Request لكل حجز لوحده ───────────────────────
    [AutomaticRetry(Attempts = 3, DelaysInSeconds = new[] { 60, 120, 300 })]
    public async Task SendReviewRequestAsync(int bookingNumber)
    {
        var booking = await _reminderRepo.GetBookingByNumberAsync(bookingNumber);
        if (booking == null) return;

        // تحقق تاني إن مفيش Token أو Reminder معمول قبل كده
        if (booking.ReviewToken != null) return;

        var alreadySent = await _reminderRepo
            .ReminderAlreadySentAsync(bookingNumber, ReminderType.ReviewRequest);
        if (alreadySent) return;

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

        // ─── إيميل للـ Tourist ────────────────────────────────────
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

                    </div>"
                );

                Console.WriteLine("REVIEW EMAIL SENT SUCCESSFULLY");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"REVIEW EMAIL ERROR: {ex.Message}");
                throw; // ← مهم عشان الـ AutomaticRetry يشتغل
            }
        }

        // ─── سجل الـ Reminder ─────────────────────────────────────
        await _reminderRepo.AddReminderAsync(new BookingReminder
        {
            BookingNumber = booking.BookingNumber,
            ReminderType = ReminderType.ReviewRequest,
            SentToTourist = true
        });

        await _reminderRepo.SaveChangesAsync();
    }
}

