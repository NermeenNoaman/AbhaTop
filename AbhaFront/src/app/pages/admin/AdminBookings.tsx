import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { getAllBookings, completeBooking, findChatRoomId, AdminBooking } from '../../services/bookingService';
import { chatService, ChatMessage } from '../../services/chatService';
import api from '../../services/api';
import { Loader2, RefreshCw, BookOpen, Hash, User, Calendar, CheckCircle2, AlertCircle, MessageSquare, MessageCircle, XCircle, BadgeCheck, CalendarClock, CalendarCheck, Ban, Tent, MapPin, Search, X, Eye } from 'lucide-react';

// ── Helpers ──────────────────────────────────────────────────────────────────

const buildWA = (phone: string, name: string) => {
  let cleaned = phone.replace(/\D/g, '');
  if (cleaned.startsWith('0')) cleaned = '966' + cleaned.slice(1);
  const m = encodeURIComponent(`مرحباً ${name}، نود تذكيرك بتأكيد إتمام رحلتك عبر المنصة. شكراً لك!`);
  return `https://wa.me/${cleaned}?text=${m}`;
};

const today = new Date();
today.setHours(0,0,0,0);
const getStartDate = (b: AdminBooking) => { const d = new Date(b.startDate); d.setHours(0,0,0,0); return d; };
const getEndDate = (b: AdminBooking) => { const d = new Date(b.endDate); d.setHours(0,0,0,0); return d; };

const isCancelled = (b: AdminBooking) => b.status === 'Cancelled';
const isPast      = (b: AdminBooking) => !isCancelled(b) && (b.status === 'Completed' || today >= getEndDate(b));
const isUpcoming  = (b: AdminBooking) => !isCancelled(b) && !isPast(b) && today < getStartDate(b);
const isOngoing   = (b: AdminBooking) => !isCancelled(b) && !isPast(b) && today >= getStartDate(b) && today < getEndDate(b);

const isPastDone  = (b: AdminBooking) => isPast(b) && b.status === 'Completed';
const isPastPend  = (b: AdminBooking) => isPast(b) && b.status !== 'Completed';

const fmtDate = (d: string) => new Date(d).toLocaleDateString('ar-SA');

// ── BookingCard ───────────────────────────────────────────────────────────────

