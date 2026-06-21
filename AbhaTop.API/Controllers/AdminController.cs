using AbhaTop.Application.DTOs;
using AbhaTop.Application.DTOs.Auth;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http; // مضافة من أجل الـ IFormFile لرفع الميديا
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.IO; // مضافة للتعامل مع مسارات الملفات المرفوعة
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin")] // متاح فقط للأدمن
    public class AdminController : ControllerBase
    {
        private readonly UserManager<ApplicationUser> _userManager;
        private readonly ApplicationDbContext _context;
        private readonly IFileUploadService _fileUpload; // حقن خدمة الرفع لو كنتِ تستخدمين Cloudinary أو الخدمة المحلية

        public AdminController(
            UserManager<ApplicationUser> userManager,
            ApplicationDbContext context,
            IFileUploadService fileUpload) // أضفناها هنا لتأمين رفع ملفات الـ Splash Screen
        {
            _userManager = userManager;
            _context = context;
            _fileUpload = fileUpload;
        }

        // 1. عرض كل الموظفين (Employees)
        [HttpGet("employees")]
        public async Task<IActionResult> GetAllEmployees()
        {
            var employees = await _userManager.GetUsersInRoleAsync("Employee");

            var result = employees.Select(u => new
            {
                u.Id,
                u.FullName,
                u.PhoneNumber,
                u.UserName
            });

            return Ok(result);
        }

        // 2. جلب المرشدين المنتظرين التفعيل (🎯 تدعم النظام المجاني/المدفوع ديناميكياً)
        [HttpGet("pending-guides")]
        public async Task<IActionResult> GetPendingUsers()
        {
            // قراءة إعدادات النظام الحالية لمعرفة هل الدفع مطلوب أم لا
            var systemSettings = await _context.SystemSettings.FirstOrDefaultAsync();
            bool isPaymentRequired = systemSettings != null && systemSettings.IsGuideSubscriptionRequired;

            // جلب كل المستخدمين اللي في رول Pending
            var pendingUsers = await _userManager.GetUsersInRoleAsync("Pending");
            var result = new List<object>();

            foreach (var user in pendingUsers)
            {
                // بناء دالة البحث: لو الدفع إجباري بنشترط وجود تاريخ انتهاء الاشتراك، لو مش إجباري بنجيب المرشد بمجرد ملء بياناته
                var guideQuery = _context.Guides.AsNoTracking().Where(g => g.UserId == user.Id);

                if (isPaymentRequired)
                {
                    guideQuery = guideQuery.Where(g => g.SubscriptionExpiry != null);
                }

                var guideData = await guideQuery.FirstOrDefaultAsync();

                // لو لقينا بيانات المرشد مطابقة للشروط، نضيفه فوراً للوحة تحكم الأدمن للمراجعة
                if (guideData != null)
                {
                    result.Add(new
                    {
                        userId = user.Id,
                        fullName = user.FullName,
                        phoneNumber = user.PhoneNumber,

                        guideId = guideData.GuideId,
                        nameAr = guideData.NameAr,
                        bioAr = guideData.BioAr,
                        profilePhoto = guideData.ProfilePhoto,

                        tourismLicense = guideData.Tourismlicense,
                        idPhoto = guideData.IDnumber,

                        languages = guideData.LanguagesAr,
                        coverageArea = guideData.CoverageAreaAr,
                        specializations = guideData.SpecializationsAr,

                        startSubscription = guideData.StartSubscription,
                        subscriptionExpiry = guideData.SubscriptionExpiry,

                        message = isPaymentRequired
                            ? "هذا المرشد أتم الدفع وبانتظار المراجعة النهائية لتفعيل حسابه."
                            : "هذا الطلب مقدم عبر نظام التسجيل المجاني وبانتظار المراجعة الإدارية."
                    });
                }
            }

            return Ok(result);
        }

        // 3. الموافقة على المرشد (تحديث الرول + حالة الـ Guide)
        [HttpPost("approve/{userId}")]
        public async Task<IActionResult> ApproveTourGuide(int userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                return NotFound("User not found.");

            var isPending = await _userManager.IsInRoleAsync(user, "Pending");
            if (!isPending)
                return BadRequest("User is not in pending state.");

            await _userManager.RemoveFromRoleAsync(user, "Pending");
            await _userManager.AddToRoleAsync(user, "TourGuide");

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
            if (guide != null)
            {
                guide.IsApproved = true;
                guide.Status = true;
                await _context.SaveChangesAsync();
            }

            return Ok(new { Message = $"{user.FullName} has been approved as a TourGuide successfully." });
        }

        // 4. رفض وحذف حساب المرشد تماماً مع ملفاته
        [HttpPost("reject/{userId}")]
        public async Task<IActionResult> RejectUser(int userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                return NotFound("User not found.");

            var refreshTokens = _context.RefreshToken.Where(t => t.UserId == userId);
            if (refreshTokens.Any())
            {
                _context.RefreshToken.RemoveRange(refreshTokens);
            }

            var guide = await _context.Guides
                .Include(g => g.TourPhotos)
                .FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide != null)
            {
                if (guide.TourPhotos != null && guide.TourPhotos.Any())
                {
                    _context.TourPhotos.RemoveRange(guide.TourPhotos);
                }

                _context.Guides.Remove(guide);
            }

            await _context.SaveChangesAsync();

            var result = await _userManager.DeleteAsync(user);
            if (!result.Succeeded)
                return BadRequest(result.Errors);

            return Ok(new { Message = "تم رفض الطلب وحذف كافة البيانات المرتبطة بالمستخدم بنجاح." });
        }

        // 5. إنشاء موظف جديد (Create Employee)
        [HttpPost("create-employee")]
        public async Task<IActionResult> CreateEmployee(CreateEmployeeDto dto)
        {
            var existingUser = await _userManager.FindByNameAsync(dto.PhoneNumber);
            if (existingUser != null)
                return BadRequest("Phone number already registered.");

            var user = new ApplicationUser
            {
                FullName = dto.FullName,
                UserName = dto.PhoneNumber,
                PhoneNumber = dto.PhoneNumber,
                PhoneNumberConfirmed = true
            };

            var result = await _userManager.CreateAsync(user, dto.Password);
            if (!result.Succeeded)
                return BadRequest(result.Errors);

            await _userManager.AddToRoleAsync(user, "Employee");

            return Ok(new { Message = $"Employee {user.FullName} created successfully." });
        }

        // 6. حذف موظف (Delete Employee)
        [HttpDelete("delete-employee/{userId}")]
        public async Task<IActionResult> DeleteEmployee(int userId)
        {
            var user = await _userManager.FindByIdAsync(userId.ToString());
            if (user == null)
                return NotFound(new { Message = "الموظف غير موجود." });

            var isEmployee = await _userManager.IsInRoleAsync(user, "Employee");
            if (!isEmployee)
                return BadRequest(new { Message = "هذا المستخدم ليس موظفاً، لا يمكن حذفه من هنا." });

            var refreshTokens = _context.RefreshToken.Where(t => t.UserId == userId);
            if (refreshTokens.Any())
            {
                _context.RefreshToken.RemoveRange(refreshTokens);
            }

            await _context.SaveChangesAsync();

            var result = await _userManager.DeleteAsync(user);

            if (!result.Succeeded)
                return BadRequest(new { Message = "حدث خطأ أثناء حذف الموظف.", Errors = result.Errors });

            return Ok(new { Message = $"تم حذف الموظف {user.FullName} وكافة بياناته بنجاح." });
        }

        // ─── 🎯 ميثودز التحكم في إعدادات النظام واشتراكات المرشدين الجديدة ───────────────────

        // 7. جلب إعدادات النظام الحالية (بما فيها السعر وحالة السويتش الجدد)
        [AllowAnonymous] // متاح للكل عشان شاشات التسجيل والدفع في الفرونت تقرأ منها ديناميكياً
        [HttpGet("system-settings")]
        public async Task<IActionResult> GetSystemSettings()
        {
            var settings = await _context.SystemSettings.FirstOrDefaultAsync();
            if (settings == null)
            {
                // إرجاع قيم افتراضية حماية للأبلكيشن لو الجدول فارغ لأي سبب
                return Ok(new { CommissionRate = 20.00m, VatPercentage = 15.00m, GuideSubscriptionFee = 300.00m, IsGuideSubscriptionRequired = true });
            }
            return Ok(settings);
        }

        // 8. تحديث إعدادات النظام (🎯 النسخة الديناميكية الصارمة التي تقضي على مشكلة التصفير نهائياً)
        [HttpPut("update-system-settings")]
        public async Task<IActionResult> UpdateSystemSettings([FromBody] System.Text.Json.JsonElement jsonData)
        {
            try
            {
                // 1. قنص القيم يدوياً من الـ JSON المبعوث من الفرونت إند لضمان عدم ضياعها بسبب الحروف
                decimal commissionRate = 0;
                decimal vatPercentage = 0;
                decimal guideSubscriptionFee = 0;
                bool isGuideSubscriptionRequired = true;

                if (jsonData.TryGetProperty("commissionRate", out var cr)) commissionRate = cr.GetDecimal();
                else if (jsonData.TryGetProperty("CommissionRate", out var crCaps)) commissionRate = crCaps.GetDecimal();

                if (jsonData.TryGetProperty("vatPercentage", out var vp)) vatPercentage = vp.GetDecimal();
                else if (jsonData.TryGetProperty("VatPercentage", out var vpCaps)) vatPercentage = vpCaps.GetDecimal();

                if (jsonData.TryGetProperty("guideSubscriptionFee", out var gsf)) guideSubscriptionFee = gsf.GetDecimal();
                else if (jsonData.TryGetProperty("GuideSubscriptionFee", out var gsfCaps)) guideSubscriptionFee = gsfCaps.GetDecimal();

                if (jsonData.TryGetProperty("isGuideSubscriptionRequired", out var gsr)) isGuideSubscriptionRequired = gsr.GetBoolean();
                else if (jsonData.TryGetProperty("IsGuideSubscriptionRequired", out var gsrCaps)) isGuideSubscriptionRequired = gsrCaps.GetBoolean();


                // 2. التأكد من وجود سجل في الداتابيز أولاً
                var settingsExist = await _context.SystemSettings.AnyAsync();
                if (!settingsExist)
                {
                    var newSettings = new SystemSetting
                    {
                        CommissionRate = commissionRate,
                        VatPercentage = vatPercentage,
                        GuideSubscriptionFee = guideSubscriptionFee,
                        IsGuideSubscriptionRequired = isGuideSubscriptionRequired,
                        StartScreen = ""
                    };
                    _context.SystemSettings.Add(newSettings);
                    await _context.SaveChangesAsync();
                    return Ok(new { Message = "تم إنشاء الإعدادات وتثبيتها بنجاح!" });
                }

                // 3. التحديث الحتمي المباشر في قاعدة البيانات
                await _context.SystemSettings
                    .ExecuteUpdateAsync(s => s
                        .SetProperty(b => b.CommissionRate, commissionRate)
                        .SetProperty(b => b.VatPercentage, vatPercentage)
                        .SetProperty(b => b.GuideSubscriptionFee, guideSubscriptionFee)
                        .SetProperty(b => b.IsGuideSubscriptionRequired, isGuideSubscriptionRequired)
                    );

                return Ok(new
                {
                    Message = "تم تحديث كافة إعدادات النظام والنسب المالية بنجاح!",
                    CommissionRate = commissionRate,
                    VatPercentage = vatPercentage,
                    GuideSubscriptionFee = guideSubscriptionFee,
                    IsGuideSubscriptionRequired = isGuideSubscriptionRequired
                });
            }
            catch (Exception ex)
            {
                return BadRequest(new { Message = "حدث خطأ أثناء معالجة البيانات", Error = ex.Message });
            }
        }

        // 9. 
        [HttpPut("update-start-screen")]
        public async Task<IActionResult> UpdateStartScreen([FromForm] StartScreenUploadDto dto) // 🎯 يستقبل FromForm عبر الـ DTO بنجاح
        {
            if (dto.File == null) return BadRequest("لم يتم إرسال أي ملف ميديا شاشة الترحيب.");

            var settings = await _context.SystemSettings.FirstOrDefaultAsync();
            if (settings == null)
            {
                settings = new SystemSetting();
                _context.SystemSettings.Add(settings);
                await _context.SaveChangesAsync();
            }

            string fileUrl = "";

            // ✅ قراءة الـ ContentType والملف من الـ dto مباشرة لمنع الـ Compilation Error
            if (dto.File.ContentType.StartsWith("video/"))
            {
                fileUrl = await _fileUpload.UploadVideoAsync(dto.File);
            }
            else if (dto.File.ContentType.StartsWith("image/"))
            {
                fileUrl = await _fileUpload.UploadImageAsync(dto.File);
            }
            else
            {
                return BadRequest("نوع الملف غير مدعوم، يرجى رفع صورة أو فيديو فقط لشاشة البدء.");
            }

            // تحديث الحقل المباشر وحفظه فوراً
            _context.Entry(settings).Property(x => x.StartScreen).IsModified = true;
            settings.StartScreen = fileUrl;

            _context.SystemSettings.Update(settings);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "تم رفع وتأمين شاشة الترحيب بنجاح لايف!", StartScreenUrl = fileUrl });
        }
    }
    }