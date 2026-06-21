using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Interfaces;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Domain.QueryParameters;
using AbhaTop.Infrastructure.Data;
using AutoMapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class GuideController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IGuideRepository _guideRepository;
        private readonly ITourPhotoRepository _tourPhotoRepo;
        private readonly IFileUploadService _fileUpload;
        private readonly IMapper _mapper;

        public GuideController(
            ApplicationDbContext context,
            IGuideRepository guideRepository,
            ITourPhotoRepository tourPhotoRepo,
            IFileUploadService fileUpload,
            IMapper mapper)
        {
            _context = context;
            _guideRepository = guideRepository;
            _tourPhotoRepo = tourPhotoRepo;
            _fileUpload = fileUpload;
            _mapper = mapper;
        }

        // 1. فحص حالة المستخدم ديناميكياً ودعم الاشتراكات السنوية وتجديدها (🎯 تحصين ضد انتهاء السنة)
        [Authorize]
        [HttpGet("check-my-status")]
        public async Task<IActionResult> CheckMyStatus()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();
            var today = DateOnly.FromDateTime(DateTime.Today);

            // جلب بيانات المرشد الفعلي إن وجدت
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            // 🎯 الفحص الأمني السنوي: لو المرشد مسجل مسبقاً واشتراكه السنوي انتهى (عدى سنة)
            if (guide != null && guide.SubscriptionExpiry != null && guide.SubscriptionExpiry < today && !guide.IsDeleted)
            {
                // 1. تصفير التواريخ والحالة فوراً لإجباره على التجديد
                guide.StartSubscription = null;
                guide.SubscriptionExpiry = null;
                guide.IsApproved = false;
                guide.Status = false; // يصبح غير متاح في البحث
                _context.Guides.Update(guide);
                await _context.SaveChangesAsync();

                // 2. قراءة إعدادات النظام الحالية لمعرفة هل الدفع مطلوب أم مجاني حالياً
                var settings = await _context.SystemSettings.FirstOrDefaultAsync();
                bool isPaymentRequired = settings != null && settings.GuideSubscriptionFee > 0;

                if (isPaymentRequired)
                {
                    return Ok(new { status = "NeedPayment", redirectTo = "/payment", message = "انتهت صلاحية اشتراكك السنوي، يرجى سداد رسوم التجديد." });
                }
                else
                {
                    return Ok(new { status = "NeedData", redirectTo = "/complete-profile", message = "انتهى اشتراكك السنوي، يرجى تفعيل التجديد المجاني." });
                }
            }

            // الفلو الطبيعي للرولز في حال كان الاشتراك ساري وممتاز:
            if (userRoles.Contains("Tourist"))
                return Ok(new { status = "Tourist", redirectTo = "/home" });

            if (userRoles.Contains("TourGuide"))
                return Ok(new { status = "ActiveGuide", redirectTo = "/guide-dashboard" });

            if (userRoles.Contains("Pending"))
            {
                if (guide == null || string.IsNullOrEmpty(guide.Tourismlicense))
                {
                    return Ok(new { status = "NeedData", redirectTo = "/complete-profile" });
                }

                var systemSettings = await _context.SystemSettings.FirstOrDefaultAsync();
                bool isPaymentRequired = systemSettings != null && systemSettings.GuideSubscriptionFee > 0;

                if (isPaymentRequired && guide.StartSubscription == null)
                {
                    return Ok(new { status = "NeedPayment", redirectTo = "/payment" });
                }

                return Ok(new { status = "WaitingAdmin", redirectTo = "/waiting-approval" });
            }

            return BadRequest(new { Message = "Role not recognized" });
        }
        // 2. إكمال بيانات المرشد (🎯 نسخة مؤمنة 100% ضد الكراش 500 وتحتوي على معالجة الأخطاء)
        [Authorize]
        [HttpPost("complete-profile")]
        public async Task<IActionResult> CompleteProfile([FromForm] GuideCreateDTO dto)
        {
            try
            {
                var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userIdString)) return Unauthorized("المستخدم غير معرف.");
                int userId = int.Parse(userIdString);

                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

                if (guide == null)
                {
                    guide = new Guide
                    {
                        UserId = userId,
                        IsApproved = false,
                        Status = false,
                        IsDeleted = false
                    };
                    _context.Guides.Add(guide);
                    await _context.SaveChangesAsync(); // حفظ أولي لتوليد السجل بأمان
                }

                // تحديث النصوص الأساسية بأمان
                if (dto != null)
                {
                    guide.NameAr = !string.IsNullOrEmpty(dto.NameAr) ? dto.NameAr : (guide.NameAr ?? "");
                    guide.NameEn = !string.IsNullOrEmpty(dto.NameEn) ? dto.NameEn : (guide.NameEn ?? "");
                    guide.BioAr = !string.IsNullOrEmpty(dto.BioAr) ? dto.BioAr : (guide.BioAr ?? "");
                    guide.BioEn = !string.IsNullOrEmpty(dto.BioEn) ? dto.BioEn : (guide.BioEn ?? "");
                    guide.Tourismlicense = !string.IsNullOrEmpty(dto.Tourismlicense) ? dto.Tourismlicense : (guide.Tourismlicense ?? "");
                    guide.IDnumber = !string.IsNullOrEmpty(dto.IDnumber) ? dto.IDnumber : (guide.IDnumber ?? "");

                    // تأمين وتحديث الصورة الشخصية
                    if (dto.ProfilePhoto != null && dto.ProfilePhoto.Length > 0)
                    {
                        if (!string.IsNullOrEmpty(guide.ProfilePhoto) && guide.ProfilePhoto.Contains("cloudinary.com"))
                            await _fileUpload.DeleteImageAsync(guide.ProfilePhoto);

                        guide.ProfilePhoto = await _fileUpload.UploadImageAsync(dto.ProfilePhoto);
                    }

                    // تأمين وتحديث ملف الرخصة PDF
                    if (dto.TourismlicensePDF != null && dto.TourismlicensePDF.Length > 0)
                    {
                        if (!string.IsNullOrEmpty(guide.TourismlicensePDF) && guide.TourismlicensePDF.Contains("cloudinary.com"))
                            await _fileUpload.DeleteImageAsync(guide.TourismlicensePDF);

                        guide.TourismlicensePDF = await _fileUpload.UploadImageAsync(dto.TourismlicensePDF);
                    }

                    // تأمين الـ Multi-Select والـ Arrays من الكراش الصامت مية بالمية
                    guide.LanguagesAr = (dto.LanguagesAr != null && dto.LanguagesAr.Any()) ? string.Join(", ", dto.LanguagesAr) : (guide.LanguagesAr ?? "");
                    guide.LanguagesEn = (dto.LanguagesEn != null && dto.LanguagesEn.Any()) ? string.Join(", ", dto.LanguagesEn) : (guide.LanguagesEn ?? "");
                    guide.CoverageAreaAr = (dto.CoverageAreaAr != null && dto.CoverageAreaAr.Any()) ? string.Join(", ", dto.CoverageAreaAr) : (guide.CoverageAreaAr ?? "");
                    guide.CoverageAreaEn = (dto.CoverageAreaEn != null && dto.CoverageAreaEn.Any()) ? string.Join(", ", dto.CoverageAreaEn) : (guide.CoverageAreaEn ?? "");
                    guide.SpecializationsAr = (dto.SpecializationsAr != null && dto.SpecializationsAr.Any()) ? string.Join(", ", dto.SpecializationsAr) : (guide.SpecializationsAr ?? "");
                    guide.SpecializationsEn = (dto.SpecializationsEn != null && dto.SpecializationsEn.Any()) ? string.Join(", ", dto.SpecializationsEn) : (guide.SpecializationsEn ?? "");
                }

                _context.Guides.Update(guide);
                await _context.SaveChangesAsync();

                return Ok(new { Message = "تم حفظ التعديلات بنجاح ونظام التخزين تم تحديثه." });
            }
            catch (Exception ex)
            {
                // إرجاع تفاصيل الخطأ الحقيقية للـ Console بدلاً من الـ 500 المبهمة
                return StatusCode(500, new { Message = "فشل السيرفر في معالجة البروفايل داخلياً", Error = ex.Message, Inner = ex.InnerException?.Message });
            }
        }

        // 3. جلب بيانات بروفايل المرشد الحالي
        [Authorize]
        [HttpGet("my-profile-data")]
        public async Task<IActionResult> GetMyProfileData()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null)
            {
                return Ok(new
                {
                    isNewGuide = true,
                    isAvailable = false,
                    startSubscription = (DateOnly?)null,
                    subscriptionExpiry = (DateOnly?)null,
                    nameAr = "",
                    nameEn = "",
                    bioAr = "",
                    bioEn = "",
                    idNumber = "",
                    idPhoto = "",
                    tourismlicense = "",
                    tourismLicenseFile = "",
                    languagesAr = new List<string>(),
                    languagesEn = new List<string>(),
                    coverageAreaAr = new List<string>(),
                    coverageAreaEn = new List<string>(),
                    specializationsAr = new List<string>(),
                    specializationsEn = new List<string>()
                });
            }

            return Ok(new
            {
                isNewGuide = false,
                isAvailable = guide.Status ?? false,
                guide.NameAr,
                guide.NameEn,
                guide.BioAr,
                guide.BioEn,
                guide.IDnumber,
                idPhoto = guide.IDnumber,
                guide.Tourismlicense,
                guide.ProfilePhoto,
                guide.TourismlicensePDF,
                tourismLicenseFile = guide.TourismlicensePDF,

                guide.StartSubscription,
                guide.SubscriptionExpiry,

                LanguagesAr = guide.LanguagesAr?.Split(", ").ToList() ?? new List<string>(),
                LanguagesEn = guide.LanguagesEn?.Split(", ").ToList() ?? new List<string>(),
                CoverageAreaAr = guide.CoverageAreaAr?.Split(", ").ToList() ?? new List<string>(),
                CoverageAreaEn = guide.CoverageAreaEn?.Split(", ").ToList() ?? new List<string>(),
                SpecializationsAr = guide.SpecializationsAr?.Split(", ").ToList() ?? new List<string>(),
                SpecializationsEn = guide.SpecializationsEn?.Split(", ").ToList() ?? new List<string>()
            });
        }

        // 4. جلب البروفايل الذكي للمراجعة التفصيلية
        [AllowAnonymous]
        [HttpGet("profile/{id}")]
        public async Task<IActionResult> GetGuideProfile(int id)
        {
            var guide = await _context.Guides
                .Include(g => g.User)
                .FirstOrDefaultAsync(g => g.GuideId == id);

            if (guide == null) return NotFound(new { Message = "المرشد غير موجود" });

            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();
            if (guide.IsDeleted && !userRoles.Contains("Admin"))
                return NotFound(new { Message = "هذا الحساب لم يعد متاحاً." });

            var currentUserId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (userRoles.Contains("Admin") || userRoles.Contains("Employee"))
            {
                return Ok(new
                {
                    guide.GuideId,
                    guide.UserId,
                    fullName = guide.User != null ? guide.User.FullName : guide.NameAr,
                    guide.NameAr,
                    guide.NameEn,
                    guide.BioAr,
                    guide.BioEn,
                    guide.IDnumber,
                    idPhoto = guide.IDnumber,
                    guide.Tourismlicense,
                    tourismLicenseFile = guide.TourismlicensePDF,
                    guide.ProfilePhoto,
                    guide.TourismlicensePDF,

                    languages = guide.LanguagesAr ?? "",
                    coverageArea = guide.CoverageAreaAr ?? "",
                    specializations = guide.SpecializationsAr ?? "",

                    UserPhone = guide.User != null ? guide.User.PhoneNumber : "",
                    guide.StartSubscription,
                    guide.SubscriptionExpiry,
                    guide.IsApproved,
                    guide.IsDeleted
                });
            }

            if (userRoles.Contains("TourGuide") && currentUserId == guide.UserId.ToString())
            {
                return Ok(new
                {
                    guide.GuideId,
                    guide.NameAr,
                    guide.NameEn,
                    guide.BioAr,
                    guide.BioEn,
                    languages = guide.LanguagesAr ?? "",
                    coverageArea = guide.CoverageAreaAr ?? "",
                    specializations = guide.SpecializationsAr ?? "",
                    LanguagesAr = guide.LanguagesAr?.Split(", ").ToList() ?? new List<string>(),
                    LanguagesEn = guide.LanguagesEn?.Split(", ").ToList() ?? new List<string>(),
                    SpecializationsAr = guide.SpecializationsAr?.Split(", ").ToList() ?? new List<string>(),
                    SpecializationsEn = guide.SpecializationsEn?.Split(", ").ToList() ?? new List<string>(),
                    CoverageAreaAr = guide.CoverageAreaAr?.Split(", ").ToList() ?? new List<string>(),
                    CoverageAreaEn = guide.CoverageAreaEn?.Split(", ").ToList() ?? new List<string>(),
                    guide.Tourismlicense,
                    guide.ProfilePhoto,
                    guide.TourismlicensePDF,
                    tourismLicenseFile = guide.TourismlicensePDF,
                    guide.Status,
                    guide.StartSubscription,
                    guide.SubscriptionExpiry,
                    UserPhone = guide.User != null ? guide.User.PhoneNumber : ""
                });
            }

            return Ok(new
            {
                guide.GuideId,
                guide.NameAr,
                guide.NameEn,
                guide.BioAr,
                guide.BioEn,
                languages = guide.LanguagesAr ?? "",
                coverageArea = guide.CoverageAreaAr ?? "",
                specializations = guide.SpecializationsAr ?? "",
                LanguagesAr = guide.LanguagesAr?.Split(", ").ToList() ?? new List<string>(),
                LanguagesEn = guide.LanguagesEn?.Split(", ").ToList() ?? new List<string>(),
                SpecializationsAr = guide.SpecializationsAr?.Split(", ").ToList() ?? new List<string>(),
                SpecializationsEn = guide.SpecializationsEn?.Split(", ").ToList() ?? new List<string>(),
                guide.Tourismlicense,
                guide.ProfilePhoto,
                guide.Status
            });
        }

        // 5. تحديث الحالة (متاح/مشغول)
        [Authorize(Roles = "TourGuide")]
        [HttpPatch("update-status")]
        public async Task<IActionResult> UpdateStatus([FromBody] StatusUpdateDto dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null || guide.IsDeleted) return NotFound();

            guide.Status = dto.IsAvailable;
            await _context.SaveChangesAsync();

            return Ok(new { isAvailable = guide.Status, Message = (bool)guide.Status ? "أنت الآن متاح" : "أنت الآن مشغول" });
        }

        // 6. فلتر المرشدين (🎯 تحصين حديدي: استبعاد المعلقين والمشغولين والمحذوفين فوراً)
        [HttpGet("filter-guides")]
        public async Task<IActionResult> FilterGuides([FromQuery] GuideQueryParameters parameters)
        {
            var result = await _guideRepository.GetAllAsync(parameters);

            // الفلتر السحري: نأخذ فقط المرشدين المقبولين رسمياً والمتاحين للعمل والغير محذوفين
            var data = result.Data
                .Where(g => g.IsApproved == true && g.Status == true && g.IsDeleted == false)
                .Select(g => new Guide
                {
                    GuideId = g.GuideId,
                    NameAr = g.NameAr,
                    NameEn = g.NameEn,
                    ProfilePhoto = g.ProfilePhoto,
                    Status = g.Status
                }).ToList();

            return Ok(new
            {
                TotalCount = data.Count, // تحديث العدد الفعلي بعد الفلترة الصارمة
                TotalPages = (int)Math.Ceiling(data.Count / (double)result.PageSize),
                result.PageNumber,
                result.PageSize,
                Data = data
            });
        }

        // 7. جلب كل المرشدين (🎯 تأمين صفحة السائح لمنع ظهور أي حساب قيد الانتظار)
        [AllowAnonymous]
        [HttpGet("all-guides")]
        public async Task<IActionResult> GetAllGuides()
        {
            var result = await _context.Guides
                .Where(g => g.IsApproved == true && g.Status == true && g.IsDeleted == false) // 🔒 الشرط الثلاثي القاطع
                .Select(g => new {
                    g.GuideId,
                    g.NameAr,
                    g.NameEn,
                    g.ProfilePhoto,
                    g.Status
                }).ToListAsync();

            return Ok(result);
        }

        // 8. حذف وإيقاف حساب المرشد (Soft Delete مع تدمير واجهاته وملفاته الفيزيائية فوراً 🔒)
        [Authorize(Roles = "Admin")]
        [HttpDelete("admin-delete-guide/{guideId}")]
        public async Task<IActionResult> AdminDeleteGuide(int guideId)
        {
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == guideId);
            if (guide == null) return NotFound(new { Message = "المرشد غير موجود" });

            // 1. تنظيف وطرد الصورة الشخصية ورخصة السياحة التابعين للمرشد من كلاوديناري
            if (!string.IsNullOrEmpty(guide.ProfilePhoto) && guide.ProfilePhoto.Contains("cloudinary.com"))
                await _fileUpload.DeleteImageAsync(guide.ProfilePhoto);

            if (!string.IsNullOrEmpty(guide.TourismlicensePDF) && guide.TourismlicensePDF.Contains("cloudinary.com"))
                await _fileUpload.DeleteImageAsync(guide.TourismlicensePDF);

            // 2. 🎯 التعديل السحري 1: لف وتطهير ألبوم صور جولات المرشد (TourPhotos) من السحاب تماماً
            var tourPhotos = await _tourPhotoRepo.GetByGuideIdAsync(guideId);
            if (tourPhotos != null && tourPhotos.Any())
            {
                foreach (var media in tourPhotos)
                {
                    if (!string.IsNullOrEmpty(media.Photo) && media.Photo.Contains("cloudinary.com"))
                    {
                        if (media.MediaType == MediaType.Video || media.Photo.Contains("/video/") || media.Photo.Contains("AbhaTop_Videos"))
                            await _fileUpload.DeleteVideoAsync(media.Photo);
                        else
                            await _fileUpload.DeleteImageAsync(media.Photo);
                    }
                    _tourPhotoRepo.Delete(media);
                }
            }

            // 3. 🎯 التعديل السحري 2: إيقاف وحذف جميع وجهات وعروض المرشد (Destinations) تلقائياً لمنع الحجوزات المكسورة
            var guideDestinations = await _context.Destinations.Where(d => d.GuideId == guideId && !d.IsDeleted).ToListAsync();
            foreach (var dest in guideDestinations)
            {
                // تنظيف الصورة الرئيسية للوجهة سحابياً لتوفير المساحة
                if (!string.IsNullOrEmpty(dest.MainPhoto) && dest.MainPhoto.Contains("cloudinary.com"))
                {
                    if (dest.MainPhoto.Contains("/video/") || dest.MainPhoto.Contains("AbhaTop_Videos"))
                        await _fileUpload.DeleteVideoAsync(dest.MainPhoto);
                    else
                        await _fileUpload.DeleteImageAsync(dest.MainPhoto);
                }

                dest.IsDeleted = true;
                dest.MainPhoto = null; // تصفير المسار المعلق بالملي
            }

            // 4. تصفير خانات المرشد وحظره
            guide.IsDeleted = true;
            guide.Status = false;
            guide.IsApproved = false;
            guide.ProfilePhoto = null;
            guide.TourismlicensePDF = null;

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == guide.UserId);
            if (user != null)
            {
                user.LockoutEnd = DateTimeOffset.MaxValue; // حظر حساب الـ Identity للأبد
            }

            await _context.SaveChangesAsync();
            return Ok(new { Message = "تم إيقاف حساب المرشد، وحذف جميع وجهاته السياحية وعروضه، وتدمير كافة ميزانياته وملفاته من السحاب بنجاح." });
        }


        // 9. تعديل المرشد لبياناته بنفسه (🎯 تم إضافة تعديل رقم وملف رخصة السياحة بأمان تام)
        [Authorize(Roles = "TourGuide")]
        [HttpPut("update-my-profile")]
        public async Task<IActionResult> UpdateMyProfile([FromForm] GuideCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null || guide.IsDeleted) return NotFound();

            // 1. تحديث النصوص الأساسية ورقم الرخصة بأمان
            guide.NameAr = !string.IsNullOrEmpty(dto.NameAr) ? dto.NameAr : guide.NameAr;
            guide.NameEn = !string.IsNullOrEmpty(dto.NameEn) ? dto.NameEn : guide.NameEn;
            guide.BioAr = !string.IsNullOrEmpty(dto.BioAr) ? dto.BioAr : guide.BioAr;
            guide.BioEn = !string.IsNullOrEmpty(dto.BioEn) ? dto.BioEn : guide.BioEn;

            // 🎯 التعديل السحري: قفش وتحديث رقم رخصة السياحة الجديد فوراً منعاً للارتداد للرقم القديم
            guide.Tourismlicense = !string.IsNullOrEmpty(dto.Tourismlicense) ? dto.Tourismlicense : guide.Tourismlicense;

            // 2. تحديث اللغات (Ar & En) عبر الـ Multi-Select الممرر كلستة
            if (dto.LanguagesAr != null && dto.LanguagesAr.Any()) guide.LanguagesAr = string.Join(", ", dto.LanguagesAr);
            if (dto.LanguagesEn != null && dto.LanguagesEn.Any()) guide.LanguagesEn = string.Join(", ", dto.LanguagesEn);

            // 3. تحديث مناطق التغطية (Ar & En)
            if (dto.CoverageAreaAr != null && dto.CoverageAreaAr.Any()) guide.CoverageAreaAr = string.Join(", ", dto.CoverageAreaAr);
            if (dto.CoverageAreaEn != null && dto.CoverageAreaEn.Any()) guide.CoverageAreaEn = string.Join(", ", dto.CoverageAreaEn);

            // 4. تحديث التخصصات (Ar & En)
            if (dto.SpecializationsAr != null && dto.SpecializationsAr.Any()) guide.SpecializationsAr = string.Join(", ", dto.SpecializationsAr);
            if (dto.SpecializationsEn != null && dto.SpecializationsEn.Any()) guide.SpecializationsEn = string.Join(", ", dto.SpecializationsEn);

            // 5. تأمين وتحديث الصورة الشخصية من الـ DTO مباشرة وحذف المخلفات القديمة
            if (dto.ProfilePhoto != null)
            {
                if (!string.IsNullOrEmpty(guide.ProfilePhoto) && guide.ProfilePhoto != "default_guide.jpg" && guide.ProfilePhoto.Contains("cloudinary.com"))
                {
                    await _fileUpload.DeleteImageAsync(guide.ProfilePhoto);
                }

                guide.ProfilePhoto = await _fileUpload.UploadImageAsync(dto.ProfilePhoto);
            }

            // 🎯 التعديل السحري الإضافي: السماح للمرشد بتحديث ملف الـ PDF الخاص برخصته وطرد الملف القديم من السحاب
            if (dto.TourismlicensePDF != null)
            {
                if (!string.IsNullOrEmpty(guide.TourismlicensePDF) && guide.TourismlicensePDF.Contains("cloudinary.com"))
                {
                    await _fileUpload.DeleteImageAsync(guide.TourismlicensePDF);
                }

                guide.TourismlicensePDF = await _fileUpload.UploadImageAsync(dto.TourismlicensePDF);
            }

            await _context.SaveChangesAsync();
            return Ok(new { Message = "تم تحديث بروفايلك ورخصتك السياحية بنجاح!" });
        }


        // 10. إحصائيات التقييم
        [HttpGet("rating-stats/{guideId}")]
        public async Task<IActionResult> GetGuideRatingStats(int guideId)
        {
            var reviewsQuery = _context.Reviews
                .Where(r => _context.BookingDetails.Any(bd => bd.GuideId == guideId && bd.BookingNumber == r.BookingNumber));

            var count = await reviewsQuery.CountAsync();
            var average = count > 0 ? await reviewsQuery.AverageAsync(r => (double)r.Rate) : 0.0;

            return Ok(new { GuideId = guideId, AverageRate = Math.Round(average, 1), TotalReviews = count });
        }

        // 11. جلب التعليقات
        [HttpGet("reviews/{guideId}")]
        public async Task<IActionResult> GetGuideReviews(int guideId)
        {
            var reviews = await _context.Reviews
                .Where(r => _context.BookingDetails.Any(bd => bd.GuideId == guideId && bd.BookingNumber == r.BookingNumber))
                .Include(r => r.User)
                .Select(r => new GuideReviewResponseDTO
                {
                    UserName = r.User.FullName,
                    Rate = r.Rate,
                    ReviewText = r.ReviewText
                })
                .ToListAsync();

            return Ok(reviews);
        }

        // -------------Media APIs-----------------
        [HttpGet("{guideId:int}/media")]
        public async Task<IActionResult> GetMedia(int guideId)
        {
            var media = await _tourPhotoRepo.GetByGuideIdAsync(guideId);
            return Ok(_mapper.Map<IEnumerable<TourPhotoResponseDto>>(media));
        }

        [HttpPost("{guideId:int}/media")]
        [RequestSizeLimit(100 * 1024 * 1024)]
        public async Task<IActionResult> UploadMedia(int guideId, [FromForm] TourPhotoUploadDto dto)
        {
            string url;
            MediaType mediaType;

            if (dto.File.ContentType.StartsWith("video/"))
            {
                url = await _fileUpload.UploadVideoAsync(dto.File);
                mediaType = MediaType.Video;
            }
            else if (dto.File.ContentType.StartsWith("image/"))
            {
                url = await _fileUpload.UploadImageAsync(dto.File);
                mediaType = MediaType.Image;
            }
            else
            {
                return BadRequest("Invalid file type. Only images and videos are allowed.");
            }

            var media = new TourPhoto
            {
                GuideId = guideId,
                Photo = url,
                Title = dto.Title,
                Description = dto.Description,
                MediaType = mediaType,
                IsDeleted = false
            };

            await _tourPhotoRepo.AddAsync(media);

            return CreatedAtAction(nameof(GetMedia),
                new { guideId },
                _mapper.Map<TourPhotoResponseDto>(media));
        }

        [HttpDelete("{guideId:int}/media/{mediaId:int}")]
        [Authorize(Roles = "TourGuide")] // تأكدي من بقاء الـ Authorization لو مطلوب
        public async Task<IActionResult> DeleteMedia(int guideId, int mediaId)
        {
            var media = await _tourPhotoRepo.GetByIdAsync(mediaId);
            if (media == null || media.GuideId != guideId)
                return NotFound("Media not found.");

            // 💡 التعديل السحري: طرد الميديا فيزيائياً من كلاوديناري لو الرابط ينتمي له فعلياً
            if (!string.IsNullOrEmpty(media.Photo) && media.Photo.Contains("cloudinary.com"))
            {
                // فحص مزدوج: بناءً على الـ Enum أو بناءً على الكلمات المفتاحية في المسار نفسه لضمان الأمان التام
                if (media.MediaType == MediaType.Video || media.Photo.Contains("/video/") || media.Photo.Contains("AbhaTop_Videos"))
                    await _fileUpload.DeleteVideoAsync(media.Photo);
                else
                    await _fileUpload.DeleteImageAsync(media.Photo);
            }

            // حذف السجل النظيف من قاعدة البيانات فوراً
            _tourPhotoRepo.Delete(media);
            return NoContent();
        
    }
    }
}

    public class StatusUpdateDto
    {
        public bool IsAvailable { get; set; }
    }
