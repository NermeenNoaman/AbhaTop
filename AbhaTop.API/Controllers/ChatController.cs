using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Hubs;
using AbhaTop.Infrastructure.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IHubContext<ChatHub> _hubContext;
        private readonly IEmailService _emailService;

        public ChatController(ApplicationDbContext context, IHubContext<ChatHub> hubContext, IEmailService emailService)
        {
            _context = context;
            _hubContext = hubContext;
            _emailService = emailService;
        }

        // 1. إنشاء غرفة أو جلبها
        [HttpPost("rooms")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> CreateRoom([FromBody] CreateRoomRequest request)
        {
            var touristIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(touristIdString)) return Unauthorized();

            int touristId = int.Parse(touristIdString);
            int targetUserId = request.GuideId;

            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == request.GuideId || g.UserId == request.GuideId);

            if (guide != null)
            {
                targetUserId = guide.UserId;
            }
            else
            {
                return NotFound("عذراً، لم يتم العثور على حساب المرشد المطلوب.");
            }

            var existingRoom = await _context.ChatRooms
                .FirstOrDefaultAsync(r => r.TouristId == touristId && r.GuideId == targetUserId);

            if (existingRoom != null) return Ok(existingRoom);

            var newRoom = new ChatRoom
            {
                TouristId = touristId,
                GuideId = targetUserId,
                CreatedAt = DateTime.UtcNow
            };

            _context.ChatRooms.Add(newRoom);
            await _context.SaveChangesAsync();

            return Ok(newRoom);
        }

        // 2. إرسال رسالة وتنبيه الطرف الآخر بالإيميل والـ SignalR مع حماية ضد المرشدين المحذوفين 🔒
        [Authorize(Roles = "Tourist,TourGuide,ApprovedGuide")]
        [HttpPost("messages")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageDTO messageDto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var room = await _context.ChatRooms
                .Include(r => r.Tourist)
                .Include(r => r.Guide)
                .FirstOrDefaultAsync(r => r.Id == messageDto.RoomId);

            if (room == null) return NotFound();

            // 🎯 التعديل السحري 3: فحص أمان فوري - لو كان الطرف الآخر في الغرفة مرشداً ممسوحاً، نمنع المحادثة فوراً
            // نبحث في جدول المرشدين باستخدام الـ IgnoreQueryFilters للتأكد من حالة الـ IsDeleted للمرشد المرتبط بالـ UserId
            var targetGuide = await _context.Guides.IgnoreQueryFilters().FirstOrDefaultAsync(g => g.UserId == room.GuideId);
            if (targetGuide != null && targetGuide.IsDeleted)
            {
                return BadRequest("عذراً، هذا المرشد لم يعد متواجدًا في المنصة.");
            }

            var newMessage = new Message
            {
                RoomId = messageDto.RoomId,
                SenderId = userId,
                MessageBody = messageDto.MessageBody,
                SentAt = DateTime.UtcNow,
                IsRead = false
            };

            _context.Messages.Add(newMessage);
            await _context.SaveChangesAsync();

            // تحديث الـ SignalR الفوري لغرفة المحادثة
            await _hubContext.Clients.Group(messageDto.RoomId.ToString())
                             .SendAsync("ReceiveMessage", userId, messageDto.MessageBody, newMessage.SentAt);

            // إرسال تنبيه لتحديث عداد الـ Navbar غير المقروء للطرف الآخر
            var receiverId = userId == room.TouristId ? room.GuideId : room.TouristId;
            await _hubContext.Clients.User(receiverId.ToString()).SendAsync("UpdateUnreadNotification", messageDto.RoomId);

            // إرسال إيميل التنبيه في الخلفية بأمان
            try
            {
                var senderUser = userId == room.TouristId ? room.Tourist : room.Guide;
                var receiverUser = userId == room.TouristId ? room.Guide : room.Tourist;

                if (receiverUser != null && !string.IsNullOrEmpty(receiverUser.Email))
                {
                    string mailSubject = "💬 رسالة جديدة في المحادثة - منصة أبها توب";
                    string mailBody = $@"
                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                            <p>مرحباً <b>{receiverUser.FullName}</b>،</p>
                            <p>لقد أرسل لك <b>{senderUser.FullName}</b> رسالة جديدة:</p>
                            <div style='background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #e5e7eb; font-style: italic; color: #555;'>
                                "" {messageDto.MessageBody} ""
                            </div>
                            <div style='text-align: center; margin: 25px 0;'>
                                <a href='https://abhatoptou.com/' style='background-color: #4F46E5; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;'>اضغط هنا للانتقال للمحادثة والرد فوراً 💬</a>
                            </div>
                        </div>";

                    _ = _emailService.SendEmailAsync(receiverUser.Email, mailSubject, mailBody);
                }
            }
            catch (Exception) { /* تفادي تعطيل الفلو */ }

            return Ok(new MessageDTO { SenderId = userId, MessageBody = newMessage.MessageBody, SentAt = newMessage.SentAt });
        }

        // 3. جلب تاريخ المحادثة + تصفير العداد فوراً بمجرد فتح الشات
        [HttpGet("history/{id}")]
        public async Task<IActionResult> GetChatHistory(int id)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var unreadMessages = await _context.Messages
                .Where(m => m.RoomId == id && m.SenderId != userId && !m.IsRead)
                .ToListAsync();

            if (unreadMessages.Any())
            {
                unreadMessages.ForEach(m => m.IsRead = true);
                await _context.SaveChangesAsync();
            }

            var messages = await _context.Messages
                .Where(m => m.RoomId == id)
                .OrderBy(m => m.SentAt)
                .Select(m => new MessageDTO
                {
                    SenderId = m.SenderId,
                    MessageBody = m.MessageBody,
                    SentAt = m.SentAt
                }).ToListAsync();

            return Ok(messages);
        }

        // 4. عرض غرفي الشامل مع جلب وتثبيت اسم المرشد باللغة الإنجليزية دائمًا للسائح
        [HttpGet("my-rooms")]
        public async Task<IActionResult> GetMyRooms()
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var rooms = await _context.ChatRooms
                .Include(r => r.Tourist)
                .Include(r => r.Guide)
                .Where(r => r.TouristId == userId || r.GuideId == userId)
                .ToListAsync();

            var resultRooms = new List<object>();

            foreach (var r in rooms)
            {
                string otherPartyName = r.Tourist.FullName;

                // 🎯 تعديل سحري 1: لو السائح هو المستعلم، نربط بجدول الـ Guides لنسحب الاسم الإنجليزي حصرياً
                if (r.TouristId == userId)
                {
                    var guideDetails = await _context.Guides.FirstOrDefaultAsync(g => g.UserId == r.GuideId);
                    if (guideDetails != null)
                    {
                        otherPartyName = !string.IsNullOrEmpty(guideDetails.NameEn) ? guideDetails.NameEn : guideDetails.NameAr ?? "";
                    }
                    else
                    {
                        otherPartyName = r.Guide.FullName;
                    }
                }

                var unreadCount = await _context.Messages.CountAsync(m => m.RoomId == r.Id && m.SenderId != userId && !m.IsRead);
                var lastMessageDate = await _context.Messages.Where(m => m.RoomId == r.Id).OrderByDescending(m => m.SentAt).Select(m => (DateTime?)m.SentAt).FirstOrDefaultAsync() ?? r.CreatedAt;

                resultRooms.Add(new
                {
                    RoomId = r.Id,
                    GuideId = r.GuideId,
                    OtherPartyName = otherPartyName,
                    CreatedAt = r.CreatedAt,
                    UnreadCount = unreadCount,
                    LastMessageDate = lastMessageDate
                });
            }

            return Ok(resultRooms.OrderByDescending(r => ((dynamic)r).LastMessageDate).ToList());
        }
    }

    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin,Employee")]
    public class AdminChatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        public AdminChatController(ApplicationDbContext context) { _context = context; }

        // 5. جلب كل الغرف للوحة الإدارة مع توحيد اسم المرشد بالإنجليزي بربط سليم 100%
        [HttpGet("all-rooms")]
        public async Task<IActionResult> GetAllRooms()
        {
            var rooms = await _context.ChatRooms
                .Include(r => r.Tourist)
                .Include(r => r.Guide)
                .ToListAsync();

            var resultRooms = new List<object>();

            foreach (var r in rooms)
            {
                string guideName = r.Guide.FullName;

                // 🎯 تعديل سحري 2: تأمين جلب الاسم الإنجليزي من جدول الـ Guides للإدارة برضه
                var guideDetails = await _context.Guides.AsNoTracking().FirstOrDefaultAsync(g => g.UserId == r.GuideId);
                if (guideDetails != null)
                {
                    guideName = !string.IsNullOrEmpty(guideDetails.NameEn) ? guideDetails.NameEn : guideDetails.NameAr ?? "";
                }

                var lastMessage = await _context.Messages.Where(m => m.RoomId == r.Id).OrderByDescending(m => m.SentAt).Select(m => m.MessageBody).FirstOrDefaultAsync();
                var lastMessageDate = await _context.Messages.Where(m => m.RoomId == r.Id).OrderByDescending(m => m.SentAt).Select(m => (DateTime?)m.SentAt).FirstOrDefaultAsync() ?? r.CreatedAt;

                resultRooms.Add(new
                {
                    RoomId = r.Id,
                    TouristName = r.Tourist.FullName,
                    GuideName = guideName,
                    CreatedAt = r.CreatedAt,
                    LastMessage = lastMessage,
                    LastMessageDate = lastMessageDate
                });
            }

            return Ok(resultRooms.OrderByDescending(r => ((dynamic)r).LastMessageDate).ToList());
        }

        [HttpGet("room-messages/{roomId}")]
        public async Task<IActionResult> GetRoomMessagesForAdmin(int roomId)
        {
            var room = await _context.ChatRooms.FindAsync(roomId);
            if (room == null) return NotFound("الغرفة غير موجودة");

            var messages = await _context.Messages
                .Where(m => m.RoomId == roomId)
                .OrderBy(m => m.SentAt)
                .Select(m => new
                {
                    SenderId = m.SenderId,
                    SenderName = _context.Users.Where(u => u.Id == m.SenderId).Select(u => u.FullName).FirstOrDefault(),
                    MessageBody = m.MessageBody,
                    SentAt = m.SentAt,
                    IsTourist = (m.SenderId == room.TouristId)
                }).ToListAsync();
            return Ok(messages);
        }
    }
}