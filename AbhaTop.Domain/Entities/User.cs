using System;
using System.Collections.Generic;

namespace AbhaTop.Infrastructure.Data;

public partial class User
{
    public int UserId { get; set; }

    public string Name { get; set; } = null!;

    public string Phone { get; set; } = null!;

    public string Password { get; set; } = null!;

    public string? Email { get; set; }

    public string Role { get; set; } = null!;

    public virtual ICollection<BookingStatus> BookingStatuses { get; set; } = new List<BookingStatus>();

    public virtual ICollection<Booking> Bookings { get; set; } = new List<Booking>();

    public virtual ICollection<Cart> Carts { get; set; } = new List<Cart>();

    public virtual ICollection<ChatRoom> ChatRoomGuides { get; set; } = new List<ChatRoom>();

    public virtual ICollection<ChatRoom> ChatRoomTourists { get; set; } = new List<ChatRoom>();

    public virtual ICollection<Guide> Guides { get; set; } = new List<Guide>();

    public virtual ICollection<Order> Orders { get; set; } = new List<Order>();

    public virtual ICollection<RefreshToken> RefreshTokens { get; set; } = new List<RefreshToken>();

    public virtual ICollection<Review> Reviews { get; set; } = new List<Review>();

    public virtual ICollection<Wallet> Wallets { get; set; } = new List<Wallet>();
}
