using AbhaTop.Application.DTOs;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using AbhaTop.Infrastructure.Hubs;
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

        public ChatController(ApplicationDbContext context, IHubContext<ChatHub> hubContext)
        {
            _context = context;
            _hubContext = hubContext;
        }

        // 1. إنشاء غرفة (استخدام الـ UserId المباشر)
        [HttpPost("rooms")]
        [Authorize(Roles = "Tourist")]
        public async Task<IActionResult> CreateRoom([FromBody] CreateRoomRequest request)
        {
            var touristIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(touristIdString)) return Unauthorized();

            int touristId = int.Parse(touristIdString);

            // بنفترض إن request.GuideId هو الـ UserId المباشر للمرشد
            var existingRoom = await _context.ChatRooms
                .FirstOrDefaultAsync(r => r.TouristId == touristId && r.GuideId == request.GuideId);

            if (existingRoom != null) return Ok(existingRoom);

            var newRoom = new ChatRoom
            {
                TouristId = touristId,
                GuideId = request.GuideId,
                CreatedAt = DateTime.UtcNow
            };

            _context.ChatRooms.Add(newRoom);
            await _context.SaveChangesAsync();

            return Ok(newRoom);
        }

        // 2. إرسال رسالة
        [Authorize(Roles = "Tourist,TourGuide")]
        [HttpPost("messages")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageDTO messageDto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            var room = await _context.ChatRooms.FindAsync(messageDto.RoomId);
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

            await _hubContext.Clients.Group(messageDto.RoomId.ToString())
                             .SendAsync("ReceiveMessage", userId, messageDto.MessageBody);

            return Ok(new MessageDTO { SenderId = userId, MessageBody = newMessage.MessageBody, SentAt = newMessage.SentAt });
        }

        // 3. عرض التاريخ (الرجوع للأصل: البحث برقم الغرفة فقط)
        [HttpGet("history/{id}")]
        public async Task<IActionResult> GetChatHistory(int id)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();
            int userId = int.Parse(userIdString);

            // بنجيب الرسائل بناءً على إن الـ id هو roomId فعلاً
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
                    // بنرجع الـ GuideId كـ UserId زي ما كان شغال أول مرة
                    GuideId = r.GuideId,
                    OtherPartyName = r.TouristId == userId ? r.Guide.FullName : r.Tourist.FullName,
                    CreatedAt = r.CreatedAt
                }).ToListAsync();

            return Ok(rooms);
        }
    }

    [Route("api/[controller]")]
    [ApiController]
    [Authorize(Roles = "Admin,Employee")] // التأكد إن الموظف أو الآدمن بس اللي يدخل
    public class AdminChatController : ControllerBase
    {
        private readonly ApplicationDbContext _context;

        public AdminChatController(ApplicationDbContext context)
        {
            _context = context;
        }

        // 1. عرض كل الغرف الموجودة في السيستم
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

        // 2. عرض رسايل غرفة معينة (للقراءة فقط)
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
                    // 👈 السطر السحري هنا: بنحدد هل اللي بعت هو السائح بتاع الغرفة دي ولا لأ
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