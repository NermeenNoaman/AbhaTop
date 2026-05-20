using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class WalletDto
    {
        public decimal TotalBalance { get; set; }       // الرصيد الكلي (متاح + معلق)
        public decimal PendingBalance { get; set; }     // الرصيد المعلق (قيد الانتظار)
        public decimal AvailableBalance { get; set; }   // الرصيد المتاح للسحب حالياً
    }
}
