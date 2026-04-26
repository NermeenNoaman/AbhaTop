using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    // DTO for returning message details to Frontend
    public class MessageDTO
    {
        public int SenderId { get; set; }
        public required string MessageBody { get; set; }
        public DateTime SentAt { get; set; }
    }

    // DTO for receiving a message from Frontend (if not using SignalR only)
    public class SendMessageDTO
    {
        public int RoomId { get; set; }
        public required string MessageBody { get; set; }
    }
}
