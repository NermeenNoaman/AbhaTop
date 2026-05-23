using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs.Auth
{
    public class RegisterDto
    {
        [Required(ErrorMessage = "Full name is required.")]
        [StringLength(50, MinimumLength = 3)]
        public string FullName { get; set; }
        [Required(ErrorMessage = "Phone number is required.")]
        public string PhoneNumber { get; set; }
        [Required(ErrorMessage = "Password is required.")]
        [StringLength(100, MinimumLength = 8)]
        public string Password { get; set; }
        [Required(ErrorMessage = "Email is required.")]
        public string email { get; set; } = string.Empty;

        [Required(ErrorMessage = "Account type is required.")]
        public string AccountType { get; set; }
        [Required(ErrorMessage = "Creation date is required.")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}