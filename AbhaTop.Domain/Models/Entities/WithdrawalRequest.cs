using System;
using System.ComponentModel.DataAnnotations.Schema;

namespace AbhaTop.Domain.Models.Entities
{
    public class WithdrawalRequest
    {
        public int Id { get; set; }
        public int WalletId { get; set; }
        public decimal Amount { get; set; }

        public string BankName { get; set; } = null!;          
        public string Iban { get; set; } = null!;              

        public string Status { get; set; } = "Pending";        // Pending, Approved, Rejected
        public DateTime RequestDate { get; set; } = DateTime.Now;
        public DateTime? ActionDate { get; set; }

        [ForeignKey("WalletId")]
        public virtual Wallet Wallet { get; set; } = null!;
    }
}