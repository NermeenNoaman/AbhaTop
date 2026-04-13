using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class ChatRoom
{
    public int Id { get; set; }

    public int TouristId { get; set; }

    public int GuideId { get; set; }

    public DateOnly CreatedAt { get; set; }

    public virtual User Guide { get; set; } = null!;

    public virtual ICollection<Message> Messages { get; set; } = new List<Message>();

    public virtual User Tourist { get; set; } = null!;
}
