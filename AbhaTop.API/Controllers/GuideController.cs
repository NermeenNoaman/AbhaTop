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

        // 1. فحص حالة المستخدم (للتوجيه في الفرونت إند)
        [Authorize]
        [HttpGet("check-my-status")]
        public async Task<IActionResult> CheckMyStatus()
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var userRoles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToList();

            if (userRoles.Contains("Tourist"))
                return Ok(new { status = "Tourist", redirectTo = "/home" });

            if (userRoles.Contains("TourGuide"))
                return Ok(new { status = "ActiveGuide", redirectTo = "/guide-dashboard" });

            if (userRoles.Contains("Pending"))
            {
                var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

                if (guide == null || string.IsNullOrEmpty(guide.Tourismlicense))
                {
                    return Ok(new { status = "NeedData", redirectTo = "/complete-profile" });
                }

                if (guide.StartSubscription == null)
                {
                    return Ok(new { status = "NeedPayment", redirectTo = "/payment" });
                }

                return Ok(new { status = "WaitingAdmin", redirectTo = "/waiting-approval" });
            }

            return BadRequest(new { Message = "Role not recognized" });
        }

        // 2. إكمال بيانات المرشد (تنظيف المستندات القديمة عند رفع الجديد)
        [Authorize]
        [HttpPost("complete-profile")]
        public async Task<IActionResult> CompleteProfile([FromForm] GuideCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null)
            {
                guide = new Guide { UserId = userId };
                _context.Guides.Add(guide);
            }

            if (!string.IsNullOrEmpty(dto.NameAr)) guide.NameAr = dto.NameAr;
            if (!string.IsNullOrEmpty(dto.NameEn)) guide.NameEn = dto.NameEn;
            if (!string.IsNullOrEmpty(dto.BioAr)) guide.BioAr = dto.BioAr;
            if (!string.IsNullOrEmpty(dto.BioEn)) guide.BioEn = dto.BioEn;
            if (!string.IsNullOrEmpty(dto.Tourismlicense)) guide.Tourismlicense = dto.Tourismlicense;
            if (!string.IsNullOrEmpty(dto.IDnumber)) guide.IDnumber = dto.IDnumber;

            // تنظيف ملف الصورة الشخصية القديمة من السيرفر قبل استبدالها
            if (dto.ProfilePhoto != null)
            {
                if (!string.IsNullOrEmpty(guide.ProfilePhoto))
                    await _fileUpload.DeleteImageAsync(guide.ProfilePhoto);

                guide.ProfilePhoto = await _fileUpload.UploadImageAsync(dto.ProfilePhoto);
            }

            // تنظيف ملف رخصة السياحة القديمة الـ PDF قبل استبدالها
            if (dto.TourismlicensePDF != null)
            {
                if (!string.IsNullOrEmpty(guide.TourismlicensePDF))
                    await _fileUpload.DeleteImageAsync(guide.TourismlicensePDF);

                guide.TourismlicensePDF = await _fileUpload.UploadImageAsync(dto.TourismlicensePDF);
            }

            guide.LanguagesAr = dto.LanguagesAr != null ? string.Join(", ", dto.LanguagesAr) : guide.LanguagesAr;
            guide.LanguagesEn = dto.LanguagesEn != null ? string.Join(", ", dto.LanguagesEn) : guide.LanguagesEn;
            guide.CoverageAreaAr = dto.CoverageAreaAr != null ? string.Join(", ", dto.CoverageAreaAr) : guide.CoverageAreaAr;
            guide.CoverageAreaEn = dto.CoverageAreaEn != null ? string.Join(", ", dto.CoverageAreaEn) : guide.CoverageAreaEn;
            guide.SpecializationsAr = dto.SpecializationsAr != null ? string.Join(", ", dto.SpecializationsAr) : guide.SpecializationsAr;
            guide.SpecializationsEn = dto.SpecializationsEn != null ? string.Join(", ", dto.SpecializationsEn) : guide.SpecializationsEn;

            await _context.SaveChangesAsync();
            return Ok(new { Message = "تم حفظ التعديلات بنجاح ونظام التخزين تم تحديثه." });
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

        // 6. فلتر المرشدين (استبعاد المحذوفين)
        [HttpGet("filter-guides")]
        public async Task<IActionResult> FilterGuides([FromQuery] GuideQueryParameters parameters)
        {
            var result = await _guideRepository.GetAllAsync(parameters);

            var data = result.Data.Select(g => new Guide
            {
                GuideId = g.GuideId,
                NameAr = g.NameAr,
                NameEn = g.NameEn,
                ProfilePhoto = g.ProfilePhoto,
                Status = g.Status
            });

            return Ok(new
            {
                result.TotalCount,
                TotalPages = (int)Math.Ceiling(result.TotalCount / (double)result.PageSize),
                result.PageNumber,
                result.PageSize,
                Data = data
            });
        }

        // 7. جلب كل المرشدين (استبعاد المحذوفين)
        [AllowAnonymous]
        [HttpGet("all-guides")]
        public async Task<IActionResult> GetAllGuides()
        {
            var result = await _context.Guides
                .Where(g => g.IsApproved == true && g.IsDeleted == false)
                .Select(g => new {
                    g.GuideId,
                    g.NameAr,
                    g.NameEn,
                    g.ProfilePhoto,
                    g.Status
                }).ToListAsync();

            return Ok(result);
        }

        // 8. حذف وإيقاف حساب المرشد (Soft Delete مع مسح ملفاته الفيزيائية فوراً لتوفير المساحة)
        [Authorize(Roles = "Admin")]
        [HttpDelete("admin-delete-guide/{guideId}")]
        public async Task<IActionResult> AdminDeleteGuide(int guideId)
        {
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == guideId);
            if (guide == null) return NotFound(new { Message = "المرشد غير موجود" });

            // تنظيف وطرد الصور والملفات الشخصية ورخصة السياحة تماماً من الهارد ديسك لمنع كتل المساحة الفائضة
            if (!string.IsNullOrEmpty(guide.ProfilePhoto))
                await _fileUpload.DeleteImageAsync(guide.ProfilePhoto);

            if (!string.IsNullOrEmpty(guide.TourismlicensePDF))
                await _fileUpload.DeleteImageAsync(guide.TourismlicensePDF);

            guide.IsDeleted = true;
            guide.Status = false;
            guide.ProfilePhoto = null;      // تصفير الخانات في الداتابيز للإحصائيات النظيفة مية بالمية
            guide.TourismlicensePDF = null;

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == guide.UserId);
            if (user != null)
            {
                user.LockoutEnd = DateTimeOffset.MaxValue; // حظر حساب الـ Identity للأبد
            }

            await _context.SaveChangesAsync();
            return Ok(new { Message = "تم إيقاف حساب المرشد، وإخفاؤه، وتدمير ملفاته المرفوعة من الهارد التخزيني بنجاح." });
        }


        // 9. تعديل المرشد لبياناته بنفسه (مصححة وصفر أخطاء بيلد 100%)
        [Authorize(Roles = "TourGuide")]
        [HttpPut("update-my-profile")]
        public async Task<IActionResult> UpdateMyProfile([FromForm] GuideCreateDTO dto)
        {
            var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier).Value);
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);

            if (guide == null || guide.IsDeleted) return NotFound();

            // 1. تحديث النصوص الأساسية بأمان
            guide.NameAr = !string.IsNullOrEmpty(dto.NameAr) ? dto.NameAr : guide.NameAr;
            guide.NameEn = !string.IsNullOrEmpty(dto.NameEn) ? dto.NameEn : guide.NameEn;
            guide.BioAr = !string.IsNullOrEmpty(dto.BioAr) ? dto.BioAr : guide.BioAr;
            guide.BioEn = !string.IsNullOrEmpty(dto.BioEn) ? dto.BioEn : guide.BioEn;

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
                if (!string.IsNullOrEmpty(guide.ProfilePhoto) && guide.ProfilePhoto != "default_guide.jpg")
                {
                    await _fileUpload.DeleteImageAsync(guide.ProfilePhoto);
                }

                guide.ProfilePhoto = await _fileUpload.UploadImageAsync(dto.ProfilePhoto);
            }

            await _context.SaveChangesAsync();
            return Ok(new { Message = "تم تحديث بروفايلك بنجاح!" });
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
        public async Task<IActionResult> DeleteMedia(int guideId, int mediaId)
        {
            var media = await _tourPhotoRepo.GetByIdAsync(mediaId);
            if (media == null || media.GuideId != guideId)
                return NotFound("Media not found.");

            if (media.MediaType == MediaType.Video)
                await _fileUpload.DeleteVideoAsync(media.Photo);
            else
                await _fileUpload.DeleteImageAsync(media.Photo);

            _tourPhotoRepo.Delete(media);
            return NoContent();
        }
    }
}

    public class StatusUpdateDto
    {
        public bool IsAvailable { get; set; }
    }
