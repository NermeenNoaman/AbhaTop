using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class Message
{
    public int Id { get; set; }

    public int RoomId { get; set; }

    public int SenderId { get; set; }

    public string MessageBody { get; set; } = null!;

    public bool IsRead { get; set; } = false;

    public DateTime SentAt { get; set; }

    public virtual ChatRoom Room { get; set; } = null!;
}
