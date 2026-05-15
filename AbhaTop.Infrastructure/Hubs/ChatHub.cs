using AbhaTop.Domain.Models.Entities;
using AbhaTop.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AbhaTop.Infrastructure.Hubs
{
    [Authorize]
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
            try
            {
                // 1. Get User ID safely from Claims
                var userIdClaim = Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
                if (string.IsNullOrEmpty(userIdClaim))
                {
                    throw new HubException("User is not authenticated.");
                }

                int userId = int.Parse(userIdClaim);
                var userRole = Context.User?.FindFirst(ClaimTypes.Role)?.Value;

                // 2. Check if the room exists and user has access
                var room = await _context.ChatRooms.FindAsync(roomId);

                if (room == null)
                {
                    throw new HubException($"Room {roomId} not found.");
                }

                // 3. Security Check: Only Tourist, Guide, Admin, or Employee can join
                if (room.TouristId == userId || room.GuideId == userId ||
                    userRole == "Admin" || userRole == "Employee")
                {
                    await Groups.AddToGroupAsync(Context.ConnectionId, roomId.ToString());

                    // Optional: notify others
                    await Clients.OthersInGroup(roomId.ToString()).SendAsync("UserOnline", userId);
                }
                else
                {
                    throw new HubException("You are not authorized to join this room.");
                }
            }
            catch (Exception ex)
            {
                // This will show the error in the Browser Console for debugging
                throw new HubException($"Server error in JoinRoom: {ex.Message}");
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