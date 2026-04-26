using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs.Auth
{
    public class RegisterDto
    {
        public required string FullName { get; set; }
        public required string PhoneNumber { get; set; }
        public required string Password { get; set; }
        public string? Email { get; set; }
        public required string AccountType { get; set; }
    }
}
