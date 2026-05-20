using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class CreateWithdrawalDto
    {
        public decimal Amount { get; set; }
        public string BankName { get; set; } = null!;
        public string Iban { get; set; } = null!;
    }
}
