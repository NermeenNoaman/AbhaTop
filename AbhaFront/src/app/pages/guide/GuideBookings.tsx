import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Loader2, Search, Calendar, Eye, MessageCircle,
  CheckCircle2, Clock, XCircle, CalendarRange,
  Phone, User, AlertCircle, CalendarDays, RefreshCw,
  X, Users, Baby, PersonStanding, FileText, Send, MapPin, CreditCard,
} from 'lucide-react';
import {
  getGuideBookings, AdminBooking,
  findChatRoomId, updateBookingDates,
} from '../../services/bookingService';
import { chatService, ChatMessage } from '../../services/chatService';
import api from '../../services/api';

// ─── Helpers ──────────────────────────────────────────────────────────────────

// ─── Helpers ──────────────────────────────────────────────────────────────────
const today = new Date(); 
today.setHours(0,0,0,0);

const isCancelled = (b: any) => b.status === "Cancelled" || b.Status === "Cancelled";

const isPast = (b: any) => {
  const isCompleted = b.status === "Completed" || b.Status === "Completed";
  const end = new Date(b.endDate || b.EndDate || b.tourDate || b.startDate || '');
  end.setHours(0,0,0,0);
  const isCancelled = b.status === "Cancelled" || b.Status === "Cancelled";

  return (isCompleted || end < today) && !isCancelled;
};

const isOngoing = (b: any) => {
  if (b.status !== "Confirmed" && b.Status !== "Confirmed") return false;
  const start = new Date(b.startDate || b.StartDate || b.tourDate || '');
  const end = new Date(b.endDate || b.EndDate || b.tourDate || b.startDate || '');
  start.setHours(0,0,0,0);
  end.setHours(0,0,0,0);
  
  return today >= start && today <= end;
};

const isUpcoming = (b: any) => {
  if (b.status !== "Confirmed" && b.Status !== "Confirmed") return false;
  const start = new Date(b.startDate || b.StartDate || b.tourDate || '');
  start.setHours(0,0,0,0);
  
  return start > today;
};

// ─── Tab Definition ───────────────────────────────────────────────────────────

type TabId = 'upcoming' | 'ongoing' | 'past' | 'cancelled';

const TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'upcoming',  label: 'القادمة',  icon: <Clock className="w-4 h-4" /> },
  { id: 'ongoing',   label: 'الحالية',  icon: <MapPin className="w-4 h-4" /> },
  { id: 'past',      label: 'السابقة',  icon: <CheckCircle2 className="w-4 h-4" /> },
  { id: 'cancelled', label: 'الملغية',  icon: <XCircle className="w-4 h-4" /> },
];

// WhatsApp helper removed — privacy policy: guide/tourist contact only via platform chat.

// ─── Toast ───────────────────────────────────────────────────────────────────

function Toast({ msg, onDone }: { msg: string; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3500); return () => clearTimeout(t); }, [onDone]);
  return (
    <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[200] flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-gray-900 text-white text-sm font-bold shadow-2xl animate-fade-in">
      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />{msg}
    </div>
  );
}

// ─── Reschedule Modal ─────────────────────────────────────────────────────────

