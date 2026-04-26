using Microsoft.AspNetCore.SignalR;
using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.Infrastructure.Hubs
{
    public class ChatHub : Hub
    {
        private readonly ApplicationDbContext _context;

        public ChatHub(ApplicationDbContext context)
        {
            _context = context;
        }

        // Method to send a message
        public async Task SendMessage(int roomId, string messageBody)
        {
            var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userId)) return;

            // Save to database
            var message = new Message
            {
                RoomId = roomId,
                SenderId = int.Parse(userId),
                MessageBody = messageBody,
                // Converting DateTime.UtcNow to DateOnly to match your entity
                SentAt = DateTime.UtcNow
            };

            _context.Messages.Add(message);
            await _context.SaveChangesAsync();

            // Broadcast to the group
            await Clients.Group(roomId.ToString()).SendAsync("ReceiveMessage", userId, messageBody);
        }

        // Method to join a room with Privacy Check
        public async Task JoinRoom(int roomId)
        {
            var userId = int.Parse(Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value!);
            var userRole = Context.User?.FindFirst(ClaimTypes.Role)?.Value;

            // Check if the user is part of this room OR is an Admin/Employee
            var room = await _context.ChatRooms.FindAsync(roomId);

            if (room != null && (room.TouristId == userId || room.GuideId == userId ||
                userRole == "Admin" || userRole == "Employee"))
            {
                await Groups.AddToGroupAsync(Context.ConnectionId, roomId.ToString());

                // Notify others that this user is Online in this room
                await Clients.OthersInGroup(roomId.ToString()).SendAsync("UserOnline", userId);
            }
        }

        // Method for "User is typing..." feature
        public async Task Typing(int roomId)
        {
            var userId = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            await Clients.OthersInGroup(roomId.ToString()).SendAsync("UserTyping", userId);
        }
    }
}