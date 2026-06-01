using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.Bookings;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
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

                        string globalMailSubject = "";
                        string globalMailBody = "";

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

                            if (!string.IsNullOrEmpty(currentUser.Email))
                            {
                                if (firstDetail != null && firstDetail.EntityType == BookingEntityType.Destination)
                                {
                                    var destination = await _context.Destinations
                                        .Include(d => d.Guide)
                                        .ThenInclude(g => g.User)
                                        .FirstOrDefaultAsync(d => d.Id == firstDetail.EntityId);

                                    string destTitle = destination != null ? destination.TitleAr : "رحلتك السياحية";
                                    string guideName = destination?.Guide != null ? destination.Guide.NameAr : "المرشد المعتمد للمجموعة";
                                    string location = destination != null ? destination.LocationAr : "أبها";

                                    globalMailSubject = $"✨ جاهز للمغامرة؟ تم تأكيد حجز رحلتك رقم #{booking.BookingNumber}";
                                    globalMailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; background-color: #ffffff;'>
                                            <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #38bdf8; padding-bottom: 15px;'>
                                                <h2 style='color: #0284c7; margin: 5px 0;'>ربط الأحزمة وتجهيز الشنط! 🎒✈️</h2>
                                            </div>
                                            <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                            <p>لقد قمنا بتأكيد حجز مقعدك في الجولة السياحية المميزة <b>({destTitle})</b>:</p>
                                            <div style='background: #f0f9ff; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bae6fd;'>
                                                <p><b>رقم الحجز المرجعي:</b> #{booking.BookingNumber}</p>
                                                <p><b>تاريخ انطلاق الجولة:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                <p><b>كابتن وموجه الرحلة:</b> {guideName}</p>
                                                <p><b>نقطة التجمع:</b> {location}</p>
                                                <p><b>عدد الأفراد:</b> {firstDetail.NoOfAdults} بالغين، و {firstDetail.NoOfChildren} أطفال</p>
                                                <hr style='border: none; border-top: 1px solid #bae6fd; margin: 12px 0;' />
                                                <p style='font-size: 18px; color: #0369a1; margin: 0; font-weight: bold;'>💰 الإجمالي المدفوع: {booking.TotalAmount} ريال سعودي</p>
                                            </div>
                                        </div>";
                                }
                                else if (firstDetail != null && firstDetail.EntityType == BookingEntityType.HeritageStay)
                                {
                                    var heritageStay = await _context.HeritageStays.FirstOrDefaultAsync(h => h.Id == firstDetail.EntityId);
                                    string stayTitle = heritageStay != null ? heritageStay.TitleAr : "النزل الريفي التراثي";
                                    string stayLocation = heritageStay != null ? heritageStay.LocationAr : "عسير";

                                    globalMailSubject = $"🏡 أهلاً بك في بيتك الثاني! تم تأكيد إقامتك رقم #{booking.BookingNumber}";
                                    globalMailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; background-color: #ffffff;'>
                                            <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #22c55e; padding-bottom: 15px;'>
                                                <h2 style='color: #22c55e; margin: 5px 0;'>الاسترخاء والهدوء بانتظارك! 🏡🌿</h2>
                                            </div>
                                            <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                            <p>يسعدنا تأكيد إقامتك الاسترخائية في نُزل <b>({stayTitle})</b>:</p>
                                            <div style='background: #f0fdf4; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bbf7d0;'>
                                                <p><b>رقم الحجز المرجعي:</b> #{booking.BookingNumber}</p>
                                                <p><b>تاريخ تسجيل الوصول:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                <p><b>تاريخ تسجيل المغادرة:</b> {booking.EndDate.ToString("yyyy-MM-dd")}</p>
                                                <p><b>الموقع:</b> {stayLocation}</p>
                                                <hr style='border: none; border-top: 1px solid #bbf7d0; margin: 12px 0;' />
                                                <p style='font-size: 18px; color: #166534; margin: 0; font-weight: bold;'>💰 الإجمالي المدفوع: {booking.TotalAmount} ريال سعودي</p>
                                            </div>
                                        </div>";
                                }
                            }
                        }
                        else if (type == "ProductOrder")
                        {
                            // 🎯 تفعيل وإشعال إرسال فاتورة المتجر المفقودة الحين بالكامل
                            var order = await _context.Orders
                                .Include(o => o.OrderItems)
                                .FirstOrDefaultAsync(o => o.OrderNumber == referenceId);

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

                                // 🎯 بناء جدول المنتجات التي اشتراها السائح ديناميكياً لإرسال الفاتورة بالملي
                                string itemsTableRows = "";
                                foreach (var item in order.OrderItems)
                                {
                                    var product = await _context.Souvenirs.FindAsync(item.EntityId);
                                    string productName = product != null ? product.TitleAr : "منتج من المتجر";
                                    itemsTableRows += $@"
                                        <tr>
                                            <td style='padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: right;'>{productName}</td>
                                            <td style='padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: center;'>{item.Quantity}</td>
                                            <td style='padding: 10px; border-bottom: 1px solid #e2e8f0; text-align: left;'>{item.FinalPrice} ر.س</td>
                                        </tr>";
                                }

                                globalMailSubject = $"🛍️ فاتورة شراء رقم #{order.OrderNumber} من متجر الهدايا - أبها توب";
                                globalMailBody = $@"
                                    <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #cbd5e1; max-width: 600px; margin: auto; border-radius: 16px; background-color: #ffffff;'>
                                        <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #f59e0b; padding-bottom: 15px;'>
                                            <h2 style='color: #d97706; margin: 5px 0;'>شكراً لتسوقك من متجرنا! 🎁🛒</h2>
                                            <p style='color: #64748b; font-size: 14px;'>تمت عملية السداد وجاري تجهيز طلبك الحين للشحن</p>
                                        </div>
                                        <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                        <p>يسعدنا تأكيد استلام مدفوعات طلب شراء السوفينيرز والمنتجات رقم <b>#{order.OrderNumber}</b>، وإليك بيان الفاتورة الرسمية التفصيلية لمشترياتك:</p>
                                        
                                        <table style='width: 100%; border-collapse: collapse; margin: 20px 0;'>
                                            <thead>
                                                <tr style='background-color: #f8fafc; border-bottom: 2px solid #cbd5e1;'>
                                                    <th style='padding: 10px; text-align: right; color: #475569;'>المنتج</th>
                                                    <th style='padding: 10px; text-align: center; color: #475569;'>الكمية</th>
                                                    <th style='padding: 10px; text-align: left; color: #475569;'>السعر</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {itemsTableRows}
                                            </tbody>
                                        </table>

                                        <div style='background: #fffbef; padding: 15px; border-radius: 12px; border: 1px solid #fef3c7; margin-top: 15px;'>
                                            <p style='margin: 5px 0;'><b>طريقة الدفع:</b> بطاقة ائتمانية / أونلاين</p>
                                            <p style='margin: 5px 0;'><b>ضريبة القيمة المضافة المسددة:</b> {order.TotalVat ?? 0} ر.س</p>
                                            <hr style='border: none; border-top: 1px solid #fef3c7; margin: 10px 0;' />
                                            <p style='font-size: 18px; color: #b45309; margin: 0; font-weight: bold;'>💰 الإجمالي الكلي الخاتمي: {order.GrandTotal} ريال سعودي</p>
                                        </div>
                                        <p style='text-align: center; color: #94a3b8; font-size: 11px; margin-top: 25px;'>تسوق ممتع دائماً - فريق متجر أبها توب</p>
                                    </div>";
                            }
                        }

                        await _context.SaveChangesAsync();
                        await dbTransaction.CommitAsync();

                        // إرسال الإيميل الصافي الموحد خارج الـ Transaction لسرعة الشبكة
                        if (!string.IsNullOrEmpty(currentUser.Email) && !string.IsNullOrEmpty(globalMailSubject) && !string.IsNullOrEmpty(globalMailBody))
                        {
                            _ = _emailService.SendEmailAsync(currentUser.Email, globalMailSubject, globalMailBody);
                        }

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