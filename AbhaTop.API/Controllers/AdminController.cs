using AbhaTop.Application.DTOs.Auth;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities; // عشان جدول Guide
using AbhaTop.Infrastructure.Data;    // عشان الـ DbContext
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "Admin")] // متاح فقط للأدمن
public class AdminController : ControllerBase
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ApplicationDbContext _context; // أضفنا الـ Context هنا

    public AdminController(
        UserManager<ApplicationUser> userManager,
        ApplicationDbContext context)
    {
        _userManager = userManager;
        _context = context;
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

    [HttpGet("pending-guides")]
    public async Task<IActionResult> GetPendingUsers()
    {
        // جلب كل المرشدين اللي دفعوا بس لسه الإدارة ما وافقتش عليهم (IsApproved = false)
        var pendingGuides = await _context.Guides
            .Include(g => g.User)
            .Where(g => g.StartSubscription != null && g.IsApproved == false)
            .ToListAsync();

        var result = pendingGuides.Select(guideData => new
        {
            // 2. البحث عن بيانات المرشد وشرط إن تاريخ انتهاء الاشتراك يكون موجود (يعني دفع)
            var guideData = await _context.Guides
                .FirstOrDefaultAsync(g => g.UserId == user.Id && g.SubscriptionExpiry != null);

            // 3. لو لقينا بيانات ودفع (guideData مش بـ null)، نضيفه للأدمن
            if (guideData != null)
            {
                result.Add(new
                {
                    // بيانات الحساب الأساسية
                    userId = user.Id,
                    fullName = user.FullName,
                    phoneNumber = user.PhoneNumber,

                    // بيانات الملف المهني (بالعربي للمراجعة الإدارية)
                    guideId = guideData.GuideId,
                    nameAr = guideData.NameAr,
                    bioAr = guideData.BioAr,
                    profilePhoto = guideData.ProfilePhoto,

                    // البيانات القانونية والوثائق
                    tourismLicense = guideData.Tourismlicense,
                    idPhoto = guideData.IDnumber, // صورة البطاقة ضرورية للأدمن

                    // الخبرات واللغات (بالعربي)
                    languages = guideData.LanguagesAr,
                    coverageArea = guideData.CoverageAreaAr,
                    specializations = guideData.SpecializationsAr,

                    // البيانات المالية والاشتراك
                    startSubscription = guideData.StartSubscription,
                    subscriptionExpiry = guideData.SubscriptionExpiry,

                    message = "هذا المرشد أتم الدفع وبانتظار المراجعة النهائية لتفعيل حسابه."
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

        // أ- تحديث الرول في الهوية (Identity)
        await _userManager.RemoveFromRoleAsync(user, "Pending");
        await _userManager.AddToRoleAsync(user, "TourGuide");

        // ب- تحديث حالة الـ IsApproved في جدول المرشدين (الربط اللي قولتلك عليه)
        var guide = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == userId);
        if (guide != null)
        {
            guide.IsApproved = true;
            guide.Status = true; // يصبح نشطاً في الموقع
            await _context.SaveChangesAsync();
        }

        return Ok(new { Message = $"{user.FullName} has been approved as a TourGuide successfully." });
    }

    [HttpPost("reject/{userId}")]
    public async Task<IActionResult> RejectUser(int userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
            return NotFound("User not found.");

        // 1. حذف الـ Refresh Tokens (دي لازم تتم لأنها بتتكريت وقت الـ Login)
        var refreshTokens = _context.RefreshToken.Where(t => t.UserId == userId);
        if (refreshTokens.Any())
        {
            _context.RefreshToken.RemoveRange(refreshTokens);
        }

        // 2. البحث عن بيانات المرشد
        var guide = await _context.Guides
            .Include(g => g.TourPhotos)
            .FirstOrDefaultAsync(g => g.UserId == userId);

        if (guide != null)
        {
            // 3. حذف الصور "فقط إذا كانت موجودة" (لو فاضية مش هيعمل حاجة)
            if (guide.TourPhotos != null && guide.TourPhotos.Any())
            {
                _context.TourPhotos.RemoveRange(guide.TourPhotos);
            }

            // 4. حذف سجل المرشد
            _context.Guides.Remove(guide);
        }

        // حفظ التغييرات لتفريغ القيود (Constraints)
        await _context.SaveChangesAsync();

        // 5. الآن حذف اليوزر الأساسي من الـ Identity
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
        // 1. البحث عن المستخدم في الـ Identity
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null)
            return NotFound(new { Message = "الموظف غير موجود." });

        // 2. التأكد إن المستخدم ده فعلاً موظف (لزيادة الأمان)
        var isEmployee = await _userManager.IsInRoleAsync(user, "Employee");
        if (!isEmployee)
            return BadRequest(new { Message = "هذا المستخدم ليس موظفاً، لا يمكن حذفه من هنا." });

        // 3. حذف الـ Refresh Tokens المرتبطة به عشان ما يقدرش يعمل Session جديدة
        var refreshTokens = _context.RefreshToken.Where(t => t.UserId == userId);
        if (refreshTokens.Any())
        {
            _context.RefreshToken.RemoveRange(refreshTokens);
        }

        // حفظ تغييرات التوكينز قبل حذف اليوزر
        await _context.SaveChangesAsync();

        // 4. حذف الموظف نهائياً من الـ Identity
        var result = await _userManager.DeleteAsync(user);

        if (!result.Succeeded)
            return BadRequest(new { Message = "حدث خطأ أثناء حذف الموظف.", Errors = result.Errors });

        return Ok(new { Message = $"تم حذف الموظف {user.FullName} وكافة بياناته بنجاح." });
    }
}