function BookingCard({ b, onComplete, completing, onChat, chatLoading, onViewDetails }: {
  b: AdminBooking;
  onComplete: (n: number) => Promise<void>;
  completing: boolean;
  onChat: (b: AdminBooking) => Promise<void>;
  chatLoading: boolean;
  onViewDetails: (b: AdminBooking) => void;
}) {
  const cancelled = isCancelled(b);
  const completed = isPast(b);
  const confirmed = isOngoing(b);
  const upcoming  = isUpcoming(b);
  const isHeritage = b.bookingType === 'HeritageStay' || b.bookingDetails?.[0]?.entityType === 'HeritageStay' || !!b.propertyName;

  return (
    <div className={`bg-white rounded-2xl border shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col ${cancelled ? 'border-red-200' : 'border-gray-100'}`} style={{animation:'fadeInUp 0.35s ease both'}}>

      {/* Header */}
      <div className="bg-gradient-to-l from-[#1e293b]/10 to-[var(--luxury-gold)]/10 px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-2 relative">
        <div className="flex items-center gap-2">
          <Hash className="w-4 h-4 text-[var(--luxury-gold)]" />
          <span className="font-bold text-gray-900 text-sm">حجز رقم: {b.bookingNumber}</span>
          <button onClick={() => onViewDetails(b)} title="عرض التفاصيل"
            className="p-1 ml-1 bg-white/60 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-gray-200">
            <Eye className="w-4 h-4 text-gray-500 hover:text-blue-600 transition-colors" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
            completed ? 'bg-green-100 text-slate-800 border-green-200' :
            cancelled ? 'bg-red-100 text-red-700 border-red-200' :
            confirmed ? 'bg-blue-100 text-blue-700 border-blue-200' :
            upcoming  ? 'bg-sky-100 text-sky-700 border-sky-200' :
                        'bg-orange-100 text-orange-700 border-orange-200'
          }`}>
            {completed ? 'مكتمل' : cancelled ? 'ملغي' : confirmed ? 'مؤكد' : upcoming ? 'حجز قادم' : 'مُعلّق'}
          </span>
          <span className="text-sm font-bold text-[var(--luxury-gold)]">{b.totalAmount?.toLocaleString('en-US')} ر.س</span>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col gap-4" dir="rtl">
        
        {/* Dates */}
        <div className="flex items-center justify-between border-b border-gray-50 pb-4">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1"><Calendar className="w-3 h-3"/> تاريخ البدء</span>
            <span className="text-sm font-bold text-gray-800">{fmtDate(b.startDate)}</span>
          </div>
          <div className="w-px h-8 bg-gray-100"></div>
          <div className="flex flex-col gap-1 items-end">
            <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">تاريخ الانتهاء <Calendar className="w-3 h-3"/></span>
            <span className="text-sm font-bold text-gray-800">{fmtDate(b.endDate)}</span>
          </div>
        </div>

        {/* Tourist — name + raw phone stacked, with WhatsApp icon */}
        <div className="flex items-center justify-between min-w-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100 shrink-0">
              <User className="w-4 h-4 text-gray-400"/>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-gray-400">السائح</span>
              <span className="text-sm font-bold text-gray-800 truncate">{b.userName}</span>
              {b.userPhoneNumber && (
                <span className="text-xs font-semibold text-gray-500 tracking-wide dir-ltr text-right">
                  {b.userPhoneNumber}
                </span>
              )}
            </div>
          </div>
          {/* WhatsApp Circle Button */}
          {b.userPhoneNumber && b.status !== 'Completed' && (() => {
            let phone = b.userPhoneNumber.replace(/\D/g, '');
            if (phone.startsWith('0')) phone = '966' + phone.slice(1);
            let msg = '';
            if (isPastPend(b)) {
              msg = `مرحباً بك يا فندم من منصة أبها توب للسياحة، نرجو أن تكون قد استمتعت بـ ${isHeritage ? 'إقامتك في النزل الريفي' : 'جولتك السياحية'}. نذكرك بضرورة الدخول وتأكيد إتمام الحجز وتقييم تجربتك عبر الرابط التالي: https://abhatoptou.com/profile`;
            } else {
              msg = isHeritage
                ? "مرحباً بك من منصة أبها توب للسياحة، نذكركم بموعد إقامتكم القادمة في النُزل الريفي المتميز. نتمنى لكم إقامة سعيدة واستراحة ممتعة!"
                : `مرحباً بك يا فندم من منصة أبها توب للسياحة، نذكرك بحجزك القادم لـ "${b.destinationTitle || b.propertyName || 'الوجهة السياحية'}" بتاريخ ${fmtDate(b.startDate)}. نحن متحمسون جداً لرؤيتك ونتمنى لك رحلة ممتعة وتجربة لا تُنسى!`;
            }
            return (
              <a 
                href={`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`} 
                target="_blank" 
                rel="noopener noreferrer"
                title="تواصل عبر واتساب"
                className="w-[42px] h-[42px] flex-shrink-0 flex items-center justify-center bg-[#25D366] hover:bg-[#1DA851] rounded-full text-white transition-all hover:scale-105 shadow-sm"
              >
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                </svg>
              </a>
            );
          })()}
        </div>

        {/* Guide / Heritage Stay Info */}
        {!isHeritage && (b.guideName || b.bookingType === 'AbroadDestination') && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100 shrink-0">
              <BadgeCheck className="w-4 h-4 text-gray-400"/>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-gray-400">المرشد / الإدارة</span>
              <span className="text-sm font-bold text-gray-800 truncate">
                {b.bookingType === 'AbroadDestination' ? 'منصة أبهى توب الإدارية' : b.guideName}
              </span>
            </div>
          </div>
        )}

        {/* Destination / Package title */}
        {!isHeritage && (b.bookingType === 'AbroadDestination' || b.destinationTitle) && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-[#1e293b]/10 flex items-center justify-center border border-[#1e293b]/20 shrink-0">
              <MapPin className="w-4 h-4 text-[#1e293b]"/>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-[#1e293b]/70">اسم الوجهة / العرض</span>
              <span className="text-sm font-bold text-gray-800 truncate">
                {b.destinationTitle || b.propertyName || 'وجهة سياحية'}
              </span>
            </div>
          </div>
        )}

        {isHeritage && (
          <>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center border border-amber-100 shrink-0">
                <Tent className="w-4 h-4 text-amber-500"/>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-bold text-amber-500">اسم النزل</span>
                <span className="text-sm font-bold text-gray-800 truncate">{b.propertyName || '—'}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center border border-gray-100 shrink-0">
                <MapPin className="w-4 h-4 text-gray-400"/>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-bold text-gray-400">العنوان</span>
                <span className="text-sm font-bold text-gray-800 truncate">{b.propertyLocation || '—'}</span>
              </div>
            </div>
          </>
        )}

        {/* No WhatsApp Button Here Anymore */}
      </div>

      {/* Actions */}
      <div className="px-5 pb-5 pt-2 flex flex-col gap-2">
        {/* Chat button — Destination bookings only */}
        {!isHeritage && b.bookingType !== 'AbroadDestination' && (
          <button onClick={() => onChat(b)} disabled={chatLoading}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl border-2 border-[#1e293b] text-[#1e293b] font-bold text-sm hover:bg-[#1e293b] hover:text-white transition-all disabled:opacity-40">
            {chatLoading ? <Loader2 className="w-4 h-4 animate-spin"/> : <MessageSquare className="w-4 h-4"/>}
            مشاهدة المحادثة
          </button>
        )}
        {/* Admin hard-complete */}
        {!isHeritage && isPastPend(b) && (
          <button onClick={() => onComplete(b.bookingNumber)} disabled={completing}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-[#1e293b] text-white font-bold text-sm hover:brightness-110 transition-all disabled:opacity-60 active:scale-95">
            {completing ? <Loader2 className="w-4 h-4 animate-spin"/> : <CheckCircle2 className="w-4 h-4"/>}
            إتمام الحجز إدارياً ✔️
          </button>
        )}
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

type ServiceType   = 'Destination' | 'HeritageStay';
type TabType       = 'upcoming' | 'ongoing' | 'past' | 'cancelled';
type PastSubTab    = 'done' | 'pending';

export default function AdminBookings() {
  const [bookings,    setBookings]    = useState<AdminBooking[]>([]);
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState<string|null>(null);
  
  // Action states
  const [completing,  setCompleting]  = useState<number|null>(null);
  const [chatLoading, setChatLoading] = useState<number|null>(null);
  const [toast,       setToast]       = useState<{msg:string;type:'success'|'error'|'info'}|null>(null);
  
  // Filter states
  const [service,     setService]     = useState<ServiceType>('Destination');
  const [statusTab,   setStatusTab]   = useState<TabType>('upcoming');
  const [pastSub,     setPastSub]     = useState<PastSubTab>('done');
  
  // Search & Date Range
  const [search,      setSearch]      = useState('');
  const [fromDate,    setFromDate]    = useState('');
  const [toDate,      setToDate]      = useState('');

  // Chat Modal states
  const [isChatOpen,  setIsChatOpen]  = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [chatParties, setChatParties] = useState<{tourist:string, guide:string, touristId:number} | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Details Modal states
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState<AdminBooking | null>(null);

  useEffect(() => {
    if (isChatOpen && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, isChatOpen]);

  const showToast = (msg:string, type:'success'|'error'|'info') => {
    setToast({msg,type});
    setTimeout(()=>setToast(null), 4000);
  };
  const fetchBookings = useCallback(async () => {
    try { setLoading(true); setError(null); setBookings(await getAllBookings()); }
    catch(e:any) { setError(e.message || 'فشل في جلب الحجوزات'); }
    finally { setLoading(false); }
  }, []);

  useEffect(()=>{ fetchBookings(); },[fetchBookings]);

  const handleComplete = async (num: number) => {
    if (!window.confirm('تأكيد إتمام الرحلة يدوياً؟')) return;
    try {
      setCompleting(num);
      await completeBooking(num);
      await fetchBookings();
      showToast('✅ تم إتمام الحجز وإغلاقه إدارياً بنجاح 💰','success');
    } catch(e:any) { showToast(e?.response?.data?.message ?? 'فشل التحديث','error'); }
    finally { setCompleting(null); }
  };

  const handleChat = async (b: AdminBooking) => {
    try {
      setChatLoading(b.bookingNumber);

      const guideName = b.guideName || b.bookingDetails?.[0]?.guideName || "";

      // 1️⃣ الفحص الأول: إذا كان الحجز إدارياً صراحةً وليس له مرشد
      if (guideName === "منصة أبهى توب الإدارية" || guideName === "") {
        showToast("هذا الحجز لا يتبع لمرشد سياحي محدد (حجز إداري).", "error");
        return;
      }

      // 2️⃣ الفحص الثاني: بما أن المعرفات تأتي بـ 0، نرسل رقم الحجز (bookingNumber)
      const touristId = b.userId;
      const fallbackId = b.bookingNumber || 0;

      const res = await api.get(`/Bookings/find-room-id?touristId=${touristId}&guideUserId=${fallbackId}`);
      const roomId = res.data?.roomId;

      if (!roomId) {
        showToast("تعذر فتح الغرفة، يرجى مراجعة الإدارة.", "error");
        return;
      }

      const historyRes = await api.get(`/AdminChat/room-messages/${roomId}`);
      setChatParties({ tourist: b.userName || "السائح", guide: b.guideName || "المرشد", touristId: b.userId });
      setChatHistory(historyRes.data);
      setIsChatOpen(true);

    } catch (err) {
      console.error("خطأ في فتح غرفة المحادثة:", err);
      showToast("حدث خطأ أثناء محاولة الاتصال بالسيرفر.", "error");
    } finally {
      setChatLoading(null);
    }
  };

  const handleViewDetails = (b: AdminBooking) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    // Simulate API fetch delay to show the micro-spinner gracefully
    setTimeout(() => {
      setSelectedDetails(b);
      setDetailsLoading(false);
    }, 400);
  };

  // Helper to extract robust bookingType
  const getBookingType = (b: AdminBooking) => {
    if (b.bookingType) return b.bookingType;
    if (b.bookingDetails?.[0]?.entityType) return b.bookingDetails[0].entityType;
    if (b.destinationTitle) return 'Destination';
    if (b.propertyName) return 'HeritageStay';
    return 'Destination'; // Default fallback
  };

  // 1) Filter by Service Type
  const serviceBookings = useMemo(() => {
    return bookings.filter(b => {
      const type = getBookingType(b);
      if (service === 'Destination') {
        return type === 'Destination' || type === 'AbroadDestination';
      }
      return type === service;
    });
  }, [bookings, service]);

  // 2) Filter by Date Range (Applied globally within the service, using startDate)
  const dateFiltered = useMemo(() => {
    return serviceBookings.filter(b => {
      if (!fromDate && !toDate) return true;
      const sDate = normalizeDate(b.startDate);
      
      const dFrom = fromDate ? normalizeDate(fromDate) : null;
      const dTo   = toDate ? normalizeDate(toDate) : null;

      if (dFrom && sDate < dFrom) return false;
      if (dTo && sDate > dTo) return false;
      
      return true;
    });
  }, [serviceBookings, fromDate, toDate]);

  // 3) Filter by Status Tab
  const statusFiltered = useMemo(() => {
    switch(statusTab) {
      case 'upcoming':  return dateFiltered.filter(isUpcoming);
      case 'ongoing':   return dateFiltered.filter(isOngoing);
      case 'past': {
        const pastBase = dateFiltered.filter(isPast);
        if (service === 'Destination') {
          return pastSub === 'done' ? pastBase.filter(isPastDone) : pastBase.filter(isPastPend);
        }
        return pastBase; // Heritage doesn't use sub-tabs
      }
      case 'cancelled': return dateFiltered.filter(isCancelled);
      default: return dateFiltered;
    }
  }, [dateFiltered, statusTab, pastSub, service]);

  // 4) Text Search (Tourist Name OR Guide Name)
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return statusFiltered;
    return statusFiltered.filter(b => 
      b.userName?.toLowerCase().includes(q) || 
      b.guideName?.toLowerCase().includes(q) ||
      b.propertyName?.toLowerCase().includes(q)
    );
  }, [statusFiltered, search]);

  // Counts for tabs (based on dateFiltered)
  const counts = {
    upcoming:  dateFiltered.filter(isUpcoming).length,
    ongoing:   dateFiltered.filter(isOngoing).length,
    past:      dateFiltered.filter(isPast).length,
    pastDone:  dateFiltered.filter(isPastDone).length,
    pastPend:  dateFiltered.filter(isPastPend).length,
    cancelled: dateFiltered.filter(isCancelled).length,
  };

  const toastBg = toast?.type==='success'?'bg-green-600':toast?.type==='error'?'bg-red-600':'bg-blue-600';

  return (
    <div className="space-y-6 pb-20" dir="rtl">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3 rounded-2xl shadow-2xl text-white font-bold text-sm flex items-center gap-2 max-w-md text-center ${toastBg}`} style={{animation:'fadeInDown 0.3s ease'}}>
          {toast.type==='success'?<CheckCircle2 className="w-5 h-5 shrink-0"/>:toast.type==='error'?<XCircle className="w-5 h-5 shrink-0"/>:<AlertCircle className="w-5 h-5 shrink-0"/>}
          {toast.msg}
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <BookOpen className="w-7 h-7 text-[var(--luxury-gold)]"/>نظام إدارة الحجوزات
          </h1>
          <p className="text-gray-500 text-sm mt-1">إدارة وبحث وتتبع حالات الحجوزات لكافة الخدمات</p>
        </div>
        <button onClick={fetchBookings} disabled={loading} className="flex items-center gap-2 px-5 py-2.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl font-bold text-sm transition-all border border-gray-200 disabled:opacity-60 shadow-sm">
          <RefreshCw className={`w-4 h-4 ${loading?'animate-spin':''}`}/>تحديث البيانات
        </button>
      </div>

      {/* 1) Top Global Service Tabs */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-2 flex gap-2">
        <button onClick={() => { setService('Destination'); setStatusTab('upcoming'); }}
          className={`flex-1 flex items-center justify-center gap-2 py-4 px-4 rounded-xl font-bold transition-all ${service === 'Destination' ? 'bg-[var(--luxury-gold)] text-white shadow-md' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}>
          <MapPin className="w-5 h-5" /> حجوزات الوجهات السياحية
        </button>
        <button onClick={() => { setService('HeritageStay'); setStatusTab('upcoming'); }}
          className={`flex-1 flex items-center justify-center gap-2 py-4 px-4 rounded-xl font-bold transition-all ${service === 'HeritageStay' ? 'bg-[var(--luxury-gold)] text-white shadow-md' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}>
          <Tent className="w-5 h-5" /> حجوزات النزل الريفية
        </button>
      </div>

      {/* 2) Search & Date Range Controls */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="w-5 h-5 text-gray-400 absolute right-4 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="بحث باسم السائح أو المرشد أو النزل..." value={search} onChange={e=>setSearch(e.target.value)}
            className="w-full pl-4 pr-12 py-3 rounded-xl border border-gray-200 focus:outline-none focus:border-[var(--luxury-gold)] focus:ring-1 focus:ring-[var(--luxury-gold)] text-sm bg-gray-50 transition-all font-medium"/>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1 flex-1 md:flex-none">
            <span className="text-xs text-gray-500 font-bold whitespace-nowrap">من تاريخ:</span>
            <input type="date" value={fromDate} onChange={e=>setFromDate(e.target.value)} className="bg-transparent border-none focus:outline-none text-sm py-2 font-semibold text-gray-700 w-full" />
          </div>
          <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-xl px-3 py-1 flex-1 md:flex-none">
            <span className="text-xs text-gray-500 font-bold whitespace-nowrap">إلى تاريخ:</span>
            <input type="date" value={toDate} onChange={e=>setToDate(e.target.value)} className="bg-transparent border-none focus:outline-none text-sm py-2 font-semibold text-gray-700 w-full" />
          </div>
          {(fromDate || toDate) && (
            <button onClick={()=>{setFromDate('');setToDate('');}} className="p-2 rounded-xl bg-red-50 text-red-500 hover:bg-red-100 transition-colors" title="مسح التواريخ">
              <XCircle className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* 3) Secondary Status Tabs (Unified 4 Tabs) */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-2 grid grid-cols-4 gap-2">
        {([
          {key:'upcoming',  label:'القادمة',   icon:<CalendarClock className="w-4 h-4"/>, count:counts.upcoming,  color:'#0ea5e9'},
          {key:'ongoing',   label:'الحالية',   icon:<MapPin         className="w-4 h-4"/>, count:counts.ongoing,   color:'#2563eb'},
          {key:'past',      label:'السابقة',   icon:<CalendarCheck  className="w-4 h-4"/>, count:counts.past,      color:'#6b7280'},
          {key:'cancelled', label:'الملغية',   icon:<Ban            className="w-4 h-4"/>, count:counts.cancelled, color:'#ef4444'},
        ] as const).map(t=>(
          <button key={t.key} onClick={()=>setStatusTab(t.key)}
            className={`flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl font-bold text-xs md:text-sm transition-all ${statusTab===t.key?'text-white shadow-md':'text-gray-500 hover:bg-gray-50'}`}
            style={statusTab===t.key?{backgroundColor:t.color}:{}}>
            <span className="flex items-center gap-1.5">{t.icon}{t.label}</span>
            {!loading && <span className={`text-[10px] md:text-xs px-2.5 py-0.5 rounded-full font-black ${statusTab===t.key?'bg-white/25 text-white':'bg-gray-200 text-gray-600'}`}>{t.count}</span>}
          </button>
        ))}
      </div>

      {/* Destination Past Sub Tabs */}
      {service === 'Destination' && statusTab === 'past' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-3 flex gap-3 flex-wrap">
          <div className="w-full md:w-auto px-2 py-1 text-xs font-bold text-gray-400 uppercase flex items-center">تصنيف الحجوزات السابقة:</div>
          {([
            {key:'done',    label:'تم التأكيد من السائح',        count:counts.pastDone, color:'text-slate-800 bg-green-50 border-green-200'},
            {key:'pending', label:'لم يتم التأكيد من السائح',    count:counts.pastPend, color:'text-orange-700 bg-orange-50 border-orange-200'},
          ] as const).map(s=>(
            <button key={s.key} onClick={()=>setPastSub(s.key)}
              className={`flex-1 md:flex-none flex justify-center items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all border ${pastSub===s.key ? s.color + ' shadow-sm ring-1 ring-current' : 'bg-gray-50 text-gray-500 border-transparent hover:bg-gray-100'}`}>
              {s.label}
              <span className={`text-xs px-2 py-0.5 rounded-full font-black ${pastSub===s.key?'bg-white/60':'bg-gray-200'}`}>{s.count}</span>
            </button>
          ))}
        </div>
      )}

      {/* Content Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-[var(--luxury-gold)]"/>
          <p className="text-gray-500 font-bold">جارٍ تحميل وتصنيف البيانات...</p>
        </div>
      ) : error ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-white rounded-2xl border border-red-100">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center"><AlertCircle className="w-8 h-8 text-red-500"/></div>
          <p className="text-red-600 font-bold">{error}</p>
          <button onClick={fetchBookings} className="mt-2 px-6 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all">إعادة المحاولة</button>
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 text-center bg-white rounded-2xl border border-gray-100 border-dashed">
          <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center"><Search className="w-10 h-10 text-gray-300"/></div>
          <p className="text-xl font-bold text-gray-400">لا توجد حجوزات مطابقة للبحث أو الفلتر الحالي</p>
          <button onClick={() => {setSearch('');setFromDate('');setToDate('');}} className="text-sm font-bold text-[var(--luxury-gold)] hover:underline">مسح فلاتر البحث</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {visible.map(b=>(
            <BookingCard key={b.bookingNumber} b={b} onComplete={handleComplete} completing={completing===b.bookingNumber} onChat={handleChat} chatLoading={chatLoading===b.bookingNumber} onViewDetails={handleViewDetails}/>
          ))}
        </div>
      )}

      {/* Audited Chat Modal Overlay */}
      {isChatOpen && chatParties && (
        <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm" style={{animation:'fadeIn 0.2s ease'}}>
          <div className="bg-gray-50 w-full max-w-2xl rounded-2xl shadow-2xl flex flex-col overflow-hidden" style={{animation:'slideUp 0.3s ease'}}>
            
            {/* Header */}
            <div className="bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                  <MessageSquare className="w-5 h-5 text-slate-600" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-sm md:text-base">مراقبة المحادثة</h3>
                  <p className="text-xs text-gray-500 font-medium">بين: <span className="text-blue-600 font-bold">{chatParties.tourist}</span> و <span className="text-purple-600 font-bold">{chatParties.guide}</span></p>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-xl transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 max-h-[55vh] min-h-[300px] overflow-y-auto p-6 flex flex-col gap-4 bg-slate-50">
              {chatHistory.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center opacity-60">
                  <MessageSquare className="w-12 h-12 text-gray-300 mb-2" />
                  <p className="text-gray-500 font-bold">لا توجد رسائل سابقة في هذه المحادثة.</p>
                </div>
              ) : (
                chatHistory.map((msg, idx) => {
                  // Fallback: If touristId isn't present, use the first message's senderId as the "Right Side" baseline.
                  const isTourist = chatParties.touristId 
                    ? String(msg.senderId) === String(chatParties.touristId)
                    : String(msg.senderId) === String(chatHistory[0].senderId);
                  
                  // Date Separator Logic
                  const currDate = new Date(msg.sentAt).toLocaleDateString('ar-SA');
                  const prevDate = idx > 0 ? new Date(chatHistory[idx - 1].sentAt).toLocaleDateString('ar-SA') : null;
                  const showDateSeparator = currDate !== prevDate;
                  const todayStr = new Date().toLocaleDateString('ar-SA');
                  const dateLabel = currDate === todayStr ? 'اليوم' : currDate;

                  return (
                    <div key={msg.id || idx} className="flex flex-col w-full mb-3">
                      {showDateSeparator && (
                        <div className="flex justify-center my-4">
                          <span className="bg-gray-100 text-gray-500 text-xs px-3 py-1 rounded-full border border-gray-200 shadow-sm font-bold">
                            {dateLabel}
                          </span>
                        </div>
                      )}
                      
                      <div className={`flex w-full ${isTourist ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex flex-col max-w-[70%] ${isTourist ? 'items-end' : 'items-start'}`}>
                          
                          {/* Bubble */}
                          <div className={`p-3 text-sm leading-relaxed shadow-sm bg-white text-gray-800 border border-gray-200 ${
                            isTourist 
                              ? 'rounded-2xl rounded-tr-none text-right' 
                              : 'rounded-2xl rounded-tl-none text-left'
                          }`}>
                            {msg.messageBody}
                          </div>

                          {/* Meta Info (Name & Time) */}
                          <span className={`block text-[10px] mt-1 font-bold ${isTourist ? 'text-gray-400 text-right' : 'text-gray-400 text-left'}`}>
                            {isTourist ? chatParties.tourist : chatParties.guide} • {new Date(msg.sentAt).toLocaleTimeString('ar-SA', {hour: '2-digit', minute:'2-digit'})}
                          </span>

                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Footer */}
            <div className="bg-white p-4 border-t border-gray-200 flex justify-center">
              <span className="text-xs text-gray-400 font-bold flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> وضع المراقبة فقط — غير مصرح لك بالرد
              </span>
            </div>

          </div>
        </div>
      )}

      {/* Booking Details Modal Overlay */}
      {detailsOpen && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4 backdrop-blur-sm" style={{animation:'fadeIn 0.2s ease'}}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl flex flex-col relative" style={{animation:'slideUp 0.3s ease'}}>
            
            <button onClick={() => setDetailsOpen(false)} className="absolute top-4 left-4 p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-xl transition-colors">
              <X className="w-5 h-5" />
            </button>

            {detailsLoading || !selectedDetails ? (
              <div className="flex flex-col items-center justify-center py-12 gap-4">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--luxury-gold)]" />
                <span className="text-sm font-bold text-gray-500">جاري تحميل التفاصيل...</span>
              </div>
            ) : (
              <>
                <h3 className="font-bold text-gray-900 text-lg mb-6 flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[var(--luxury-gold)]" />
                  تفاصيل الحجز الشاملة # {selectedDetails.bookingNumber}
                </h3>
                
                {/* Body Grid */}
                <div className="grid grid-cols-3 gap-3 mb-2">
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400">عدد البالغين (Adults)</span>
                    <span className="text-lg font-black text-gray-800">{selectedDetails.bookingDetails?.[0]?.noOfAdults ?? 0}</span>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400">عدد الأطفال (Children)</span>
                    <span className="text-lg font-black text-gray-800">{selectedDetails.bookingDetails?.[0]?.noOfChildren ?? 0}</span>
                  </div>
                  <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center flex flex-col gap-1">
                    <span className="text-[10px] font-bold text-gray-400">كبار السن (Elderly)</span>
                    <span className="text-lg font-black text-gray-800">{selectedDetails.bookingDetails?.[0]?.noOfElderly ?? 0}</span>
                  </div>
                </div>

                {/* Notes Section */}
                <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-4 mt-4 flex flex-col gap-2">
                  <h4 className="font-bold text-amber-700 text-sm">📝 ملاحظات وطلبات خاصة:</h4>
                  <p className="text-sm text-gray-700 leading-relaxed font-medium">
                    {selectedDetails.notes || "لا توجد ملاحظات إضافية من السائح."}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeInDown { from{opacity:0;transform:translate(-50%,-10px)} to{opacity:1;transform:translate(-50%,0)} }
        @keyframes fadeIn { from{opacity:0} to{opacity:1} }
        @keyframes slideUp { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
}
