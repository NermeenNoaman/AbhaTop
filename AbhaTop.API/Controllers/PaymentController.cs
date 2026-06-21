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
using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Security.Claims;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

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
            string descriptionText = "";

            var bookingMetadata = new Dictionary<string, string>
            {
                { "Type", request.Type },
                { "UserId", userId.ToString() },
                { "EntityId", request.EntityId.ToString() },
                { "StartDate", request.StartDate ?? "" },
                { "EndDate", request.EndDate ?? "" },
                { "NoOfAdults", request.NoOfAdults.ToString() },
                { "NoOfChildren", request.NoOfChildren.ToString() },
                { "NoOfElderly", request.NoOfElderly.ToString() },
                { "Notes", request.Notes ?? "" },
                { "PaymentMethod", request.PaymentMethod ?? "Online" }
            };

            if (request.Type == "GuideSubscription")
            {
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
                if (guide == null) return NotFound("Guide profile not found.");

                var systemSettings = await _context.SystemSettings.FirstOrDefaultAsync();
                if (systemSettings != null && !systemSettings.IsGuideSubscriptionRequired)
                {
                    return Ok(new { isFree = true, message = "الاشتراك مجاني حالياً." });
                }

                finalAmount = systemSettings != null ? systemSettings.GuideSubscriptionFee : 300;
                descriptionText = $"Guide Subscription - Guide ID: {guide.GuideId}";
                bookingMetadata.Add("Id", guide.GuideId.ToString());
            }
            else if (request.Type == "Booking")
            {
                if (string.IsNullOrEmpty(request.StartDate) || string.IsNullOrEmpty(request.BookingEntityType))
                {
                    return BadRequest("Missing required booking fields.");
                }

                bookingMetadata.Add("BookingEntityType", request.BookingEntityType);

                if (request.BookingEntityType == "Destination")
                {
                    var dest = await _context.Destinations.FindAsync(request.EntityId);
                    if (dest == null || dest.IsDeleted) return NotFound("Destination not found.");
                    finalAmount = dest.Price;
                    descriptionText = $"Booking Destination: {dest.TitleAr}";
                }
                else if (request.BookingEntityType == "AbroadDestination")
                {
                    var abroad = await _context.AbroadDestinations.FindAsync(request.EntityId);
                    if (abroad == null || abroad.isDeleted) return NotFound("Abroad Destination not found.");
                    finalAmount = abroad.price;
                    descriptionText = $"Booking Abroad Destination: {abroad.TitleAr}";
                }
                else if (request.BookingEntityType == "HeritageStay")
                {
                    var stay = await _context.HeritageStays.FindAsync(request.EntityId);
                    if (stay == null || stay.IsDeleted) return NotFound("Heritage Stay not found.");

                    var sDate = DateOnly.Parse(request.StartDate);
                    var eDate = DateOnly.Parse(request.EndDate!);
                    int nights = eDate.DayNumber - sDate.DayNumber;
                    if (nights <= 0) return BadRequest("Invalid stay dates.");

                    finalAmount = stay.PricePerNight * nights;
                    descriptionText = $"Booking Heritage Stay: {stay.TitleAr}";
                }
            }
            else if (request.Type == "ProductOrder")
            {
                var order = await _context.Orders.FirstOrDefaultAsync(o => o.OrderNumber == request.EntityId);
                if (order == null) return NotFound("Order not found");
                finalAmount = order.GrandTotal;
                descriptionText = $"Product Order ID: {order.OrderNumber}";
                bookingMetadata.Add("Id", order.OrderNumber.ToString());
            }

            if (finalAmount <= 0) return BadRequest("Amount must be greater than zero");

            var host = Request.Headers["Origin"].ToString();
            if (string.IsNullOrEmpty(host)) host = $"{Request.Scheme}://{Request.Host}";
            var callbackUrl = $"{host.TrimEnd('/')}/payment-callback";

            using var client = new HttpClient();
            var authToken = Convert.ToBase64String(System.Text.Encoding.ASCII.GetBytes($"{_moyasarSecretKey}:"));
            client.DefaultRequestHeaders.Authorization = new System.Net.Http.Headers.AuthenticationHeaderValue("Basic", authToken);

            var requestData = new
            {
                amount = (int)(finalAmount * 100),
                currency = "SAR",
                description = descriptionText,
                success_url = callbackUrl,
                metadata = bookingMetadata
            };

            var response = await client.PostAsJsonAsync("https://api.moyasar.com/v1/invoices", requestData);
            var result = await response.Content.ReadAsStringAsync();

            if (!response.IsSuccessStatusCode) return BadRequest(result);
            return Ok(result);
        }

        // Activate Free Guide
        [HttpPost("activate-free-guide")]
        public async Task<IActionResult> ActivateFreeGuide()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var systemSettings = await _context.SystemSettings.FirstOrDefaultAsync();
            if (systemSettings != null && systemSettings.IsGuideSubscriptionRequired)
            {
                return BadRequest("نظام الاشتراكات الحالي مدفوع وليس مجانياً.");
            }

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide == null) return NotFound("Guide profile not found.");

            var todayDate = DateOnly.FromDateTime(DateTime.Today);
            var expiryDate = todayDate.AddYears(1);

            guide.StartSubscription = todayDate;
            guide.SubscriptionExpiry = expiryDate;

            _context.Guides.Update(guide);
            await _context.SaveChangesAsync();

            var currentUser = await _context.Users.FindAsync(userId);
            if (currentUser != null && !string.IsNullOrEmpty(currentUser.Email))
            {
                string mailSubject = "🧾 تأكيد الاشتراك المجاني - منصة أبها توب";
                string mailBody = $@"
                    <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto; border-radius: 12px;'>
                        <h2 style='color: #22c55e; text-align: center;'>تم تفعيل اشتراكك المجاني بنجاح 🎉</h2>
                        <p>مرحباً بالكابتن <b>{currentUser.FullName}</b>، تم تفعيل حسابك بنجاح عبر نظام التسجيل المجاني، وملفك الآن قيد المراجعة والتدقيق النهائي من قبل الإدارة لتنشيطه على الموقع.</p>
                    </div>";

                _ = _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
            }

            return Ok(new { Message = "تم تفعيل الاشتراك المجاني بنجاح!" });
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

                string type = metadata.GetProperty("Type").GetString() ?? "";
                int userId = int.Parse(metadata.GetProperty("UserId").GetString() ?? "0");
                int entityId = int.Parse(metadata.GetProperty("EntityId").GetString() ?? "0");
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
                        string currentBookingStatus = "Confirmed";

                        var todayDateDateOnly = DateOnly.FromDateTime(DateTime.Today);
                        var subscriptionExpiryDateOnly = todayDateDateOnly.AddYears(1);
                        var todayDateTime = DateTime.Now;

                        if (type == "GuideSubscription")
                        {
                            int guideId = int.Parse(metadata.GetProperty("Id").GetString() ?? "0");
                            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == guideId);
                            if (guide != null)
                            {
                                guide.StartSubscription = todayDateDateOnly;
                                guide.SubscriptionExpiry = subscriptionExpiryDateOnly;
                                _context.Guides.Update(guide);
                            }
                        }
                        else if (type == "Booking")
                        {
                            string bookingEntityType = metadata.GetProperty("BookingEntityType").GetString() ?? "";
                            var startDate = DateOnly.Parse(metadata.GetProperty("StartDate").GetString() ?? "");
                            var endDate = DateOnly.Parse(metadata.GetProperty("EndDate").GetString() ?? "");
                            short noOfAdults = short.Parse(metadata.GetProperty("NoOfAdults").GetString() ?? "0");
                            short noOfChildren = short.Parse(metadata.GetProperty("NoOfChildren").GetString() ?? "0");
                            short noOfElderly = short.Parse(metadata.GetProperty("NoOfElderly").GetString() ?? "0");
                            string notes = metadata.GetProperty("Notes").GetString() ?? "";
                            string pMethod = metadata.GetProperty("PaymentMethod").GetString() ?? "Online";

                            var booking = new Booking
                            {
                                UserId = userId,
                                BookingDate = todayDateDateOnly,
                                StartDate = startDate,
                                EndDate = endDate,
                                TotalAmount = paidAmountFromMoyasar,
                                PaymentMethod = pMethod,
                                Notes = notes,
                                Status = "Confirmed"
                            };

                            await _context.Bookings.AddAsync(booking);
                            await _context.SaveChangesAsync();

                            var detail = new BookingDetail
                            {
                                BookingNumber = booking.BookingNumber,
                                EntityId = entityId,
                                PriceAtBooking = paidAmountFromMoyasar,
                                NoOfAdults = noOfAdults,
                                NoOfChildren = noOfChildren,
                                NoOfElderly = noOfElderly
                            };

                            if (bookingEntityType == "Destination")
                            {
                                detail.EntityType = BookingEntityType.Destination;
                                var dest = await _context.Destinations.FindAsync(entityId);
                                if (dest != null)
                                {
                                    detail.GuideId = dest.GuideId;

                                    var systemSettings = await _context.SystemSettings.FirstOrDefaultAsync();
                                    decimal commissionRate = systemSettings != null ? systemSettings.CommissionRate : 20.00m;
                                    decimal commissionAmount = paidAmountFromMoyasar * (commissionRate / 100m);
                                    decimal guideNetShare = paidAmountFromMoyasar - commissionAmount;

                                    var guideProfile = await _context.Guides.Include(g => g.User).FirstOrDefaultAsync(g => g.GuideId == dest.GuideId);
                                    if (guideProfile != null)
                                    {
                                        var guideWallet = await _context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == guideProfile.UserId);
                                        if (guideWallet != null)
                                        {
                                            guideWallet.PendingBalance += guideNetShare;
                                            _context.Wallets.Update(guideWallet);
                                        }

                                        // 🎯 التعديل السحري: إرسال تنبيه فوري لإيميل المرشد يبلغه بالحجز الجديد لايف
                                        if (guideProfile.User != null && !string.IsNullOrEmpty(guideProfile.User.Email))
                                        {
                                            string guideMailSubject = $"🎉 حجز جديد مـؤكد معك! - حجز رقم #{booking.BookingNumber}";
                                            string guideMailBody = $@"
                                                <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; background-color: #ffffff;'>
                                                    <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #22c55e; padding-bottom: 15px;'>
                                                        <h2 style='color: #16a34a; margin: 5px 0;'>لديك سائح جديد في جولاتك! 🗺️🚐</h2>
                                                    </div>
                                                    <p style='font-size: 16px;'>مرحباً بالكابتن <b>{guideProfile.User.FullName}</b>،</p>
                                                    <p style='font-size: 15px;'>يسعدنا إبلاغك بأن هناك سائحاً قد أتم سداد رسوم الحجز وانضم فوراً لرحلتك:</p>
                                                    <div style='background: #f0fdf4; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bbf7d0;'>
                                                        <p><b>اسم الرحلة الفعلي:</b> {dest.TitleAr}</p>
                                                        <p><b>اسم السائح الكريم:</b> {currentUser.FullName}</p>
                                                        <p><b>رقم الحجز:</b> #{booking.BookingNumber}</p>
                                                        <p><b>تاريخ انطلاق الرحلة:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                        <p><b>عدد أفراد السائح:</b> {noOfAdults} بالغين، و {noOfChildren} أطفال</p>
                                                        <hr style='border: none; border-top: 1px solid #bbf7d0; margin: 12px 0;' />
                                                        <p style='font-size: 14px; color: #166534; margin: 0;'>أرباحك الصافية تم إضافتها في الرصيد المعلق بمحفظتك بنجاح.</p>
                                                    </div>
                                                    <div style='text-align: center; margin-top: 25px;'>
                                                        <a href='https://abhatoptou.com/' style='background-color: #16a34a; color: white; padding: 12px 25px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;'>دخول لوحة التحكم لمتابعة السائح 💬</a>
                                                    </div>
                                                </div>";

                                            _ = _emailService.SendEmailAsync(guideProfile.User.Email, guideMailSubject, guideMailBody);
                                        }
                                    }

                                    // ✉️ إيميل الفاتورة الأصلي للسائح
                                    if (!string.IsNullOrEmpty(currentUser.Email))
                                    {
                                        globalMailSubject = $"✨ جاهز للمغامرة؟ تم تأكيد حجز رحلتك رقم #{booking.BookingNumber}";
                                        globalMailBody = $@"
                                            <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; background-color: #ffffff;'>
                                                <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #38bdf8; padding-bottom: 15px;'>
                                                    <h2 style='color: #0284c7; margin: 5px 0;'>ربط الأحزمة وتجهيز الشنط! 🎒✈️</h2>
                                                </div>
                                                <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                                <p>لقد قمنا بتأكيد حجز مقعدك في الجولة السياحية المميزة <b>({dest.TitleAr})</b>:</p>
                                                <div style='background: #f0f9ff; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bae6fd;'>
                                                    <p><b>رقم الحجز المرجعي:</b> #{booking.BookingNumber}</p>
                                                    <p><b>تاريخ انطلاق الجولة:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                    <p><b>نقطة التجمع:</b> {dest.LocationAr}</p>
                                                    <p><b>عدد الأفراد:</b> {noOfAdults} بالغين، و {noOfChildren} أطفال</p>
                                                    <hr style='border: none; border-top: 1px solid #bae6fd; margin: 12px 0;' />
                                                    <p style='font-size: 18px; color: #0369a1; margin: 0; font-weight: bold;'>💰 الإجمالي المدفوع: {booking.TotalAmount} ريال سعودي</p>
                                                </div>
                                            </div>";
                                    }
                                }
                            }
                            else if (bookingEntityType == "AbroadDestination")
                            {
                                detail.EntityType = BookingEntityType.AbroadDestination;
                                var abroad = await _context.AbroadDestinations.FindAsync(entityId);

                                // ✉️ إيميل الفاتورة للوجهات العالمية
                                if (abroad != null && !string.IsNullOrEmpty(currentUser.Email))
                                {
                                    globalMailSubject = $"✈️ تم تأكيد حجز رحلتك الدولية رقم #{booking.BookingNumber}";
                                    globalMailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px;'>
                                            <h2 style='color: #0284c7; text-align: center;'>رحلتك العالمية جاهزة! 🗺️🌐</h2>
                                            <p>مرحباً يا <b>{currentUser.FullName}</b>، تم تأكيد حجز وجهتك الدولية بنجاح إلى <b>({abroad.TitleAr})</b>:</p>
                                            <div style='background: #f0f9ff; padding: 18px; border-radius: 12px; border: 1px solid #bae6fd;'>
                                                <p><b>رقم الحجز:</b> #{booking.BookingNumber}</p>
                                                <p><b>تاريخ السفر:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                <p><b>السعر الإجمالي الخاتمي:</b> {booking.TotalAmount} ريال سعودي</p>
                                            </div>
                                        </div>";
                                }
                            }
                            else if (bookingEntityType == "HeritageStay")
                            {
                                detail.EntityType = BookingEntityType.HeritageStay;
                                var stay = await _context.HeritageStays.FindAsync(entityId);

                                // ✉️ إيميل الفاتورة للنُزل الريفية
                                if (stay != null && !string.IsNullOrEmpty(currentUser.Email))
                                {
                                    globalMailSubject = $"🏡 أهلاً بك في بيتك الثاني! تم تأكيد إقامتك رقم #{booking.BookingNumber}";
                                    globalMailBody = $@"
                                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 25px; border: 1px solid #e2e8f0; max-width: 600px; margin: auto; border-radius: 16px; background-color: #ffffff;'>
                                            <div style='text-align: center; margin-bottom: 20px; border-bottom: 3px solid #22c55e; padding-bottom: 15px;'>
                                                <h2 style='color: #22c55e; margin: 5px 0;'>الاسترخاء والهدوء بانتظارك! 🏡🌿</h2>
                                            </div>
                                            <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>،</p>
                                            <p>يسعدنا تأكيد إقامتك الاسترخائية في نُزل <b>({stay.TitleAr})</b>:</p>
                                            <div style='background: #f0fdf4; padding: 18px; border-radius: 12px; margin: 20px 0; border: 1px solid #bbf7d0;'>
                                                <p><b>رقم الحجز المرجعي:</b> #{booking.BookingNumber}</p>
                                                <p><b>تاريخ تسجيل الوصول:</b> {booking.StartDate.ToString("yyyy-MM-dd")}</p>
                                                <p><b>تاريخ تسجيل المغادرة:</b> {booking.EndDate.ToString("yyyy-MM-dd")}</p>
                                                <p><b>الموقع:</b> {stay.LocationAr}</p>
                                                <hr style='border: none; border-top: 1px solid #bbf7d0; margin: 12px 0;' />
                                                <p style='font-size: 18px; color: #166534; margin: 0; font-weight: bold;'>💰 الإجمالي المدفوع: {booking.TotalAmount} ريال سعودي</p>
                                            </div>
                                        </div>";
                                }
                            }

                            await _context.BookingDetails.AddAsync(detail);

                            _context.Invoices.Add(new Invoice
                            {
                                BookingId = booking.BookingNumber,
                                ProcessType = "Booking",
                                InvoiceType = "Final",
                                Subtotal = paidAmountFromMoyasar,
                                VatAmount = 0,
                                InsuranceAmount = 0
                            });

                            _context.BookingStatuses.Add(new BookingStatus
                            {
                                UserId = userId,
                                BookingId = booking.BookingNumber,
                                OldStatus = "New",
                                NewStatus = "Confirmed",
                                DateChange = todayDateDateOnly
                            });

                            await _context.SaveChangesAsync();
                            currentBookingStatus = booking.Status;
                        }
                        else if (type == "ProductOrder")
                        {
                            int orderId = int.Parse(metadata.GetProperty("Id").GetString() ?? "0");
                            var order = await _context.Orders.Include(o => o.OrderItems).FirstOrDefaultAsync(o => o.OrderNumber == orderId);
                            if (order != null)
                            {
                                order.PaymentStatus = "Paid";
                                order.Status = "Processing";
                                order.PaymentMethod = "Online";

                                _context.Invoices.Add(new Invoice
                                {
                                    OrderId = orderId,
                                    ProcessType = "Order",
                                    InvoiceType = "Store",
                                    Subtotal = order.GrandTotal - (order.TotalVat ?? 0),
                                    VatAmount = order.TotalVat ?? 0,
                                    InsuranceAmount = order.TotalInsurance ?? 0
                                });

                                var userCart = await _context.Carts.Include(c => c.CartItems).FirstOrDefaultAsync(c => c.UserId == userId);
                                if (userCart != null && userCart.CartItems.Any())
                                {
                                    _context.CartItems.RemoveRange(userCart.CartItems);
                                }

                                // ✉️ إيميل الفاتورة لمنتجات متجر الهدايا والسوفينيرز
                                if (!string.IsNullOrEmpty(currentUser.Email))
                                {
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
                                            </div>
                                            <p style='font-size: 16px;'>مرحباً يا <b>{currentUser.FullName}</b>، تم تأكيد عملية السداد وجاري تجهيز المنتجات للشحن:</p>
                                            <table style='width: 100%; border-collapse: collapse; margin: 20px 0;'>
                                                <thead>
                                                    <tr style='background-color: #f8fafc; border-bottom: 2px solid #cbd5e1;'>
                                                        <th style='padding: 10px; text-align: right;'>المنتج</th>
                                                        <th style='padding: 10px; text-align: center;'>الكمية</th>
                                                        <th style='padding: 10px; text-align: left;'>السعر</th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    {itemsTableRows}
                                                </tbody>
                                            </table>
                                            <div style='background: #fffbef; padding: 15px; border-radius: 12px; border: 1px solid #fef3c7;'>
                                                <p style='margin: 5px 0;'><b>ضريبة القيمة المضافة:</b> {order.TotalVat ?? 0} ر.س</p>
                                                <hr style='border: none; border-top: 1px solid #fef3c7; margin: 10px 0;' />
                                                <p style='font-size: 18px; color: #b45309; margin: 0; font-weight: bold;'>💰 الإجمالي الكلي: {order.GrandTotal} ريال سعودي</p>
                                            </div>
                                        </div>";
                                }
                            }
                        }

                        await _context.SaveChangesAsync();
                        await dbTransaction.CommitAsync();

                        // ⚡ إطلاق عملية إرسال الإيميل بشكل مستقل فور نجاح السداد
                        if (!string.IsNullOrEmpty(currentUser.Email) && !string.IsNullOrEmpty(globalMailSubject) && !string.IsNullOrEmpty(globalMailBody))
                        {
                            _ = _emailService.SendEmailAsync(currentUser.Email, globalMailSubject, globalMailBody);
                        }

                        if (type == "GuideSubscription" && !string.IsNullOrEmpty(currentUser.Email))
                        {
                            string mailSubject = "专 تأكيد استلام رسوم الاشتراك - منصة أبها توب";
                            string mailBody = $@"
                                <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto; border-radius: 12px;'>
                                    <h2 style='color: #3B82F6; text-align: center;'>تم استلام مدفوعاتك بنجاح 💰</h2>
                                    <p>مرحباً الكابتن <b>{currentUser.FullName}</b>، تم استلام رسوم الاشتراك السنوي ومقدارها <b>{paidAmountFromMoyasar} ريال سعودي</b> بنجاح، وحسابك الآن قيد المراجعة والتدقيق الإداري الفوري.</p>
                                </div>";
                            _ = _emailService.SendEmailAsync(currentUser.Email, mailSubject, mailBody);
                        }

                        return Ok(new { Message = "Payment verified and booking formally created!", Type = type, Status = currentBookingStatus });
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

        [JsonPropertyName("bookingEntityType")]
        public string? BookingEntityType { get; set; }

        [JsonPropertyName("entityId")]
        public int EntityId { get; set; }

        [JsonPropertyName("startDate")]
        public string? StartDate { get; set; }

        [JsonPropertyName("endDate")]
        public string? EndDate { get; set; }

        [JsonPropertyName("noOfAdults")]
        public int NoOfAdults { get; set; }

        [JsonPropertyName("noOfChildren")]
        public int NoOfChildren { get; set; }

        [JsonPropertyName("noOfElderly")]
        public int NoOfElderly { get; set; }

        [JsonPropertyName("notes")]
        public string? Notes { get; set; }

        [JsonPropertyName("paymentMethod")]
        public string? PaymentMethod { get; set; }
    }
}