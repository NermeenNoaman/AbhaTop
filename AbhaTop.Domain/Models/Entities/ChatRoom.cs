using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class ChatRoom
{
    public int Id { get; set; }

    public int TouristId { get; set; }

    public int GuideId { get; set; }

    public DateOnly CreatedAt { get; set; }

    public virtual ApplicationUser Guide { get; set; } = null!;

    public virtual ICollection<Message> Messages { get; set; } = new List<Message>();

    public virtual ApplicationUser Tourist { get; set; } = null!;
}
