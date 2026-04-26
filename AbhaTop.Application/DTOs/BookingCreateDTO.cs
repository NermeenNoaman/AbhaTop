using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace AbhaTop.Application.DTOs
{
    public class BookingCreateDTO
    {
        // بيانات الرحلة الأساسية
        public int GuideId { get; set; }
        public DateTime StartDate { get; set; }
        public string? Notes { get; set; } // للملاحظات الغذائية أو الإضافية
        public string WhatsAppNumber { get; set; } // ممكن يتسيف في الـ User أو الـ Notes
        public string ActivityType { get; set; } // نوع النشاط

        // تفاصيل الأفراد (من الصورة)
        public short NoOfAdults { get; set; }
        public short NoOfChildren { get; set; }
        public short NoOfElderly { get; set; }

        // الخدمات الاختيارية (المربعات في الصورة)
        public List<int> OptionalEntityIds { get; set; } // IDs لوسيلة التنقل أو المعدات
    }
}
