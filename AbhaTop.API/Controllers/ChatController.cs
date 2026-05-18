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
        private readonly IEmailService _emailService; // 👈 1. حقن خدمة الإيميل

        public ChatController(ApplicationDbContext context, IHubContext<ChatHub> hubContext, IEmailService emailService)
        {
            _context = context;
            _hubContext = hubContext;
            _emailService = emailService; // 👈 2. تعيين خدمة الإيميل
        }

        // 1. إنشاء غرفة (استخدام الـ UserId المباشر)
        // 1. إنشاء غرفة (تعديل ذكي لمنع تعارض الـ Foreign Key)
        [HttpPost("rooms")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> CreateRoom([FromBody] CreateRoomRequest request)
        {
            var touristIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(touristIdString)) return Unauthorized();

            int touristId = int.Parse(touristIdString);
            int targetUserId = request.GuideId; // القيمة الافتراضية المبعوتة

            // 💡 خطوة التأمين السحرية:
            // بنشيك لو الرقم المبعوت ده هو الـ GuideId في جدول الـ Guides، بنجيب الـ UserId المربوط بيه فوراً
            var guide = await _context.Guides.FirstOrDefaultAsync(g => g.GuideId == request.GuideId || g.UserId == request.GuideId);

            if (guide != null)
            {
                // بنثبت الـ UserId الحقيقي للمرشد عشان الداتابيز ما تضربش Foreign Key
                targetUserId = guide.UserId;
            }
            else
            {
                // لو مفيش مرشد بالرقم ده خالص في الجدولين، بنرجع NotFound بدل ما الداتابيز تضرب كراش
                return NotFound("عذراً، لم يتم العثور على حساب المرشد المطلوب.");
            }

            // الآن نبحث عن الغرفة أو نكريتها باستخدام الـ UserId الحقيقي المضمون 100%
            var existingRoom = await _context.ChatRooms
                .FirstOrDefaultAsync(r => r.TouristId == touristId && r.GuideId == targetUserId);

            if (existingRoom != null) return Ok(existingRoom);

            var newRoom = new ChatRoom
            {
                TouristId = touristId,
                GuideId = targetUserId, // 🔐 متوافق تماماً مع الـ Foreign Key الخاص بجدول المستخدمين
                CreatedAt = DateTime.UtcNow
            };

            _context.ChatRooms.Add(newRoom);
            await _context.SaveChangesAsync();

            return Ok(newRoom);
        }

        // 2. إرسال رسالة وتنبيه الطرف الآخر بالإيميل فوراً
        [Authorize(Roles = "Tourist,TourGuide,ApprovedGuide")]
        [HttpPost("messages")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageDTO messageDto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            // جلب الغرفة مع بيانات السائح والمرشد لمعرفة الطرف المستلم وإيميله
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
                SentAt = DateTime.UtcNow
            };

            _context.Messages.Add(newMessage);
            await _context.SaveChangesAsync();

            // إرسال الرسالة فوري عبر الـ SignalR
            await _hubContext.Clients.Group(messageDto.RoomId.ToString())
                             .SendAsync("ReceiveMessage", userId, messageDto.MessageBody);

            // 💡 3. التعديل السحري: إرسال إيميل تنبيهي تلقائي للطرف الآخر
            try
            {
                // تحديد من هو المرسل ومن هو المستلم
                var senderUser = userId == room.TouristId ? room.Tourist : room.Guide;
                var receiverUser = userId == room.TouristId ? room.Guide : room.Tourist;

                if (receiverUser != null && !string.IsNullOrEmpty(receiverUser.Email))
                {
                    string mailSubject = "💬 رسالة جديدة في المحادثة - منصة أبها توب";
                    string mailBody = $@"
                        <div style='direction: rtl; font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ddd; max-width: 600px; margin: auto;'>
                            <div style='text-align: center; margin-bottom: 20px;'>
                                <h2 style='color: #4F46E5; margin: 5px 0;'>لديك رسالة جديدة غير مقروءة فر الشات! ✉️</h2>
                            </div>
                            
                            <p>مرحباً <b>{receiverUser.FullName}</b>،</p>
                            <p>لقد أرسل لك <b>{senderUser.FullName}</b> رسالة جديدة داخل غرف المحادثة في منصة أبها توب.</p>
                            
                            <div style='background: #f8f9fa; padding: 15px; border-radius: 8px; margin: 20px 0; border: 1px solid #e5e7eb; font-style: italic; color: #555;'>
                                "" {messageDto.MessageBody} ""
                            </div>

                            <div style='text-align: center; margin: 25px 0;'>
                                <a href='https://abhatoptou.com/' style='background-color: #4F46E5; color: white; padding: 12px 25px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;'>اضغط هنا للانتقال للمحادثة والرد فوراً 💬</a>
                            </div>
                            
                            <p style='text-align: center; color: #888; font-size: 12px; margin-top: 25px;'>إشعارات منصة أبها توب</p>
                        </div>";

                    // طيران الإيميل في الخلفية دون تعطيل عملية إرسال الرسالة
                    _ = _emailService.SendEmailAsync(receiverUser.Email, mailSubject, mailBody);
                }
            }
            catch (Exception)
            {
                // عمل Catch لتفادي أي عطل في السيرفر لو إيميل المرسل إليه غير صحيح، لضمان استمرار الشات
            }

            return Ok(new MessageDTO { SenderId = userId, MessageBody = newMessage.MessageBody, SentAt = newMessage.SentAt });
        }

        // 3. عرض التاريخ (الرجوع للأصل: البحث برقم الغرفة فقط)
        [HttpGet("history/{id}")]
        public async Task<IActionResult> GetChatHistory(int id)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var messages = await _context.Messages
                .Where(m => m.RoomId == id)
                .OrderBy(m => m.SentAt)
                .Select(m => new MessageDTO
                {
                    SenderId = m.SenderId,
                    MessageBody = m.MessageBody,
                    SentAt = m.SentAt
                }).ToListAsync();

            if (messages == null) return NotFound();

            return Ok(messages);
        }

        // 4. عرض غرفي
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
                    CreatedAt = r.CreatedAt
                }).ToListAsync();

            return Ok(rooms);
        }
    }

    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin,Employee")]
    public class AdminChatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AdminChatController(ApplicationDbContext context)
        {
            _context = context;
        }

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
                        .FirstOrDefault()
                }).ToListAsync();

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

    public class CreateRoomRequest
    {
        public int GuideId { get; set; }
    }
}