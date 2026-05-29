using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PaymentController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly string _moyasarSecretKey;
        private readonly IEmailService _emailService;

        public PaymentController(ApplicationDbContext context, IConfiguration configuration, IEmailService emailService)
        {
            _context = context;
            _moyasarSecretKey = configuration["Moyasar:SecretKey"];
            _emailService = emailService;
        }

        // Phase 1: Initiate Payment
        [HttpPost("initiate")]
        public async Task<IActionResult> InitiatePayment([FromBody] PaymentRequestDto request)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            decimal finalAmount = 0;
            int actualReferenceId = request.ReferenceId;

            if (request.Type == "GuideSubscription")
            {
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null) return NotFound("Guide profile not found for this user.");

                actualReferenceId = guide.GuideId;
                finalAmount = 300;
            }
            else if (request.Type == "Booking")
            {
                var booking = await _context.Bookings
                    .Include(b => b.BookingDetails)
                    .FirstOrDefaultAsync(b => b.BookingNumber == request.ReferenceId);

                if (booking == null) return NotFound("Booking not found");
                finalAmount = booking.BookingDetails.Sum(d => d.PriceAtBooking);

                booking.TotalAmount = finalAmount;
                await _context.SaveChangesAsync();
            }
            else if (request.Type == "ProductOrder")
            {
                var order = await _context.Orders.FirstOrDefaultAsync(o => o.OrderNumber == request.ReferenceId);
                if (order == null) return NotFound("Order not found");
                finalAmount = order.GrandTotal;
            }

            if (finalAmount <= 0) return BadRequest("Amount must be greater than zero");

            using var client = new HttpClient();
            var authToken = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes($"{_moyasarSecretKey}:"));
            client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", authToken);

            var requestData = new
            {
                amount = (int)(finalAmount * 100),
                currency = "SAR",
                description = $"Payment for {request.Type} - ID: {actualReferenceId}",
                success_url = "http://localhost:5173/payment-callback",
                metadata = new
                {
                    Type = request.Type,
                    Id = actualReferenceId.ToString(),
                    UserId = userId.ToString()
                }
            };

            var response = await client.PostAsJsonAsync("https://api.moyasar.com/v1/invoices", requestData);
            var result = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode) return BadRequest(result);
            return Ok(result);
        }

        // Phase 2: Verify Payment Status & Update Trip Status to "Confirmed" automatically upon payment success
        [HttpGet("verify/{paymentId}")]
        public async Task<IActionResult> VerifyPayment(string paymentId)
        {
            using var client = new HttpClient();
            var authToken = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes($"{_moyasarSecretKey}:"));
            client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", authToken);

            var response = await client.GetAsync($"https://api.moyasar.com/v1/invoices/{paymentId}");
            if (!response.IsSuccessStatusCode) return BadRequest("Verification failed with Moyasar.");

            var jsonString = await response.Content.ReadAsStringAsync();
            using var doc = JsonDocument.Parse(jsonString);
            var payment = doc.RootElement;

            if (payment.GetProperty("status").GetString() == "paid")
            {
                var metadata = payment.GetProperty("metadata");

                string type = metadata.TryGetProperty("Type", out var t1) ? t1.GetString() : (metadata.TryGetProperty("type", out var t2) ? t2.GetString() : "");
                string idStr = metadata.TryGetProperty("Id", out var i1) ? i1.GetString() : (metadata.TryGetProperty("id", out var i2) ? i2.GetString() : "0");
                string userIdStr = metadata.TryGetProperty("UserId", out var u1) ? u1.GetString() : (metadata.TryGetProperty("userId", out var u2) ? u2.GetString() : "0");

                int referenceId = int.Parse(idStr);
                int userId = int.Parse(userIdStr);
                decimal paidAmountFromMoyasar = payment.GetProperty("amount").GetDecimal() / 100;

                var strategy = _context.Database.CreateExecutionStrategy();

                return await strategy.ExecuteAsync(async () =>
                {
                    using var dbTransaction = await _context.Database.BeginTransactionAsync();
                    try
                    {
                        var currentUser = await _context.Users.FindAsync(userId);
                        if (currentUser == null) return BadRequest("User not found.");

                        if (type == "GuideSubscription")
                        {
                            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == referenceId);
                            if (guide != null)
                            {
                                guide.StartSubscription = DateOnly.FromDateTime(DateTime.Now);
                                guide.SubscriptionExpiry = DateOnly.FromDateTime(DateTime.Now.AddYears(1));
                                _context.Guides.Update(guide);
                            }
                            else
                            {
                                return BadRequest($"Guide with ID {referenceId} not found.");
                            }
                        }
                        else if (type == "Booking")
                        {
                            var booking = await _context.Bookings
                                .Include(b => b.BookingDetails)
                                .FirstOrDefaultAsync(b => b.BookingNumber == referenceId);

                            if (booking == null) return NotFound("Booking not found");

                            // 🔥 التعديل السحري: الحجز يتحول تلقائياً إلى Confirmed لأن الدفع نجح مية في المية
                            booking.Status = "Confirmed";

                            _context.Invoices.Add(new Invoice
                            {
                                BookingId = referenceId,
                                ProcessType = "Booking",
                                InvoiceType = "Final",
                                Subtotal = paidAmountFromMoyasar,
                                VatAmount = 0,
                                InsuranceAmount = 0
                            });

                            _context.BookingStatuses.Add(new BookingStatus
                            {
                                UserId = userId,
                                BookingId = referenceId,
                                OldStatus = "Pending",
                                NewStatus = "Confirmed",
                                DateChange = DateOnly.FromDateTime(DateTime.Now)
                            });

                            await _context.SaveChangesAsync();

                            // حساب العوائد المالية واحتجاز صافي ربح المرشد في الـ PendingBalance ديناميكياً
                            var systemSettings = await _context.SystemSettings.FirstOrDefaultAsync();
                            decimal commissionRate = systemSettings != null ? systemSettings.CommissionRate : 20.00m;

                            var firstDetail = booking.BookingDetails.FirstOrDefault();
                            if (firstDetail != null && firstDetail.EntityType == BookingEntityType.Destination && firstDetail.GuideId.HasValue)
                            {
                                var guide = await _context.Guides.FindAsync(firstDetail.GuideId.Value);
                                if (guide != null)
                                {
                                    decimal commissionAmount = paidAmountFromMoyasar * (commissionRate / 100m);
                                    decimal guideNetShare = paidAmountFromMoyasar - commissionAmount;

                                    var guideWallet = await _context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == guide.UserId);
                                    if (guideWallet == null)
                                    {
                                        guideWallet = new Wallet { OwnerId = guide.UserId, Balance = 0, PendingBalance = 0 };
                                        _context.Wallets.Add(guideWallet);
                                    }

                                    guideWallet.PendingBalance += guideNetShare;
                                    _context.Wallets.Update(guideWallet);
                                }
                            }

                            // إرسال الإيميلات التنبيهية
                            if (!string.IsNullOrEmpty(currentUser.Email))
                            {
                                string mailSubject = "";
                                string mailBody = "";

                                if (firstDetail != null && firstDetail.EntityType == BookingEntityType.Destination)
                                {
                                    var destination = await _context.Destinations
                                        .Include(d => d.Guide)
                                        .ThenInclude(g => g.User)
                                        .FirstOrDefaultAsync(d => d.Id == firstDetail.EntityId);

                                    string destTitle = destination != null ? destination.TitleAr : "رحلتك السياحية";
                                    string guideName = destination?.Guide != null ? destination.Guide.NameAr : "المرشد المعتمد للمجموعة";
                                    string location = destination != null ? destination.LocationAr : "أبها";

                                    // إيميل السائح
                                    mailSubject = $"✨ جاهز للمغامرة؟ تم تأكيد حجز رحلتك رقم #{booking.BookingNumber}";
                                    mailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); background-color: #ffffff;'>
                                            <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #38bdf8; padding-bottom: 15px;'>
                                                <h2 style='color: #0284c7; margin: 5px 0;'>ربط الأحزمة وتجهيز الشنط! 🎒✈️</h2>
                                                <p style='color: #64748b; font-size: 14px; margin: 5px 0;'>تمت عملية الدفع بنجاح ورحلتك القادمة أصبحت مؤكدة</p>
                                            </div>
                                            <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                            <p style='color: #334155; line-height: 1.6;'>يسعدنا جداً اختيارك لمنصة أبها توب السياحية لتنظيم يومك. لقد قمنا بتأكيد حجز مقعدك في الجولة السياحية المميزة <b>({destTitle})</b>، وإليك تفاصيل انطلاق المغامرة:</p>
                                            <div style='background: #f0f9ff; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bae6fd;'>
                                                <h3 style='color: #0369a1; margin-top: 0; border-bottom: 1px solid #bae6fd; padding-bottom: 8px; font-size: 16px;'>🗺️ تفاصيل الرحلة البرية والسياحية:</h3>
                                                <p style='margin: 8px 0;'><b>رقم الحجز المرجعي:</b> #{booking.BookingNumber}</p>
                                                <p style='margin: 8px 0;'><b>تاريخ انطلاق الجولة:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                <p style='margin: 8px 0;'><b>تاريخ العودة والانتهاء:</b> {booking.EndDate.ToString("yyyy-MM-dd")}</p>
                                                <p style='margin: 8px 0;'><b>كابتن وموجه الرحلة:</b> {guideName}</p>
                                                <p style='margin: 8px 0;'><b>نقطة التجمع والاتطلاق الأساسية:</b> {location}</p>
                                                <p style='margin: 8px 0;'><b>عدد أفراد المجموعة المحجوز لهم:</b> {firstDetail.NoOfAdults} بالغين، و {firstDetail.NoOfChildren} أطفال</p>
                                                <hr style='border: none; border-top: 1px solid #bae6fd; margin: 12px 0;' />
                                                <p style='font-size: 18px; color: #0369a1; margin: 0; font-weight: bold;'>💰 الإجمالي الكلي المدفوع: {booking.TotalAmount} ريال سعودي</p>
                                            </div>
                                            <div style='background: #f0fdf4; padding: 15px; border-radius: 10px; border: 1px solid #bbf7d0; text-align: center;'>
                                                <p style='margin: 0; color: #166534; font-weight: bold;'>💡 نصيحة أبها توب: يرجى التواجد في نقطة التجمع قبل الانطلاق بنصف ساعة، والتواصل مع الكابتن عبر الشات لأي استفسارات إضافية.</p>
                                            </div>
                                            <p style='text-align: center; color: #94a3b8; font-size: 11px; margin-top: 25px;'>رحلة سعيدة نتمناها لك - فريق دعم أبها توب</p>
                                        </div>";

                                    // إرسال إيميل تنبيهي فوري للمرشد السياحي المشرف على هذه الرحلة
                                    if (destination?.Guide?.User != null && !string.IsNullOrEmpty(destination.Guide.User.Email))
                                    {
                                        string guideSubject = $"🎒 حجز جديد مؤكد في رحلتك: {destTitle}";
                                        string guideBody = $@"
                                            <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); background-color: #ffffff;'>
                                                <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #0284c7; padding-bottom: 15px;'>
                                                    <h2 style='color: #0284c7; margin: 5px 0;'>مرحباً كابتن {destination.Guide.User.FullName} 👋</h2>
                                                    <p style='color: #64748b; font-size: 14px; margin: 5px 0;'>تم انضمام سائح جديد لمجموعتك بنجاح</p>
                                                </div>
                                                <p style='font-size: 15px;'>نود إعلامك بأن السائح <b>{currentUser.FullName}</b> قد أتم حجز وسداد رسوم الرحلة السياحية الخاصة بك <b>({destTitle})</b>.</p>
                                                <div style='background: #f8fafc; padding: 15px; border-radius: 12px; margin: 20px 0; border: 1px solid #cbd5e1;'>
                                                    <p style='margin: 6px 0;'><b>رقم الحجز المرجعي:</b> #{booking.BookingNumber}</p>
                                                    <p style='margin: 6px 0;'><b>تاريخ بدء الجولة:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                    <p style='margin: 6px 0;'><b>تاريخ انتهاء الجولة:</b> {booking.EndDate.ToString("yyyy-MM-dd")}</p>
                                                    <p style='margin: 6px 0;'><b>عدد أفراد عائلة السائح:</b> {firstDetail.NoOfAdults} بالغين، و {firstDetail.NoOfChildren} أطفال</p>
                                                </div>
                                                <div style='background: #fffbeb; padding: 12px; border-radius: 10px; border: 1px solid #fef3c7; text-align: center;'>
                                                    <p style='margin: 0; color: #b45309; font-weight: bold;'>💡 يرجى الدخول على لوحة التحكم الخاصة بك لبدء التنسيق وتحديد نقطة التجمع مع السائح عبر نظام الشات الآمن للمنصة.</p>
                                                </div>
                                                <p style='text-align: center; color: #94a3b8; font-size: 11px; margin-top: 25px;'>منصة أبها توب السياحية</p>
                                            </div>";

                                        _ = _emailService.SendEmailAsync(destination.Guide.User.Email, guideSubject, guideBody);
                                    }
                                }
                                else if (firstDetail != null && firstDetail.EntityType == BookingEntityType.HeritageStay)
                                {
                                    var heritageStay = await _context.HeritageStays.FirstOrDefaultAsync(h => h.Id == firstDetail.EntityId);
                                    string stayTitle = heritageStay != null ? heritageStay.TitleAr : "النزل الريفي التراثي";
                                    string stayLocation = heritageStay != null ? heritageStay.LocationAr : "عسير";
                                    int maxGuests = heritageStay != null ? heritageStay.MaxGuests : 4;

                                    mailSubject = $"🏡 أهلاً بك في بيتك التراثي الثاني! تم تأكيد إقامتك رقم #{booking.BookingNumber}";
                                    mailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; box-shadow: 0 4px 12px rgba(0,0,0,0.05); background-color: #ffffff;'>
                                            <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #22c55e; padding-bottom: 15px;'>
                                                <h2 style='color: #22c55e; margin: 5px 0;'>الاسترخاء والهدوء بانتظارك! 🏡🌿</h2>
                                                <p style='color: #64748b; font-size: 14px; margin: 5px 0;'>تم تأكيد عملية الدفع وتأمين حجز النُزل بالكامل لكم</p>
                                            </div>
                                            <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                            <p style='color: #334155; line-height: 1.6;'>نشكرك على إتمام الدفع الإلكتروني. يسعدنا تأكيد إقامتك الاسترخائية الساحرة في قلب الطبيعة التراثية لنُزل <b>({stayTitle})</b>. جهزنا لكم الأجواء لتستمتعوا بعبق الماضي الجميل:</p>
                                            <div style='background: #f0fdf4; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bbf7d0;'>
                                                <h3 style='color: #166534; margin-top: 0; border-bottom: 1px solid #bbf7d0; padding-bottom: 8px; font-size: 16px;'>📋 تفاصيل الإقامة الفندقية والتراثية:</h3>
                                                <p style='margin: 8px 0;'><b>رقم الحجز المرجعي للطلب:</b> #{booking.BookingNumber}</p>
                                                <p style='margin: 8px 0;'><b>تاريخ تسجيل الوصول (Check-In):</b> {booking.StartDate.ToString("yyyy-MM-dd")} </p>
                                                <p style='margin: 8px 0;'><b>تاريخ تسجيل المغادرة (Check-Out):</b> {booking.EndDate.ToString("yyyy-MM-dd")} </p>
                                                <p style='margin: 8px 0;'><b>عنوان وموقع النُزل الريفي:</b> {stayLocation}</p>
                                                <p style='margin: 8px 0;'><b>الحد الأقصى المسموح به للزوار بالنُزل:</b> {maxGuests} أفراد</p>
                                                <p style='margin: 8px 0;'><b>تفاصيل أعداد ضيوفنا الكرام:</b> {firstDetail.NoOfAdults} بالغين، و {firstDetail.NoOfChildren} أطفال</p>
                                                <hr style='border: none; border-top: 1px solid #bbf7d0; margin: 12px 0;' />
                                                <p style='font-size: 18px; color: #166534; margin: 0; font-weight: bold;'>💰 الإجمالي الكلي المسدد: {booking.TotalAmount} ريال سعودي</p>
                                            </div>
                                            <div style='background: #fffbeb; padding: 15px; border-radius: 10px; border: 1px solid #fef3c7; text-align: center;'>
                                                <p style='margin: 0; color: #b45309; font-weight: bold;'>⚠️ ملاحظة هامة: الحفاظ على الطابع التراثي والممتلكات داخل النزل رغبة مشتركة، نتمنى لكم قضاء أوقات دافئة ومليئة بالراحة والسلام.</p>
                                            </div>
                                            <p style='text-align: center; color: #94a3b8; font-size: 11px; margin-top: 25px;'>إقامة سعيدة وموفقة - فريق منصة أبها توب</p>
                                        </div>";
                                }

                                if (!string.IsNullOrEmpty(mailSubject) && !string.IsNullOrEmpty(mailBody))
                                {
                                    _ = _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
                                }
                            }
                        }
                        else if (type == "ProductOrder")
                        {
                            var order = await _context.Orders.FirstOrDefaultAsync(o => o.OrderNumber == referenceId);
                            if (order != null)
                            {
                                order.PaymentStatus = "Paid";
                                order.Status = "Processing";
                                order.PaymentMethod = "Online";

                                _context.Invoices.Add(new Invoice
                                {
                                    OrderId = referenceId,
                                    ProcessType = "Order",
                                    InvoiceType = "Store",
                                    Subtotal = order.GrandTotal - (order.TotalVat ?? 0),
                                    VatAmount = order.TotalVat ?? 0,
                                    InsuranceAmount = order.TotalInsurance ?? 0
                                });

                                var userCart = await _context.Carts
                                    .Include(c => c.CartItems)
                                    .FirstOrDefaultAsync(c => c.UserId == userId);

                                if (userCart != null && userCart.CartItems.Any())
                                {
                                    _context.CartItems.RemoveRange(userCart.CartItems);
                                }
                            }
                        }

                        await _context.SaveChangesAsync();
                        await dbTransaction.CommitAsync();

                        if (type == "GuideSubscription" && !string.IsNullOrEmpty(currentUser.Email))
                        {
                            string mailSubject = "🧾 تأكيد استلام رسوم الاشتراك - منصة أبها توب";
                            string mailBody = $@"
                                <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                                    <h2 style='color: #3B82F6; text-align: center;'>تم استلام مدفوعاتك بنجاح 💰</h2>
                                    <p>مرحباً الكابتن <b>{currentUser.FullName}</b>، تم استلام رسوم الاشتراك السنوي 300 ريال وحسابك الآن قيد المراجعة والتدقيق من قبل الإدارة.</p>
                                </div>";
                            _ = _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
                        }

                        return Ok(new { Message = "Payment verified successfully and state synced!", Type = type });
                    }
                    catch (Exception ex)
                    {
                        await dbTransaction.RollbackAsync();
                        return StatusCode(500, $"Database Error: {ex.Message}");
                    }
                });
            }
            return BadRequest("Payment status is not paid.");
        }
    }
}

public class PaymentRequestDto
{
    [JsonPropertyName("type")]
    public string Type { get; set; }

    [JsonPropertyName("referenceId")]
    public int ReferenceId { get; set; }

    [JsonPropertyName("paymentMethod")]
    public string? PaymentMethod { get; set; }
}