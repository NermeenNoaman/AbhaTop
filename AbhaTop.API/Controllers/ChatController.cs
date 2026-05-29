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

        // 2. إرسال رسالة وتنبيه الطرف الآخر بالإيميل والـ SignalR مع حالة الـ Unread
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

            var newMessage = new Message
            {
                RoomId = messageDto.RoomId,
                SenderId = userId,
                MessageBody = messageDto.MessageBody,
                SentAt = DateTime.UtcNow,
                IsRead = false // 👈 الافتراضي غير مقروءة حتى يفتحها الطرف الآخر
            };

            _context.Messages.Add(newMessage);
            await _context.SaveChangesAsync();

            // 🔥 تحديث الـ SignalR ليرسل الـ message بالكامل شاملاً الـ IsRead والـ RoomId
            await _hubContext.Clients.Group(messageDto.RoomId.ToString())
                             .SendAsync("ReceiveMessage", userId, messageDto.MessageBody, newMessage.SentAt);

            // إرسال تنبيه في الخلفية عبر الـ SignalR للـ Navbar العام للطرف الآخر لزيادة العداد فوراً
            var receiverId = userId == room.TouristId ? room.GuideId : room.TouristId;
            await _hubContext.Clients.User(receiverId.ToString()).SendAsync("UpdateUnreadNotification", messageDto.RoomId);

            // إرسال إيميل تنبيهي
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
            catch (Exception) { /* تفادي التعطيل */ }

            return Ok(new MessageDTO { SenderId = userId, MessageBody = newMessage.MessageBody, SentAt = newMessage.SentAt });
        }

        // 3. جلب تاريخ المحادثة + تصفير العداد (تحويل الرسائل لـ مقروءة بمجرد فتح الشات!)
        [HttpGet("history/{id}")]
        public async Task<IActionResult> GetChatHistory(int id)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            // 🔐 خطوة ذكية: بمجرد ما المستخدم يفتح الغرفة، كل الرسائل اللي جاية له (مش اللي هو باعتها) بتتحول لـ مقروءة فوراً!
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

        // 4. عرض غرفي الشامل حساب الـ UnreadCount ديناميكياً لكل مستخدم بناءً على رسايله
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
                .Select(r => new
                {
                    RoomId = r.Id,
                    GuideId = r.GuideId,
                    OtherPartyName = r.TouristId == userId ? r.Guide.FullName : r.Tourist.FullName,
                    CreatedAt = r.CreatedAt,
                    // 💥 الـ Magic Field: حساب عدد الرسائل غير المقروءة التي تخص هذا المستخدم في هذه الروم بالذات
                    UnreadCount = _context.Messages.Count(m => m.RoomId == r.Id && m.SenderId != userId && !m.IsRead),
                    // جلب تاريخ آخر رسالة لترتيب الغرف أوتوماتيكياً في الواجهة
                    LastMessageDate = _context.Messages.Where(m => m.RoomId == r.Id).OrderByDescending(m => m.SentAt).Select(m => (DateTime?)m.SentAt).FirstOrDefault() ?? r.CreatedAt
                })
                .OrderByDescending(r => r.LastMessageDate) // ترتيب أوتوماتيكي بالأحدث
                .ToListAsync();

            return Ok(rooms);
        }
    }

    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin,Employee")]
    public class AdminChatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        public AdminChatController(ApplicationDbContext context) { _context = context; }

        // 💥 تم التعديل هنا: جلب الغرف للأدمن والموظف مرتبة تنازلياً حسب أحدث رسالة مبعوثة!
        [HttpGet("all-rooms")]
        public async Task<IActionResult> GetAllRooms()
        {
            var rooms = await _context.ChatRooms
                .Include(r => r.Tourist)
                .Include(r => r.Guide)
                .Select(r => new
                {
                    RoomId = r.Id,
                    TouristName = r.Tourist.FullName,
                    GuideName = r.Guide.FullName,
                    CreatedAt = r.CreatedAt,
                    LastMessage = _context.Messages
                        .Where(m => m.RoomId == r.Id)
                        .OrderByDescending(m => m.SentAt)
                        .Select(m => m.MessageBody)
                        .FirstOrDefault(),
                    
                    LastMessageDate = _context.Messages
                        .Where(m => m.RoomId == r.Id)
                        .OrderByDescending(m => m.SentAt)
                        .Select(m => (DateTime?)m.SentAt)
                        .FirstOrDefault() ?? r.CreatedAt
                })
                .OrderByDescending(r => r.LastMessageDate) 
                .ToListAsync();

            return Ok(rooms);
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