using System;
using System.Collections.Generic;

namespace AbhaTop.Domain.Models.Entities;

public partial class RefreshToken
{
    public int Id { get; set; }

    public string Token { get; set; } = null!;

    public DateTime Expires { get; set; }

    public DateTime Created { get; set; }

    public DateTime? Revoked { get; set; }

    public int UserId { get; set; }

    public virtual ApplicationUser User { get; set; } = null!;
}
