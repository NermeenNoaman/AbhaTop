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

        // 1. إنشاء غرفة جديدة (للسائح والجايد فقط)
        [Authorize(Roles = "Tourist,TourGuide")]
        [HttpPost("rooms")]
        public async Task<IActionResult> CreateRoom([FromBody] int guideId)
        {
            var touristIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(touristIdString)) return Unauthorized();

            int touristId = int.Parse(touristIdString);

            var existingRoom = await _context.ChatRooms
                .FirstOrDefaultAsync(r => r.TouristId == touristId && r.GuideId == guideId);

            if (existingRoom != null) return Ok(existingRoom);

            var newRoom = new ChatRoom
            {
                TouristId = touristId,
                GuideId = guideId,
                CreatedAt = DateTime.UtcNow
            };

            _context.ChatRooms.Add(newRoom);
            await _context.SaveChangesAsync();

            return Ok(newRoom);
        }

        // 2. إرسال رسالة (Real-time عبر SignalR)
        [Authorize(Roles = "Tourist,TourGuide")]
        [HttpPost("messages")]
        public async Task<IActionResult> SendMessage([FromBody] SendMessageDTO messageDto)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();

            int userId = int.Parse(userIdString);

            var room = await _context.ChatRooms.FindAsync(messageDto.RoomId);
            if (room == null) return NotFound("Chat room not found.");

            if (room.TouristId != userId && room.GuideId != userId)
            {
                return Forbid("You are not part of this chat room.");
            }

            var newMessage = new Message
            {
                RoomId = messageDto.RoomId,
                SenderId = userId,
                MessageBody = messageDto.MessageBody,
                SentAt = DateTime.UtcNow
            };

            _context.Messages.Add(newMessage);
            await _context.SaveChangesAsync();

            // البث اللحظي للرسالة
            await _hubContext.Clients.Group(messageDto.RoomId.ToString())
                             .SendAsync("ReceiveMessage", userId, messageDto.MessageBody);

            return Ok(new MessageDTO
            {
                SenderId = newMessage.SenderId,
                MessageBody = newMessage.MessageBody,
                SentAt = newMessage.SentAt
            });
        }

        // 3. عرض الرسايل (متاح للمشاركين + الأدمن والـ Employee)
        [HttpGet("history/{roomId}")]
        public async Task<ActionResult<IEnumerable<MessageDTO>>> GetChatHistory(int roomId)
        {
            var userIdString = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdString)) return Unauthorized();

            int userId = int.Parse(userIdString);

            var room = await _context.ChatRooms.FindAsync(roomId);
            if (room == null) return NotFound("Chat room not found.");

            // فحص الصلاحية للأدمن والموظفين
            bool isAdminOrEmployee = User.IsInRole("Admin") || User.IsInRole("Employee");

            if (room.TouristId != userId && room.GuideId != userId && !isAdminOrEmployee)
            {
                return Forbid("You are not authorized to view this chat.");
            }

            var messages = await _context.Messages
                .Where(m => m.RoomId == roomId)
                .OrderBy(m => m.SentAt)
                .Select(m => new MessageDTO
                {
                    SenderId = m.SenderId,
                    MessageBody = m.MessageBody,
                    SentAt = m.SentAt
                })
                .ToListAsync();

            return Ok(messages);
        }

        // 4. للأدمن: عرض كل الغرف بأسماء الأشخاص (Full Name)
        [Authorize(Roles = "Admin,Employee")]
        [HttpGet("admin/all-rooms")]
        public async Task<IActionResult> GetAllRoomsForAdmin()
        {
            var rooms = await _context.ChatRooms
                .Include(r => r.Tourist)
                .Include(r => r.Guide)
                .Select(r => new {
                    RoomId = r.Id,
                    TouristName = r.Tourist.FullName, 
                    GuideName = r.Guide.FullName,
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(rooms);
        }

        // 5. للمستخدم: عرض غرفه الخاصة بأسماء الأشخاص اللي بيكلمهم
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
                .Select(r => new {
                    RoomId = r.Id,
                    OtherPartyName = r.TouristId == userId ? r.Guide.FullName : r.Tourist.FullName, // حركة ذكية لعرض اسم الطرف الآخر
                    r.CreatedAt
                })
                .ToListAsync();

            return Ok(rooms);
        }
    }
}