function RescheduleModal({ booking, onClose, onSuccess }: {
  booking: AdminBooking; onClose: () => void; onSuccess: () => void;
}) {
  const [start, setStart] = useState(booking.startDate?.slice(0, 10) ?? '');
  const [end,   setEnd]   = useState(booking.endDate?.slice(0, 10)   ?? '');
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState<string | null>(null);
  const [done, setDone]     = useState(false);

  const handleSave = async () => {
    if (!start || !end) { setErr('يرجى تحديد التواريخ'); return; }
    if (new Date(end) < new Date(start)) { setErr('تاريخ النهاية يجب أن يكون بعد البداية'); return; }
    setErr(null); setSaving(true);
    try {
      await updateBookingDates(booking.bookingNumber, start, end);
      setDone(true);
      setTimeout(() => { onSuccess(); onClose(); }, 1200);
    } catch (e: any) {
      setErr(e?.response?.data?.message || 'حدث خطأ أثناء التعديل');
    } finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100" style={{ background: 'linear-gradient(135deg,#f0fdf4,#fafff7)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1e293b] flex items-center justify-center">
              <CalendarRange className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-[#1e293b]">تعديل مواعيد الرحلة</h3>
              <p className="text-xs text-gray-400">رحلة رقم #{booking.bookingNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {done ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <div className="w-14 h-14 rounded-full bg-[#fef9eb] flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-[#d4af37]" />
              </div>
              <p className="font-black text-slate-800">تم تعديل المواعيد بنجاح!</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-black text-gray-500 mb-1 block">تاريخ البداية</label>
                  <input type="date" value={start} onChange={e => setStart(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-gray-100 focus:border-[#1e293b] outline-none text-sm font-bold bg-gray-50" />
                </div>
                <div>
                  <label className="text-xs font-black text-gray-500 mb-1 block">تاريخ النهاية</label>
                  <input type="date" value={end} onChange={e => setEnd(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-gray-100 focus:border-[#1e293b] outline-none text-sm font-bold bg-gray-50" />
                </div>
              </div>
              {err && <p className="text-xs text-red-600 font-bold bg-red-50 px-3 py-2 rounded-xl border border-red-100">{err}</p>}
              <div className="flex gap-2 pt-1">
                <button onClick={handleSave} disabled={saving}
                  className="flex-1 py-3 rounded-2xl text-white font-black flex items-center justify-center gap-2 shadow hover:brightness-110 disabled:opacity-60 transition-all"
                  style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  {saving ? 'جاري الحفظ...' : 'حفظ التعديل'}
                </button>
                <button onClick={onClose} className="px-4 py-3 rounded-2xl border-2 border-gray-200 text-gray-600 font-bold hover:bg-gray-50 transition-colors">إلغاء</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Details Modal ────────────────────────────────────────────────────────────

function DetailsModal({ booking, onClose }: { booking: AdminBooking; onClose: () => void }) {
  const [detail, setDetail] = useState<AdminBooking | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<AdminBooking>(`/Bookings/${booking.bookingNumber}`)
      .then(r => setDetail(r.data))
      .catch(() => setDetail(booking))
      .finally(() => setLoading(false));
  }, [booking]);

  const d = detail ?? booking;
  const totals = d.bookingDetails?.reduce(
    (acc, bd) => ({
      adults:   acc.adults   + (bd.noOfAdults   ?? 0),
      children: acc.children + (bd.noOfChildren ?? 0),
      elderly:  acc.elderly  + (bd.noOfElderly  ?? 0),
    }),
    { adults: 0, children: 0, elderly: 0 }
  ) ?? { adults: 0, children: 0, elderly: 0 };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100" style={{ background: 'linear-gradient(135deg,#f0fdf4,#fafff7)' }}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#1e293b] flex items-center justify-center">
              <Eye className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-black text-[#1e293b]">تفاصيل الرحلة</h3>
              <p className="text-xs text-gray-400">رحلة رقم #{booking.bookingNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {loading ? (
            <div className="flex justify-center py-10"><Loader2 className="w-8 h-8 animate-spin text-[#1e293b]" /></div>
          ) : (
            <>
              {/* Pax breakdown */}
              <div className="grid grid-cols-3 gap-3">
                {([
                  { icon: Users,          label: 'بالغين',    val: totals.adults   },
                  { icon: Baby,           label: 'أطفال',     val: totals.children },
                  { icon: PersonStanding, label: 'كبار السن', val: totals.elderly  },
                ] as const).map(({ icon: Icon, label, val }) => (
                  <div key={label} className="flex flex-col items-center gap-2 bg-gray-50 rounded-2xl py-4 border border-gray-100">
                    <div className="w-9 h-9 rounded-xl bg-[#1e293b]/10 flex items-center justify-center">
                      <Icon className="w-4 h-4 text-[#1e293b]" />
                    </div>
                    <span className="text-2xl font-black text-gray-800">{val}</span>
                    <span className="text-[10px] font-bold text-gray-400">{label}</span>
                  </div>
                ))}
              </div>
              {/* Destination rows */}
              {d.bookingDetails && d.bookingDetails.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-black text-gray-400 uppercase tracking-wider">الوجهات المحجوزة</p>
                  {d.bookingDetails.map((bd, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-100">
                      <span className="text-sm font-bold text-gray-700">{bd.entityName || `وجهة #${bd.entityId}`}</span>
                      <span className="text-sm font-black text-[#1e293b]">{bd.priceAtBooking?.toLocaleString()} ر.س</span>
                    </div>
                  ))}
                </div>
              )}
              {/* Notes */}
              <div className="bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3">
                <div className="flex items-center gap-2 mb-1.5">
                  <FileText className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-xs font-black text-amber-700">طلب خاص من السائح</span>
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{d.notes || 'لا يوجد طلب خاص'}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Chat Modal ───────────────────────────────────────────────────────────────

const DAY_FMT = new Intl.DateTimeFormat('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const TIME_FMT = new Intl.DateTimeFormat('ar-SA', { hour: '2-digit', minute: '2-digit' });

function dayKey(iso: string) { return iso.slice(0, 10); }

function ChatModal({ booking, onClose }: { booking: AdminBooking; onClose: () => void }) {
  const [msgs, setMsgs]       = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr]         = useState<string | null>(null);
  const [roomId, setRoomId]   = useState<number>(0);
  const [text, setText]       = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true); setErr(null);

        const guideName = booking.guideName || booking.bookingDetails?.[0]?.guideName || "";

        // 1️⃣ الفحص الأول: إذا كان الحجز إدارياً صراحةً وليس له مرشد
        if (guideName === "منصة أبهى توب الإدارية" || guideName === "") {
          setLoading(false);
          setErr("هذا الحجز لا يتبع لمرشد سياحي محدد (حجز إداري).");
          return;
        }

        // 2️⃣ الفحص الثاني: بما أن المعرفات تأتي بـ 0، نرسل رقم الحجز (bookingNumber)
        const touristId = booking.userId;
        const fallbackId = booking.bookingNumber || 0;

        const res = await api.get(`/Bookings/find-room-id?touristId=${touristId}&guideUserId=${fallbackId}`);
        const roomId = res.data?.roomId;

        if (cancelled) return;
        if (!roomId) {
          setLoading(false);
          setErr("تعذر فتح الغرفة، يرجى مراجعة الإدارة.");
          return;
        }

        // تخزين الغرفة لإرسال الرسائل لاحقاً
        setRoomId(roomId);
        const historyRes = await api.get(`/Chat/history/${roomId}`);
        if (!cancelled) setMsgs(historyRes.data);
      } catch (err) {
        console.error("خطأ في فتح غرفة المحادثة:", err);
        if (!cancelled) setErr("حدث خطأ أثناء محاولة الاتصال بالسيرفر.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [booking]);

  useEffect(() => {
    const timer = setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
    return () => clearTimeout(timer);
  }, [msgs]);

  // Group by day
  const grouped = useMemo(() => {
    const map = new Map<string, ChatMessage[]>();
    msgs.forEach(m => {
      const k = dayKey(m.sentAt);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(m);
    });
    return Array.from(map.entries());
  }, [msgs]);

  const touristId = String(booking.userId);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || !roomId || sending) return;
    setSending(true);
    try {
      await chatService.sendMessage(roomId, body);
      const optimistic: ChatMessage = {
        id: Date.now(),
        roomId,
        senderId: String(booking.guideUserId),
        messageBody: body,
        sentAt: new Date().toISOString(),
      };
      setMsgs(prev => [...prev, optimistic]);
      setText('');
    } catch {
      // silent — message will reload on next open
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/40 flex items-center justify-center p-4" dir="rtl">
      <div className="flex flex-col bg-gray-50 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden" style={{ height: '80vh', maxHeight: 640 }}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-gray-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-[#1e293b] flex items-center justify-center">
              <MessageCircle className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-black text-gray-800 text-sm">محادثة مع {booking.userName}</p>
              <p className="text-[10px] text-gray-400">رحلة رقم #{booking.bookingNumber}</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
          {loading && (
            <div className="flex justify-center items-center h-full"><Loader2 className="w-8 h-8 animate-spin text-[#1e293b]" /></div>
          )}
          {!loading && err && (
            <div className="flex items-center gap-3 mx-2 my-4 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold">
              <AlertCircle className="w-5 h-5 shrink-0" />{err}
            </div>
          )}
          {!loading && !err && msgs.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-2 text-gray-400">
              <MessageCircle className="w-10 h-10 opacity-20" />
              <p className="text-sm font-bold">لا توجد رسائل بعد</p>
            </div>
          )}
          {!loading && !err && grouped.map(([day, dayMsgs]) => (
            <div key={day}>
              {/* Day divider */}
              <div className="flex items-center gap-3 my-3">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-[10px] font-bold text-gray-400 px-2 py-1 rounded-full bg-gray-200">
                  {DAY_FMT.format(new Date(day))}
                </span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
              {dayMsgs.map((msg, idx) => {
                // جلب الـ ID الخاص بالمرشد الحالي المسجل دخوله للمنصة
                const currentUserId = localStorage.getItem('userId') || '';
                // تعديل شرط المقارنة داخل الـ map الخاص بالرسائل:
                const isMe = String(msg.senderId) === String(currentUserId);

                return (
                  <div key={msg.id ?? idx} className={`flex w-full mb-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`flex flex-col max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                      {/* Chat Bubble */}
                      <div className={`border shadow-sm rounded-2xl px-4 py-2.5 ${
                        isMe
                          ? 'bg-white text-gray-800 border-gray-200 rounded-tr-none'
                          : 'bg-slate-200/70 text-slate-800 border-slate-300 rounded-tl-none'
                      }`}>
                        <p>{msg.messageBody}</p>
                      </div>
                      {/* Timestamp */}
                      <div className={`${isMe ? 'text-right' : 'text-left'} text-[11px] text-gray-400 mt-1 px-1`}>
                        {TIME_FMT.format(new Date(msg.sentAt))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Message input */}
        {!loading && !err && (
          <div className="shrink-0 px-3 py-3 bg-white border-t border-gray-100 flex items-center gap-2">
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="اكتب رسالة..."
              className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none focus:border-[#1e293b] bg-gray-50"
            />
            <button
              onClick={handleSend}
              disabled={!text.trim() || sending}
              className="w-10 h-10 rounded-full bg-[#1e293b] flex items-center justify-center text-white hover:brightness-110 disabled:opacity-40 transition-all shrink-0">
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Booking Card ─────────────────────────────────────────────────────────────

const WA_ICON = (
  <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.8-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.123.554 4.122 1.526 5.857L.057 23.882l6.216-1.432A11.955 11.955 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.006-1.371l-.36-.213-3.689.85.923-3.602-.234-.37A9.818 9.818 0 1112 21.818z"/></svg>
);

interface BookingCardProps {
  booking: AdminBooking;
  tab: TabId;
  onReschedule: (b: AdminBooking) => void;
  onConfirmComplete: (b: AdminBooking) => void;
  onViewDetails: (b: AdminBooking) => void;
  onViewChat: (b: AdminBooking) => void;
}

function BookingCard({
  booking: b,
  tab,
  onReschedule,
  onConfirmComplete,
  onViewDetails,
  onViewChat,
}: BookingCardProps) {
  const fmtDate = (dateString?: string) => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return dateString; 
      return date.toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) {
      return dateString;
    }
  };

  const cancelled     = tab === 'cancelled';
  const completed     = b.status === 'Completed';
  const isPendingPast = tab === 'past' && b.status !== 'Completed';
  const upcoming      = tab === 'upcoming';

  // Resolve the best available fields from the guide endpoint response
  const displayName    = b.touristName || b.userName || '—';
  const mainDate       = b.tourDate || b.startDate;
  const totalPeople    = b.totalPeople ?? (
    b.bookingDetails?.reduce((s, bd) => s + (bd.noOfAdults ?? 0) + (bd.noOfChildren ?? 0) + (bd.noOfElderly ?? 0), 0)
  );

  // ── Role check: read once at render time ──────────────────────────────────
  const userRole = (localStorage.getItem('userRole') || '').trim().toLowerCase();
  const isAdminOrEmployee = userRole === 'admin' || userRole === 'employee';

  return (
    <div className={`bg-white rounded-2xl border shadow-[0_4px_20px_rgb(0,0,0,0.05)] hover:shadow-[0_8px_30px_rgb(0,0,0,0.09)] transition-all duration-300 overflow-hidden flex flex-col ${cancelled ? 'border-red-200/70' : 'border-slate-200/60'}`}
      style={{ animation: 'fadeInUp 0.35s ease both' }}>

      {/* Header gradient */}
      <div className="bg-gradient-to-l from-[#1e293b]/10 to-[var(--luxury-gold)]/10 px-5 py-4 border-b border-gray-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[var(--luxury-gold)]" />
          <span className="font-bold text-gray-900 text-sm">حجز رقم: {b.bookingNumber}</span>
          <button onClick={() => onViewDetails(b)} title="عرض التفاصيل"
            className="p-1 ml-1 bg-white/60 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-gray-200">
            <Eye className="w-4 h-4 text-gray-500 hover:text-blue-600 transition-colors" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-xs font-bold px-2.5 py-1 rounded-full border ${
            completed  ? 'bg-[#fef9eb] text-slate-800 border-slate-200' :
            cancelled  ? 'bg-red-100 text-red-700 border-red-200' :
            upcoming   ? 'bg-blue-100 text-blue-700 border-blue-200' :
                         'bg-orange-100 text-orange-700 border-orange-200'
          }`}>
            {completed ? 'مكتمل' : cancelled ? 'ملغي' : upcoming ? 'حجز قادم' : 'مُعلق'}
          </span>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 flex-1 flex flex-col gap-3" dir="rtl">

        {/* ─ Tourist info row ─ */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-[#1e293b]/8 flex items-center justify-center border border-[#1e293b]/15 shrink-0"
               style={{ backgroundColor: 'rgba(45,80,22,0.08)' }}>
            <User className="w-4 h-4 text-[#1e293b]"/>
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-[10px] font-bold text-gray-400">اسم السائح المشترك</span>
            <span className="text-sm font-bold text-gray-800 truncate">{displayName}</span>
          </div>
        </div>

        {/* ─ Tour title ─ */}
        {b.destinationTitle && (
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[var(--luxury-gold)]/10 flex items-center justify-center border border-[var(--luxury-gold)]/20 shrink-0">
              <MapPin className="w-4 h-4 text-[var(--luxury-gold)]"/>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-bold text-[var(--luxury-gold)]/70">اسم الجولة المحجوزة</span>
              <span className="text-sm font-bold text-gray-800 truncate">{b.destinationTitle}</span>
            </div>
          </div>
        )}

        {/* ─ Tour date + people count ─ */}
        <div className="grid grid-cols-2 gap-3">
          {/* Tour date */}
          <div className="bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-100">
            <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider flex items-center gap-1 mb-0.5">
              <Calendar className="w-3 h-3" /> تاريخ الرحلة
            </span>
            <span className="text-sm font-bold text-gray-800 block">{fmtDate(mainDate)}</span>
          </div>

          {/* Number of people */}
          <div className="bg-gray-50 rounded-xl px-3 py-2.5 border border-gray-100">
            <span className="text-[9px] font-black text-gray-400 uppercase tracking-wider flex items-center gap-1 mb-0.5">
              <Users className="w-3 h-3" /> عدد الأفراد
            </span>
            <span className="text-sm font-bold text-gray-800 block">
              {totalPeople != null && totalPeople > 0 ? `${totalPeople} أفراد` : '—'}
            </span>
          </div>
        </div>

        {/* ─ Total amount ─ */}
        <div className="flex items-center justify-between rounded-xl bg-gradient-to-l from-[#1e293b]/5 to-[var(--luxury-gold)]/5 border border-[var(--luxury-gold)]/20 px-4 py-2.5">
          <span className="text-[10px] font-black text-gray-500 uppercase tracking-wider flex items-center gap-1">
            <CreditCard className="w-3.5 h-3.5 text-[var(--luxury-gold)]" /> المبلغ المحصل
          </span>
          <span className="text-base font-black text-[#1e293b]">
            {b.totalAmount != null ? `${b.totalAmount.toLocaleString('ar-SA')} ر.س` : '—'}
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="px-5 pb-5 pt-2 flex flex-col gap-2">
        {upcoming && (
          <button onClick={() => onReschedule(b)}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl font-bold text-sm text-white hover:brightness-110 active:scale-95 transition-all"
            style={{ background: 'linear-gradient(135deg,#1e293b,#0f172a)' }}>
            <CalendarRange className="w-4 h-4"/> تعديل المواعيد
          </button>
        )}
        {isPendingPast && isAdminOrEmployee && (
          <button onClick={() => onConfirmComplete(b)}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl bg-[#1e293b] text-white font-bold text-sm hover:brightness-110 transition-all">
            <CheckCircle2 className="w-4 h-4"/> تأكيد إتمام الرحلة
          </button>
        )}
        <button onClick={() => onViewChat(b)}
          className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl border-2 border-[#1e293b] text-[#1e293b] font-bold text-sm hover:bg-[#1e293b] hover:text-white transition-all">
          <MessageCircle className="w-4 h-4"/> مشاهدة المحادثة
        </button>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

type PastSubTab = 'confirmed' | 'pending';

export default function GuideBookings() {
  const [bookings, setBookings]   = useState<AdminBooking[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('upcoming');
  const [pastSub, setPastSub]     = useState<PastSubTab>('confirmed');

  // Filters
  const [search, setSearch]     = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate]     = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get('/Bookings?pageSize=100');
      const allBookings = response.data.data || response.data;
      setBookings(allBookings);
    } catch (e: any) {
      setError('تعذّر تحميل الحجوزات. يرجى المحاولة مجدداً.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  // ── Filtered list ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return bookings.filter(b => {
      // Tab filter
      if (activeTab === 'upcoming'  && !isUpcoming(b))   return false;
      if (activeTab === 'ongoing'   && !isOngoing(b))    return false;
      if (activeTab === 'past'      && !isPast(b))       return false;
      if (activeTab === 'cancelled' && !isCancelled(b))  return false;

      // Past sub-tab
      if (activeTab === 'past') {
        if (pastSub === 'confirmed' && b.status !== 'Completed') return false;
        if (pastSub === 'pending'   && b.status === 'Completed') return false;
      }

      // Search (tourist name OR destination title OR phone)
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchName    = b.userName?.toLowerCase().includes(q)
                          || b.touristName?.toLowerCase().includes(q);
        const displayTitle = b.bookingType === 'AbroadDestination' ? 'رحلة خارجية' : b.destinationTitle;
        const matchTitle   = displayTitle?.toLowerCase().includes(q);
        const matchPhone   = b.userPhoneNumber?.includes(q) || b.touristPhone?.includes(q);
        if (!matchName && !matchTitle && !matchPhone) return false;
      }

      // Date range — check tourDate first, fall back to startDate
      const bookingDate = b.tourDate || b.startDate;
      if (fromDate) {
        const from = new Date(fromDate);
        from.setHours(0, 0, 0, 0);
        if (bookingDate && new Date(bookingDate) < from) return false;
      }
      if (toDate) {
        const to = new Date(toDate);
        to.setHours(23, 59, 59, 999);
        if (bookingDate && new Date(bookingDate) > to) return false;
      }

      return true;
    });
  }, [bookings, activeTab, pastSub, search, fromDate, toDate]);

  // ── Tab counts ─────────────────────────────────────────────────────────────
  const counts: Record<TabId, number> = useMemo(() => ({
    upcoming:  bookings.filter(isUpcoming).length,
    ongoing:   bookings.filter(isOngoing).length,
    past:      bookings.filter(isPast).length,
    cancelled: bookings.filter(isCancelled).length,
  }), [bookings]);

  // ── Modal state ────────────────────────────────────────────────────────────
  const [rescheduleTarget, setRescheduleTarget] = useState<AdminBooking | null>(null);
  const [detailTarget,     setDetailTarget]     = useState<AdminBooking | null>(null);
  const [chatTarget,       setChatTarget]       = useState<AdminBooking | null>(null);
  const [toast,            setToast]            = useState<string | null>(null);

  const handleReschedule      = useCallback((b: AdminBooking) => setRescheduleTarget(b), []);
  const handleConfirmComplete = useCallback(async (b: AdminBooking) => {
    try {
      await api.patch(`/Bookings/${b.bookingNumber}/complete`);
      setToast('✅ تم تأكيد إتمام الرحلة بنجاح!');
      await load();
    } catch {
      setToast('❌ تعذّر تأكيد الإتمام. يرجى المحاولة مجدداً.');
    }
  }, []);
  const handleViewDetails = useCallback((b: AdminBooking) => setDetailTarget(b), []);
  const handleViewChat    = useCallback((b: AdminBooking) => setChatTarget(b), []);

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50 p-6 space-y-5">

      {/* Search & date bar */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_12px_rgb(0,0,0,0.04)] p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="بحث باسم السائح أو الوجهة..."
              className="w-full pr-9 pl-4 py-2.5 rounded-xl border border-slate-200/80 outline-none focus:border-[#1e293b] focus:ring-2 focus:ring-[#1e293b]/10 text-sm bg-slate-50 transition-all" />
          </div>
          <div className="relative">
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
              className="pr-9 pl-3 py-2.5 rounded-xl border border-slate-200/80 outline-none focus:border-[#1e293b] text-sm bg-slate-50 transition-all" />
          </div>
          <div className="relative">
            <Calendar className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
              className="pr-9 pl-3 py-2.5 rounded-xl border border-slate-200/80 outline-none focus:border-[#1e293b] text-sm bg-slate-50 transition-all" />
          </div>
          {(search || fromDate || toDate) && (
            <button onClick={() => { setSearch(''); setFromDate(''); setToDate(''); }}
              className="px-4 py-2.5 rounded-xl border border-red-100 text-red-400 text-sm font-bold hover:bg-red-50 transition-colors">
              مسح
            </button>
          )}
        </div>
      </div>

      {/* 4-column tab bar */}
      <div className="grid grid-cols-4 gap-4">
        {TABS.map(tab => {
          const active = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-1.5 py-5 rounded-2xl text-sm font-bold transition-all border ${
                active
                  ? 'bg-[#1e293b] text-white border-[#1e293b] shadow-[0_8px_24px_rgb(45,80,22,0.25)]'
                  : 'bg-white text-gray-500 border-slate-200/60 hover:border-[#1e293b]/40 hover:text-[#1e293b] shadow-[0_2px_8px_rgb(0,0,0,0.04)]'
              }`}>
              <div className="flex items-center gap-2 text-inherit">{tab.icon}{tab.label}</div>
              <span className={`text-2xl font-black leading-none ${active ? 'text-white' : 'text-gray-800'}`}>{counts[tab.id]}</span>
            </button>
          );
        })}
      </div>

      {/* Past sub-tab */}
      {activeTab === 'past' && (
        <div className="flex flex-wrap items-center gap-3 bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_8px_rgb(0,0,0,0.04)] px-5 py-3.5">
          <span className="text-xs font-bold text-gray-400 shrink-0">تصنيف الحجوزات السابقة:</span>
          <div className="flex gap-2">
            <button onClick={() => setPastSub('confirmed')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border-2 ${
                pastSub === 'confirmed'
                  ? 'border-[#1e293b] text-[#1e293b] bg-[#1e293b]/5'
                  : 'border-slate-200 text-gray-400 hover:border-gray-300'
              }`}>
              تم التأكيد من السائح
              <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600 font-bold">
                {bookings.filter(b => isPast(b) && b.status === 'Completed').length}
              </span>
            </button>
            <button onClick={() => setPastSub('pending')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all border-2 ${
                pastSub === 'pending'
                  ? 'border-orange-300 text-orange-500 bg-orange-50'
                  : 'border-slate-200 text-gray-400 hover:border-gray-300'
              }`}>
              لم يتم التأكيد من السائح
              <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600 font-bold">
                {bookings.filter(b => isPast(b) && b.status !== 'Completed').length}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* ── Content Area ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#1e293b]" />
          <p className="text-gray-400 font-bold text-sm">جاري تحميل الحجوزات...</p>
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 px-6 py-5 rounded-2xl bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <p className="font-bold flex-1">{error}</p>
          <button onClick={load} className="text-sm underline font-bold">إعادة المحاولة</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-4 bg-white rounded-3xl border-2 border-dashed border-gray-200">
          <div className="w-16 h-16 rounded-full bg-[#1e293b]/5 flex items-center justify-center">
            <CalendarDays className="w-8 h-8 text-[#1e293b]/30" />
          </div>
          <p className="text-lg font-black text-gray-500">لا توجد حجوزات في هذه الفئة</p>
          <p className="text-sm text-gray-400">
            {search || fromDate || toDate
              ? 'جرّب تعديل معايير البحث أو الفلتر'
              : 'ستظهر هنا حجوزاتك عند وصولها'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filtered.map(b => (
            <BookingCard
              key={b.bookingNumber}
              booking={b}
              tab={activeTab}
              onReschedule={handleReschedule}
              onConfirmComplete={handleConfirmComplete}
              onViewDetails={handleViewDetails}
              onViewChat={handleViewChat}
            />
          ))}
        </div>
      )}

      {/* ── Modals ── */}
      {rescheduleTarget && (
        <RescheduleModal
          booking={rescheduleTarget}
          onClose={() => setRescheduleTarget(null)}
          onSuccess={() => { load(); setToast('✅ تم تحديث المواعيد بنجاح!'); }}
        />
      )}
      {detailTarget && (
        <DetailsModal booking={detailTarget} onClose={() => setDetailTarget(null)} />
      )}
      {chatTarget && (
        <ChatModal booking={chatTarget} onClose={() => setChatTarget(null)} />
      )}
      {toast && (
        <Toast msg={toast} onDone={() => setToast(null)} />
      )}

      <style>{`
        @keyframes fade-in { from { opacity:0; transform:translateY(-8px); } to { opacity:1; transform:translateY(0); } }
        .animate-fade-in { animation: fade-in 0.25s ease both; }
      `}</style>
    </div>
  );
}
