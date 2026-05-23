using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class WalletController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly UserManager<ApplicationUser> _userManager;

        public WalletController(ApplicationDbContext context, UserManager<ApplicationUser> userManager)
        {
            _context = context;
            _userManager = userManager;
        }

        // 1. جلب بيانات المحفظة الحالية للمرشد (المتاح والمعلق والكلي)
        [HttpGet("my-wallet")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> GetMyWallet()
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == userId);

            if (wallet == null)
            {
                wallet = new Wallet { OwnerId = userId, Balance = 0, PendingBalance = 0 };
                _context.Wallets.Add(wallet);
                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                PendingBalance = wallet.PendingBalance,
                AvailableBalance = wallet.Balance,
                TotalBalance = wallet.Balance + wallet.PendingBalance
            });
        }

        // 2. طلب سحب كاش واستلام النقود (سحب البيانات ديناميكياً من التوكن)
        [HttpPost("withdraw")]
        [Authorize(Roles = "TourGuide")]
        public async Task<IActionResult> RequestWithdrawal([FromBody] CreateWithdrawalDto dto)
        {
            var userId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

            var wallet = await _context.Wallets.FirstOrDefaultAsync(w => w.OwnerId == userId);
            if (wallet == null) return NotFound("Wallet not found.");

            if (wallet.Balance < dto.Amount)
                return BadRequest("عذراً، الرصيد المتاح للسحب في محفظتك أقل من المبلغ المطلوب.");

            if (dto.Amount <= 0)
                return BadRequest("يجب أن يكون مبلغ السحب أكبر من صفر.");

            var request = new WithdrawalRequest
            {
                WalletId = wallet.Id,
                Amount = dto.Amount,
                BankName = dto.BankName,
                Iban = dto.Iban,
                Status = "Pending",
                RequestDate = DateTime.Now
            };

            _context.WithdrawalRequests.Add(request);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "تم إرسال طلب سحب الرصيد بنجاح، وهو قيد المراجعة حالياً." });
        }

        // 3. الأدمن يجيب كل طلبات السحب (دمج بيانات اليوزر ديناميكياً للعرض فقط)
        [HttpGet("admin/pending-requests")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> GetPendingWithdrawals()
        {
            var requests = await _context.WithdrawalRequests
                .Include(r => r.Wallet)
                .ThenInclude(w => w.Owner) // عمل Join مع جدول اليوزرز الأساسي لنفس المحفظة
                .Where(r => r.Status == "Pending")
                .OrderByDescending(r => r.RequestDate)
                .Select(r => new
                {
                    RequestId = r.Id,
                    GuideName = r.Wallet.Owner.FullName,       // جلب الاسم من جدول الـ Users مباشرة
                    PhoneNumber = r.Wallet.Owner.PhoneNumber, // جلب التليفون من جدول الـ Users مباشرة
                    GuideEmail = r.Wallet.Owner.Email,
                    Amount = r.Amount,
                    r.BankName,
                    r.Iban,
                    r.RequestDate
                })
                .ToListAsync();

            return Ok(requests);
        }

        // 4. الأدمن يوافق على الطلب ويخصم من المتاح ويضيف Transaction
        [HttpPut("admin/approve-request/{requestId}")]
        [Authorize(Roles = "Admin,Employee")]
        public async Task<IActionResult> ApproveWithdrawal(int requestId)
        {
            var request = await _context.WithdrawalRequests
                .Include(r => r.Wallet)
                .FirstOrDefaultAsync(r => r.Id == requestId);

            if (request == null) return NotFound("طلب السحب غير موجود.");
            if (request.Status != "Pending") return BadRequest("هذا الطلب تم معالجته مسبقاً.");

            var wallet = request.Wallet;
            if (wallet.Balance < request.Amount)
                return BadRequest("رصيد المرشد المتاح حالياً غير كافي لإتمام العملية.");

            wallet.Balance -= request.Amount;
            request.Status = "Approved";
            request.ActionDate = DateTime.Now;

            var transaction = new Transaction
            {
                WalletId = wallet.Id,
                Type = "Withdrawal",
                Amount = request.Amount,
                InvoiceId = 0
            };

            _context.Transactions.Add(transaction);
            await _context.SaveChangesAsync();

            return Ok(new { Message = "تمت الموافقة على طلب السحب بنجاح وتم خصم المبلغ من محفظة المرشد." });
        }

        
        [HttpGet("calculate-net/{bookingAmount:decimal}")]
        [Authorize(Roles = "TourGuide,Admin")]
        public async Task<IActionResult> GetGuideNetShare(decimal bookingAmount)
        {
            var settings = await _context.SystemSettings.FirstOrDefaultAsync();
            decimal commissionRate = settings != null ? settings.CommissionRate : 10.00m; 

            decimal commissionAmount = bookingAmount * (commissionRate / 100m);
            decimal netShare = bookingAmount - commissionAmount;

            return Ok(new
            {
                TotalBookingAmount = bookingAmount,
                SystemCommissionRate = commissionRate,
                SystemCommissionAmount = commissionAmount,
                GuideNetShare = netShare
            });
        }
    }
}