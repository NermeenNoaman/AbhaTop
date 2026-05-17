using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Services; // 👈 تأكدي إن مسار الـ EmailService مضاف هنا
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
        private readonly IEmailService _emailService; // 👈 1. حقن خدمة الإيميل

        public PaymentController(ApplicationDbContext context, IConfiguration configuration, IEmailService emailService)
        {
            _context = context;
            _moyasarSecretKey = configuration["Moyasar:SecretKey"];
            _emailService = emailService; // 👈 2. تعيين خدمة الإيميل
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

        // Phase 2: Verify Payment Status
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
                        if (type == "GuideSubscription")
                        {
                            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == referenceId);
                            if (guide != null)
                            {
                                // 💡 ملحوظة: الحساب بيفضل قيد الانتظار (Status لا تتغير لـ true هنا) لحين قبول الأدمن مانيوال
                                guide.StartSubscription = DateOnly.FromDateTime(DateTime.Now);
                                guide.SubscriptionExpiry = DateOnly.FromDateTime(DateTime.Now.AddYears(1));

                                _context.Guides.Update(guide);
                            }
                            else
                            {
                                return BadRequest($"Guide with ID {referenceId} not found in database.");
                            }
                        }
                        else if (type == "Booking")
                        {
                            var booking = await _context.Bookings.FirstOrDefaultAsync(b => b.BookingNumber == referenceId);
                            if (booking != null)
                            {
                                booking.Status = "Paid";
                                _context.Invoices.Add(new Invoice
                                {
                                    BookingId = referenceId,
                                    ProcessType = "Booking",
                                    InvoiceType = "Final",
                                    Subtotal = paidAmountFromMoyasar,
                                    VatAmount = 0,
                                    InsuranceAmount = 0
                                });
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

                                // جلب السلة الخاصة بالمستخدم ومسح محتوياتها فوراً لأن الدفع تم بنجاح!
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
                        await dbTransaction.CommitAsync(); // 🔐 تم حفظ التغييرات في قاعدة البيانات بنجاح

                        // 💡 3. جلب بيانات المستخدم لإرسال الإيميل التلقائي له بناءً على نوع العملية
                        var currentUser = await _context.Users.FindAsync(userId);
                        if (currentUser != null && !string.IsNullOrEmpty(currentUser.Email))
                        {
                            if (type == "GuideSubscription")
                            {
                                var dbGuide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
                                if (dbGuide != null)
                                {
                                    string mailSubject = "🧾 تأكيد استلام رسوم الاشتراك - منصة أبها توب";
                                    string mailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                                            <div style='text-align: center; margin-bottom: 20px;'>
                                                <h2 style='color: #3B82F6; margin: 5px 0;'>تم استلام مدفوعاتك بنجاح 💰</h2>
                                                <p style='color: #666; font-size: 14px;'>طلب الانضمام قيد المراجعة حالياً</p>
                                            </div>
                                            
                                            <p>مرحباً الكابتن <b>{currentUser.FullName}</b>،</p>
                                            <p>نشكرك على إتمام عملية الدفع الخاصة بالاشتراك السنوي للمرشدين السياحيين في منصة أبها توب. نود إعلامك بأن عملية الدفع قد تمت بنجاح وبانتظار مراجعة وقبول الإدارة لحسابك.</p>
                                            
                                            <div style='background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #e5e7eb;'>
                                                <h3 style='color: #374151; margin-top: 0; border-bottom: 1px solid #eee; padding-bottom: 8px;'>تفاصيل عملية الدفع:</h3>
                                                <p style='margin: 8px 0;'><b>نوع العملية:</b> رسوم اشتراك سنوي (مرشد سياحي)</p>
                                                <p style='margin: 8px 0;'><b>المبلغ المدفوع:</b> 300.00 ريال سعودي</p>
                                                <p style='margin: 8px 0;'><b>حالة الطلب الحالية:</b> في انتظار موافقة الأدمن (Pending Admin Approval)</p>
                                            </div>

                                            <div style='background: #fffbeb; padding: 15px; border-radius: 8px; border: 1px solid #fef3c7; text-align: center;'>
                                                <p style='margin: 0; color: #b45309; font-weight: bold;'>⚠️ طلبك الآن قيد التدقيق، وسيتم إرسال إيميل تلقائي آخر فور قبول الأدمن للـ Request وتفعيل حسابك للدخول إلى المنصة.</p>
                                            </div>
                                            
                                            <p style='text-align: center; color: #888; font-size: 12px; margin-top: 25px;'>إدارة منصة أبها توب</p>
                                        </div>";

                                    await _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
                                }
                            }
                            else if (type == "ProductOrder")
                            {
                                var dbOrder = await _context.Orders
                                    .Include(o => o.OrderItems)
                                    .FirstOrDefaultAsync(o => o.OrderNumber == referenceId);

                                if (dbOrder != null)
                                {
                                    string mailSubject = $"فاتورة شراء رقم #{dbOrder.OrderNumber} - منصة أبها توب";
                                    string mailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                                            <h2 style='color: #4F46E5; text-align: center;'>فاتورة شراء رقم #{dbOrder.OrderNumber}</h2>
                                            <p>مرحباً <b>{currentUser.FullName}</b>، تم تأكيد عملية الدفع بنجاح وإليك تفاصيل طلبك:</p>
                                            
                                            <table style='width: 100%; border-collapse: collapse; margin-top: 15px;'>
                                                <tr style='background-color: #f1f5f9; border-bottom: 2px solid #ddd;'>
                                                    <th style='padding: 10px; text-align: right;'>اسم المنتج</th>
                                                    <th style='padding: 10px; text-align: left;'>السعر</th>
                                                </tr>";

                                    foreach (var item in dbOrder.OrderItems)
                                    {
                                        mailBody += $@"
                                                <tr style='border-bottom: 1px solid #eee;'>
                                                    <td style='padding: 10px;'>منتج رقم {item.EntityId}</td>
                                                    <td style='padding: 10px; text-align: left;'>{item.FinalPrice} ريال</td>
                                                </tr>";
                                    }

                                    mailBody += $@"
                                            </table>
                                            
                                            <div style='margin-top: 20px; background: #fafafa; padding: 15px; border-radius: 8px; border: 1px solid #eaeaea;'>
                                                <p style='margin: 5px 0;'><b>المبلغ الأساسي:</b> {dbOrder.TotalBase} ريال</p>
                                                <p style='margin: 5px 0;'><b>الضريبة (VAT):</b> {dbOrder.TotalVat} ريال</p>
                                                <hr style='border: none; border-top: 1px solid #ddd; margin: 10px 0;' />
                                                <p style='font-size: 18px; color: #4F46E5; margin: 0;'><b>الإجمالي الكلي المدفوع:</b> {dbOrder.GrandTotal} ريال</p>
                                            </div>
                                            <p style='text-align: center; color: #888; font-size: 12px; margin-top: 20px;'>شكراً لتسوقك معنا - منصة أبها توب</p>
                                        </div>";

                                    await _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
                                }
                            }
                            else if (type == "Booking")
                            {
                                var dbBooking = await _context.Bookings
                                    .Include(b => b.BookingDetails)
                                    .FirstOrDefaultAsync(b => b.BookingNumber == referenceId);

                                if (dbBooking != null)
                                {
                                    string mailSubject = $"تأكيد حجز رحلة رقم #{dbBooking.BookingNumber} - منصة أبها توب";
                                    string mailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                                            <h2 style='color: #0EA5E9; text-align: center;'>تم تأكيد حجزك بنجاح! 🗺️</h2>
                                            <p>مرحباً <b>{currentUser.FullName}</b>، تم دفع رسوم الحجز بنجاح وتأكيد ميعادك مع المرشد.</p>
                                            
                                            <div style='background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 15px 0;'>
                                                <h3>تفاصيل الحجز الأساسية:</h3>
                                                <p><b>رقم الحجز:</b> {dbBooking.BookingNumber}</p>
                                                <p><b>رقم الهاتف:</b> {currentUser.PhoneNumber ?? "غير مسجل"}</p>
                                                <p><b>تاريخ الحجز:</b> {dbBooking.BookingDate.ToString("yyyy-MM-dd")}</p>
                                            </div>

                                            <div style='background: #e0f2fe; padding: 15px; border-radius: 8px;'>
                                                <p style='font-size: 18px; color: #0284C7; margin: 0;'><b>إجمالي المبلغ المدفوع:</b> {dbBooking.TotalAmount} ريال</p>
                                            </div>
                                            <p style='text-align: center; color: #888; font-size: 12px; margin-top: 20px;'>رحلة سعيدة وممتعة - منصة أبها توب</p>
                                        </div>";

                                    await _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
                                }
                            }
                        }

                        return Ok(new { Message = "Payment verified!", Type = type });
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

    public class PaymentRequestDto
    {
        [JsonPropertyName("type")]
        public string Type { get; set; }

        [JsonPropertyName("referenceId")]
        public int ReferenceId { get; set; }

        [JsonPropertyName("paymentMethod")]
        public string? PaymentMethod { get; set; }
    }
}