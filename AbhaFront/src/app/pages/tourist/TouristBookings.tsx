import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Loader2, Search, Calendar, MessageCircle, CheckCircle2,
  Clock, XCircle, AlertCircle, MapPin, Tent, User, Hash,
  Send, X, RefreshCw, MoreVertical, Star, Award,
  CalendarDays, Sparkles,
} from 'lucide-react';
import {
  getAllBookings, AdminBooking, findChatRoomId,
} from '../../services/bookingService';
import { chatService, ChatMessage } from '../../services/chatService';
import api from '../../services/api';
import { useLanguage } from '../../context/LanguageContext';
import { Header } from '../../components/Header';
import { Footer } from '../../components/Footer';

// ─── Types ────────────────────────────────────────────────────────────────────

type TabId = 'upcoming' | 'ongoing' | 'past' | 'pending';

// ─── Helpers ──────────────────────────────────────────────────────────────────

const NOW = () => new Date();

const fmtDate = (d: string | null | undefined) => {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('ar-SA', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
};

const isDestination = (b: AdminBooking) =>
  b.bookingDetails?.[0]?.entityType === 'Destination';

const isCancelled = (b: AdminBooking) => 
  b.status?.toLowerCase() === "cancelled" || (b as any).Status?.toLowerCase() === "cancelled";

const isCompleted = (b: AdminBooking) => 
  b.status?.toLowerCase() === "completed" || (b as any).Status?.toLowerCase() === "completed";

const isConfirmed = (b: AdminBooking) => 
  b.status?.toLowerCase() === "confirmed" || (b as any).Status?.toLowerCase() === "confirmed";

const isUpcoming = (b: AdminBooking) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const start = new Date(b.startDate || (b as any).StartDate); start.setHours(0,0,0,0);
  return start > today && isConfirmed(b);
};

const isOngoing = (b: AdminBooking) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const start = new Date(b.startDate || (b as any).StartDate); start.setHours(0,0,0,0);
  const end = new Date(b.endDate || (b as any).EndDate); end.setHours(0,0,0,0);
  return today >= start && today <= end && isConfirmed(b);
};

const isPast = (b: AdminBooking) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const end = new Date(b.endDate || (b as any).EndDate); end.setHours(0,0,0,0);
  return (today > end || isCompleted(b)) && !isCancelled(b);
};

const isPending = (b: AdminBooking) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = new Date(b.startDate || (b as any).StartDate);
  start.setHours(0, 0, 0, 0);
  
  const isP = b.status?.toLowerCase() === "pending" || (b as any).Status?.toLowerCase() === "pending";
  return start >= today && isP && !isCancelled(b);
};

// ─── Status helpers ───────────────────────────────────────────────────────────

function statusLabel(b: AdminBooking, isRTL = true) {
  if (b.status === 'Completed') return isRTL ? 'مكتمل' : 'Completed';
  if (b.status === 'Cancelled') return isRTL ? 'ملغي' : 'Cancelled';
  if (b.status === 'Confirmed') return isRTL ? 'مؤكد' : 'Confirmed';
  return isRTL ? 'معلق' : 'Pending';
}

function statusClass(b: AdminBooking) {
  if (b.status === 'Completed') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  if (b.status === 'Cancelled') return 'bg-red-100 text-red-700 border-red-200';
  if (b.status === 'Confirmed') return 'bg-blue-100 text-blue-700 border-blue-200';
  return 'bg-amber-100 text-amber-700 border-amber-200';
}

// ─── Toast ────────────────────────────────────────────────────────────────────

function Toast({
  msg, type, onDone,
}: { msg: string; type: 'success' | 'error'; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className={`fixed top-6 left-1/2 -translate-x-1/2 z-[300] flex items-center gap-3 px-5 py-3.5
        rounded-2xl text-white text-sm font-bold shadow-2xl
        ${type === 'success' ? 'bg-emerald-700' : 'bg-red-600'}`}
      style={{ animation: 'slideDown .28s cubic-bezier(.34,1.56,.64,1) both' }}
    >
      {type === 'success'
        ? <CheckCircle2 className="w-4 h-4 shrink-0" />
        : <AlertCircle className="w-4 h-4 shrink-0" />}
      {msg}
    </div>
  );
}

// ─── Confirm Dialog ───────────────────────────────────────────────────────────

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel: string;
  confirmClass?: string;
  icon: React.ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

function ConfirmDialog({
  title, message, confirmLabel, confirmClass, icon,
  onConfirm, onCancel, loading,
}: ConfirmDialogProps) {
  return (
    <div className="fixed inset-0 z-[200] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden"
        style={{ animation: 'scaleIn .25s cubic-bezier(.34,1.56,.64,1) both' }}
      >
        {/* Header strip */}
        <div className="h-1.5 w-full bg-gradient-to-l from-[var(--nature-green)] to-[var(--luxury-gold)]" />

        <div className="p-7 flex flex-col items-center gap-5 text-center">
          {/* Icon bubble */}
          <div className="w-16 h-16 rounded-full bg-gray-50 border-4 border-gray-100 flex items-center justify-center shadow-inner">
            {icon}
          </div>

          <div>
            <h3 className="text-lg font-black text-gray-800 mb-2">{title}</h3>
            <p className="text-sm text-gray-500 leading-relaxed">{message}</p>
          </div>

          <div className="flex gap-3 w-full pt-1">
            <button
              onClick={onCancel}
              disabled={loading}
              className="flex-1 py-3 rounded-2xl border-2 border-slate-200 text-gray-500 font-bold text-sm
                hover:bg-slate-50 transition-all disabled:opacity-50"
            >
              تراجع
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={`flex-1 py-3 rounded-2xl text-white font-black text-sm flex items-center
                justify-center gap-2 shadow-lg transition-all active:scale-95 disabled:opacity-60
                ${confirmClass ?? 'bg-[var(--nature-green)] hover:brightness-110'}`}
            >
              {loading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Star Rating Widget ───────────────────────────────────────────────────────

function StarRating({
  value, onChange, size = 'md',
}: { value: number; onChange: (v: number) => void; size?: 'sm' | 'md' }) {
  const [hovered, setHovered] = useState(0);
  const sz = size === 'sm' ? 'w-7 h-7' : 'w-9 h-9';
  return (
    <div className="flex items-center gap-1" onMouseLeave={() => setHovered(0)}>
      {[1, 2, 3, 4, 5].map(s => (
        <button
          key={s}
          type="button"
          onMouseEnter={() => setHovered(s)}
          onClick={() => onChange(s)}
          className="transition-transform hover:scale-115 active:scale-95 focus:outline-none"
        >
          <Star
            className={`${sz} transition-colors duration-150`}
            fill={(hovered || value) >= s ? '#d4af37' : 'none'}
            stroke={(hovered || value) >= s ? '#d4af37' : '#cbd5e1'}
            strokeWidth={1.5}
          />
        </button>
      ))}
    </div>
  );
}

// ─── Review Modal ─────────────────────────────────────────────────────────────

interface ReviewModalProps {
  /** Controls modal visibility */
  isOpen: boolean;
  /** Booking number — sent directly in the POST /Reviews payload */
  bookingNumber: number;
  /** Whether this booking has a dedicated tour guide to rate */
  hasGuide: boolean;
  /** Guide name to display inside the modal header */
  guideName?: string;
  onClose: () => void;
  /**
   * Called by the modal when the tourist hits Submit.
   * The parent executes the POST /Reviews API call and re-throws on failure
   * so the modal can show an inline error.
   */
  onSubmit: (rate: number, guideRate: number | null, reviewText: string) => Promise<void>;
}

function ReviewModal({ isOpen, bookingNumber, hasGuide, guideName, onClose, onSubmit }: ReviewModalProps) {
  const { isRTL } = useLanguage();

  // Form fields matching backend payload
  const [rate,      setRate]      = useState(0);   // Overall trip rating
  const [guideRate, setGuideRate] = useState(0);   // Guide performance rating
  const [reviewText, setReviewText] = useState(''); // Written feedback

  const [saving, setSaving] = useState(false);
  const [done,   setDone]   = useState(false);
  const [err,    setErr]    = useState<string | null>(null);

  // Rating label maps
  const ratingLabels: Record<number, { ar: string; en: string }> = {
    1: { ar: 'سيئ',       en: 'Poor'      },
    2: { ar: 'مقبول',    en: 'Fair'      },
    3: { ar: 'جيد',       en: 'Good'      },
    4: { ar: 'جيد جداً', en: 'Very Good' },
    5: { ar: 'ممتاز',    en: 'Excellent' },
  };

  const lbl = (r: number) => r > 0 ? (isRTL ? ratingLabels[r].ar : ratingLabels[r].en) : '';

  const handleSubmit = async () => {
    if (rate === 0) {
      setErr(isRTL ? 'يرجى اختيار تقييم الرحلة الإجمالي' : 'Please rate the overall trip first');
      return;
    }
    if (hasGuide && guideRate === 0) {
      setErr(isRTL ? 'يرجى اختيار تقييم أداء المرشد' : 'Please rate the tour guide');
      return;
    }
    setErr(null);
    setSaving(true);
    try {
      // Delegate the actual API call to the parent — keeps the modal pure UI
      await onSubmit(rate, hasGuide ? guideRate : null, reviewText.trim());
      setDone(true);
      // Auto-close after the success animation plays
      setTimeout(() => onClose(), 2000);
    } catch (e: any) {
      const msg = e?.response?.data?.message
        ?? (isRTL ? 'تعذّر إرسال التقييم. حاول مجدداً.' : 'Failed to submit review. Please try again.');
      setErr(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
        style={{ animation: 'scaleIn .3s cubic-bezier(.34,1.56,.64,1) both' }}
      >
        {/* ── Gradient Header ── */}
        <div
          className="px-6 py-5 text-white relative overflow-hidden"
          style={{ background: 'linear-gradient(135deg,#2d5016 0%,#1a4d2e 60%,#0f3320 100%)' }}
        >
          {/* Decorative circles */}
          <div className="absolute -top-8 -left-8 w-28 h-28 rounded-full bg-white/5" />
          <div className="absolute -bottom-6 -right-6 w-20 h-20 rounded-full bg-white/5" />
          <div className="absolute top-2 right-16 w-10 h-10 rounded-full bg-[var(--luxury-gold)]/15" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center shadow-inner">
                <Sparkles className="w-5 h-5 text-[var(--luxury-gold)]" />
              </div>
              <div>
                <p className="font-black text-base leading-tight">
                  {isRTL ? 'شاركنا رأيك في المغامرة! 🌟' : 'Share your adventure feedback! 🌟'}
                </p>
                <p className="text-xs text-white/65 mt-0.5">
                  {isRTL ? 'حجز رقم #' : 'Booking #'}{bookingNumber}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ── Body ── */}
        <div className="p-6">
          {done ? (
            /* ── Success State ── */
            <div className="flex flex-col items-center gap-5 py-6 text-center">
              <div
                className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center"
                style={{ animation: 'scaleIn .4s cubic-bezier(.34,1.56,.64,1) both' }}
              >
                <CheckCircle2 className="w-10 h-10 text-emerald-600" />
              </div>
              <div>
                <p className="font-black text-emerald-700 text-xl mb-2">
                  {isRTL ? 'شكراً لتقييمك! 🎉' : 'Thank you for your feedback! 🎉'}
                </p>
                <p className="text-sm text-gray-500 leading-relaxed max-w-xs mx-auto">
                  {isRTL
                    ? 'تقييمك يساعد المسافرين الآخرين في اختيار أفضل تجربة سياحية'
                    : 'Your review helps other travelers choose the best experience'}
                </p>
              </div>
              {/* Mini star summary */}
              <div className="flex items-center gap-6 bg-slate-50 rounded-2xl px-6 py-3 border border-slate-100 w-full">
                <div className="text-center">
                  <p className="text-[10px] font-bold text-gray-400">{isRTL ? 'الرحلة' : 'Trip'}</p>
                  <div className="flex items-center gap-0.5 justify-center mt-1">
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} className="w-4 h-4" fill={rate >= s ? '#d4af37' : 'none'} stroke={rate >= s ? '#d4af37' : '#e2e8f0'} strokeWidth={1.5} />
                    ))}
                  </div>
                </div>
                <div className="w-px h-8 bg-slate-200" />
                <div className="text-center">
                  <p className="text-[10px] font-bold text-gray-400">{isRTL ? 'المرشد' : 'Guide'}</p>
                  <div className="flex items-center gap-0.5 justify-center mt-1">
                    {[1,2,3,4,5].map(s => (
                      <Star key={s} className="w-4 h-4" fill={guideRate >= s ? '#d4af37' : 'none'} stroke={guideRate >= s ? '#d4af37' : '#e2e8f0'} strokeWidth={1.5} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-5">

              {/* ── Guide info row ── */}
              <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-100">
                <div className="w-9 h-9 rounded-xl bg-[var(--nature-green)]/10 border border-[var(--nature-green)]/15 flex items-center justify-center shrink-0">
                  <User className="w-4 h-4 text-[var(--nature-green)]" />
                </div>
                <div>
                  <p className="text-[10px] font-bold text-gray-400">
                    {isRTL ? 'المرشد السياحي' : 'Tour Guide'}
                  </p>
                  <p className="font-black text-gray-800 text-sm">
                    {guideName || (isRTL ? 'المرشد' : 'Guide')}
                  </p>
                </div>
              </div>

              {/* ── Rating Row 1: Overall Trip ── */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-xl bg-[var(--luxury-gold)]/15 flex items-center justify-center">
                      <MapPin className="w-3.5 h-3.5 text-[var(--luxury-gold)]" />
                    </div>
                    <p className="text-xs font-black text-gray-700">
                      {isRTL ? 'تقييم الرحلة الإجمالي' : 'Overall Trip Rating'}
                    </p>
                  </div>
                  {rate > 0 && (
                    <span className="text-xs font-bold text-[var(--luxury-gold)] bg-[var(--luxury-gold)]/10 px-2.5 py-1 rounded-full">
                      {lbl(rate)}
                    </span>
                  )}
                </div>
                <div className={`flex ${isRTL ? 'justify-end' : 'justify-start'}`}>
                  <StarRating value={rate} onChange={setRate} />
                </div>
              </div>

              {/* ── Rating Row 2: Guide (conditional) ── */}
              {hasGuide && (
                <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-xl bg-[var(--nature-green)]/10 flex items-center justify-center">
                        <Award className="w-3.5 h-3.5 text-[var(--nature-green)]" />
                      </div>
                      <p className="text-xs font-black text-gray-700">
                        {isRTL ? 'تقييم أداء المرشد السياحي' : 'Tour Guide Rating'}
                      </p>
                    </div>
                    {guideRate > 0 && (
                      <span className="text-xs font-bold text-[var(--nature-green)] bg-[var(--nature-green)]/10 px-2.5 py-1 rounded-full">
                        {lbl(guideRate)}
                      </span>
                    )}
                  </div>
                  <div className={`flex ${isRTL ? 'justify-end' : 'justify-start'}`}>
                    <StarRating value={guideRate} onChange={setGuideRate} />
                  </div>
                </div>
              )}

              {/* ── Written Feedback ── */}
              <div>
                <label className="text-xs font-black text-gray-500 mb-2 block">
                  {isRTL ? 'تعليقك المكتوب (اختياري)' : 'Written Feedback (optional)'}
                </label>
                <textarea
                  value={reviewText}
                  onChange={e => setReviewText(e.target.value)}
                  placeholder={isRTL
                    ? 'اكتب تجربتك وملحوظاتك هنا...'
                    : 'Write your experience and notes here...'}
                  rows={3}
                  maxLength={500}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200
                    focus:border-[var(--nature-green)] outline-none text-sm resize-none
                    bg-white transition-all leading-relaxed"
                />
                <p className={`text-[10px] text-gray-400 mt-1 ${isRTL ? 'text-left' : 'text-right'}`}>
                  {reviewText.length}/500
                </p>
              </div>

              {/* ── Error ── */}
              {err && (
                <div className="flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-red-50 border border-red-200">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  <p className="text-xs font-bold text-red-600 leading-relaxed">{err}</p>
                </div>
              )}

              {/* ── Actions ── */}
              <div className="flex gap-2.5 pt-1">
                <button
                  onClick={onClose}
                  disabled={saving}
                  className="px-5 py-3 rounded-2xl border-2 border-slate-200 text-gray-500
                    font-bold text-sm hover:bg-slate-50 transition-all disabled:opacity-50"
                >
                  {isRTL ? 'تخطي' : 'Skip'}
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={saving}
                  className="flex-1 py-3 rounded-2xl text-white font-black text-sm
                    flex items-center justify-center gap-2 shadow-lg
                    active:scale-95 transition-all disabled:opacity-60"
                  style={{ background: 'linear-gradient(135deg,#2d5016,#1a4d2e)' }}
                >
                  {saving
                    ? <Loader2 className="w-4 h-4 animate-spin" />
                    : <Star className="w-4 h-4" fill="white" strokeWidth={0} />}
                  {saving
                    ? (isRTL ? 'جاري الإرسال...' : 'Submitting...')
                    : (isRTL ? 'إرسال التقييم' : 'Submit Feedback')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Chat Modal ───────────────────────────────────────────────────────────────

const DAY_FMT  = new Intl.DateTimeFormat('ar-SA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
const TIME_FMT = new Intl.DateTimeFormat('ar-SA', { hour: '2-digit', minute: '2-digit' });

function ChatModal({ booking, onClose }: { booking: AdminBooking; onClose: () => void }) {
  const [msgs, setMsgs]       = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr]         = useState<string | null>(null);
  const [roomId, setRoomId]   = useState(0);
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
    const t = setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    return () => clearTimeout(t);
  }, [msgs]);

  const grouped = useMemo(() => {
    const map = new Map<string, ChatMessage[]>();
    msgs.forEach(m => {
      const k = m.sentAt.slice(0, 10);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(m);
    });
    return Array.from(map.entries());
  }, [msgs]);

  const handleSend = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      await chatService.sendMessage(roomId, body);
      const opt: ChatMessage = {
        id: Date.now(), roomId,
        senderId: String(booking.userId),
        messageBody: body, sentAt: new Date().toISOString(),
      };
      setMsgs(prev => [...prev, opt]);
      setText('');
    } catch { /* silent */ }
    finally { setSending(false); }
  };

  return (
    <div className="fixed inset-0 z-[150] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" dir="rtl">
      <div
        className="flex flex-col bg-slate-50 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
        style={{ height: '82vh', maxHeight: 660, animation: 'scaleIn .28s cubic-bezier(.34,1.56,.64,1) both' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-white border-b border-slate-200/60 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[var(--nature-green)] flex items-center justify-center shadow-md">
              <MessageCircle className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-black text-gray-800 text-sm">
                محادثة مع {booking.guideName || 'المرشد'}
              </p>
              <p className="text-[10px] text-gray-400">حجز رقم #{booking.bookingNumber}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
          {loading && (
            <div className="flex justify-center items-center h-full">
              <Loader2 className="w-8 h-8 animate-spin text-[var(--nature-green)]" />
            </div>
          )}
          {!loading && err && (
            <div className="flex items-center gap-3 mx-2 my-4 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold">
              <AlertCircle className="w-5 h-5 shrink-0" />{err}
            </div>
          )}
          {!loading && !err && msgs.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full gap-3 text-gray-400">
              <MessageCircle className="w-12 h-12 opacity-15" />
              <p className="text-sm font-bold">لا توجد رسائل بعد</p>
              <p className="text-xs text-gray-400">ابدأ المحادثة مع مرشدك</p>
            </div>
          )}
          {!loading && !err && grouped.map(([day, dayMsgs]) => (
            <div key={day}>
              <div className="flex items-center gap-3 my-3">
                <div className="flex-1 h-px bg-gray-200" />
                <span className="text-[10px] font-bold text-gray-400 px-2 py-1 rounded-full bg-gray-100">
                  {DAY_FMT.format(new Date(day))}
                </span>
                <div className="flex-1 h-px bg-gray-200" />
              </div>
              {dayMsgs.map((msg, idx) => {
                const isMe = String(msg.senderId) === String(booking.userId);
                return (
                  <div key={msg.id ?? idx} className={`flex w-full mb-4 ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`flex flex-col max-w-[72%] ${isMe ? 'items-end' : 'items-start'}`}>
                      <div className={`shadow-sm rounded-2xl px-4 py-2.5 text-sm ${
                        isMe
                          ? 'bg-[var(--nature-green)] text-white rounded-tr-none'
                          : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                      }`}>
                        <p>{msg.messageBody}</p>
                      </div>
                      <div className={`text-[11px] text-gray-400 mt-1 px-1 ${isMe ? 'text-right' : 'text-left'}`}>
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

        {/* Input */}
        {!loading && !err && (
          <div className="shrink-0 px-3 py-3 bg-white border-t border-gray-100 flex items-center gap-2">
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
              placeholder="اكتب رسالة..."
              className="flex-1 px-4 py-2.5 rounded-2xl border border-gray-200 text-sm outline-none
                focus:border-[var(--nature-green)] bg-gray-50 transition-all"
            />
            <button
              onClick={handleSend}
              disabled={!text.trim() || sending}
              className="w-10 h-10 rounded-full bg-[var(--nature-green)] flex items-center justify-center
                text-white hover:brightness-110 disabled:opacity-40 transition-all shrink-0"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Three-Dots Menu ──────────────────────────────────────────────────────────

interface DotsMenuProps {
  booking: AdminBooking;
  tab: TabId;
  onCancel: () => void;
}

function DotsMenu({ booking, tab, onCancel }: DotsMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // Show cancel option on upcoming (Confirmed)
  const canCancel = tab === 'upcoming';
  if (!canCancel) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-7 h-7 rounded-xl flex items-center justify-center text-gray-400
          hover:bg-gray-100 hover:text-gray-600 transition-all"
        title="خيارات"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {open && (
        <div
          className="absolute top-full left-0 mt-1.5 z-50 bg-white border border-slate-200/80
            rounded-2xl shadow-xl py-1.5 min-w-[160px]"
          style={{ animation: 'fadeInDown .18s ease both' }}
        >
          <button
            onClick={() => { setOpen(false); onCancel(); }}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm font-bold text-red-500
              hover:bg-red-50 transition-colors text-right"
          >
            <XCircle className="w-4 h-4 shrink-0" />
            إلغاء الحجز
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Booking Card ─────────────────────────────────────────────────────────────

interface BookingCardProps {
  b: AdminBooking;
  tab: TabId;
  onCancel: (b: AdminBooking) => void;
  onComplete: (b: AdminBooking) => void;
  onChat: (b: AdminBooking) => void;
  isRTL: boolean;
}

function BookingCard({ b, tab, onCancel, onComplete, onChat, isRTL }: BookingCardProps) {
  const dest      = isDestination(b);
  const done      = b.status === 'Completed';
  const cancelled = b.status === 'Cancelled';
  const isPendingStatus = b.status === 'Pending';

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const end = new Date(b.endDate || (b as any).EndDate);
  end.setHours(0, 0, 0, 0);
  const isConfirmedOrCompleted = b.status?.toLowerCase() === 'confirmed' || b.status?.toLowerCase() === 'completed';

  // Show "complete" button: only in Past tab, strictly past end date, confirmed or completed, and not cancelled.
  const showCompleteBtn = dest && tab === 'past' && today > end && isConfirmedOrCompleted && !cancelled;

  // Card border accent
  const borderColor = cancelled
    ? 'border-red-200/70'
    : done
    ? 'border-emerald-200/70'
    : isPendingStatus
    ? 'border-amber-200/60'
    : 'border-slate-200/60';

  return (
    <div
      className={`bg-white rounded-2xl border ${borderColor} shadow-[0_4px_20px_rgb(0,0,0,0.05)]
        hover:shadow-[0_10px_32px_rgb(0,0,0,0.10)] transition-all duration-300 overflow-hidden flex flex-col`}
      style={{ animation: 'fadeInUp .35s ease both' }}
    >
      {/* ── Card Header ── */}
      <div className="bg-gradient-to-l from-[var(--nature-green)]/8 to-[var(--luxury-gold)]/8 px-5 py-4
        border-b border-slate-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Hash className="w-3.5 h-3.5 text-[var(--luxury-gold)] shrink-0" />
          <span className="font-black text-gray-800 text-sm">
            {isRTL ? 'حجز رقم:' : 'Booking #'} {b.bookingNumber}
          </span>

          {/* Three-dots menu */}
          <DotsMenu booking={b} tab={tab} onCancel={() => onCancel(b)} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full border ${statusClass(b)}`}>
            {statusLabel(b, isRTL)}
          </span>
          <span className="text-sm font-black text-[var(--luxury-gold)] whitespace-nowrap">
            {b.totalAmount?.toLocaleString('en-US')} {isRTL ? 'ر.س' : 'SAR'}
          </span>
        </div>
      </div>

      {/* ── Card Body ── */}
      <div className="p-5 flex-1 flex flex-col gap-4" dir="rtl">

        {/* Type badge */}
        <div>
          <span className={`inline-flex items-center gap-1.5 text-[11px] font-black px-3 py-1 rounded-full
            ${dest
              ? 'bg-[var(--nature-green)]/10 text-[var(--nature-green)]'
              : 'bg-amber-100 text-amber-600'}`}>
            {dest ? <MapPin className="w-3 h-3" /> : <Tent className="w-3 h-3" />}
            {dest ? 'رحلة سياحية' : 'نزل ريفي'}
          </span>
        </div>

        {/* Dates row */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
            <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
              <CalendarDays className="w-3 h-3" /> تاريخ البدء
            </span>
            <span className="text-xs font-black text-gray-800">{fmtDate(b.startDate)}</span>
          </div>
          <div className="flex flex-col gap-1 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
            <span className="text-[10px] font-bold text-gray-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" /> تاريخ الانتهاء
            </span>
            <span className="text-xs font-black text-gray-800">{fmtDate(b.endDate)}</span>
          </div>
        </div>

        {/* Context-aware fields */}
        {dest ? (
          <>
            {(b.bookingType === 'AbroadDestination' || b.destinationTitle) && (
              <InfoRow
                icon={<MapPin className="w-4 h-4 text-[var(--nature-green)]" />}
                iconBg="bg-[var(--nature-green)]/10 border-[var(--nature-green)]/15"
                label="اسم الوجهة / العرض"
                value={b.bookingType === 'AbroadDestination' ? 'رحلة خارجية (منصة أبهى توب)' : b.destinationTitle!}
              />
            )}
            {b.guideName && (
              <InfoRow
                icon={<User className="w-4 h-4 text-blue-500" />}
                iconBg="bg-blue-50 border-blue-100"
                label="المرشد السياحي"
                value={b.guideName}
              />
            )}
          </>
        ) : (
          <>
            {b.propertyName && (
              <InfoRow
                icon={<Tent className="w-4 h-4 text-amber-500" />}
                iconBg="bg-amber-50 border-amber-100"
                label="اسم النزل الريفي"
                value={b.propertyName}
              />
            )}
            {b.propertyLocation && (
              <InfoRow
                icon={<MapPin className="w-4 h-4 text-gray-400" />}
                iconBg="bg-gray-50 border-gray-100"
                label="الموقع"
                value={b.propertyLocation}
              />
            )}
          </>
        )}

        {/* Status indicators */}
        {done && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-emerald-50 border border-emerald-100">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span className="text-sm font-bold text-emerald-700">
              {isRTL ? '✓ تم الاستمتاع بالرحلة وإتمامها بنجاح' : '✓ Trip completed successfully'}
            </span>
          </div>
        )}
        {cancelled && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-red-50 border border-red-100">
            <XCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span className="text-sm font-bold text-red-500">
              {isRTL ? 'هذا الحجز ملغي' : 'This booking has been cancelled'}
            </span>
          </div>
        )}
        {isPendingStatus && (
          <div className="flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-amber-50 border border-amber-100">
            <Clock className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-sm font-bold text-amber-700">
              {isRTL ? 'حجزك قيد المراجعة — سيتم تأكيده عند موافقة المرشد' : 'Awaiting guide approval'}
            </span>
          </div>
        )}
      </div>

      {/* ── Card Footer Actions ── */}
      <div className="px-5 pb-5 pt-1 flex flex-col gap-2.5">

        {/* Complete & Review — Past destination, not yet completed */}
        {showCompleteBtn && (
          <button
            onClick={() => onComplete(b)}
            className="flex items-center justify-center gap-2 w-full px-4 py-3 rounded-xl
              text-white font-black text-sm shadow-md hover:brightness-110 active:scale-95 transition-all"
            style={{ background: 'linear-gradient(135deg,#2d5016,#1a4d2e)' }}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isRTL ? 'إكمال الحجز وتقييم المرشد' : 'Complete & Review Guide'}
          </button>
        )}

        {/* Chat — Destination bookings, non-cancelled only */}
        {dest && tab !== 'past' && !cancelled && (
          <button
            onClick={() => onChat(b)}
            className="flex items-center justify-center gap-2 w-full px-4 py-2.5 rounded-xl
              border-2 border-[var(--nature-green)] text-[var(--nature-green)] font-bold text-sm
              hover:bg-[var(--nature-green)] hover:text-white transition-all"
          >
            <MessageCircle className="w-4 h-4" />
            {isRTL ? 'مشاهدة المحادثة' : 'View Chat'}
          </button>
        )}
      </div>
    </div>
  );
}

// Small helper for info rows
function InfoRow({
  icon, iconBg, label, value,
}: { icon: React.ReactNode; iconBg: string; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-8 h-8 rounded-xl flex items-center justify-center border shrink-0 ${iconBg}`}>
        {icon}
      </div>
      <div className="flex flex-col min-w-0">
        <span className="text-[10px] font-bold text-gray-400">{label}</span>
        <span className="text-sm font-bold text-gray-800 truncate">{value}</span>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function TouristBookings() {
  const { isRTL } = useLanguage();

  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [tab, setTab]           = useState<TabId>('upcoming');
  const [search, setSearch]     = useState('');

  // Modal / dialog state
  const [chatTarget,   setChatTarget]   = useState<AdminBooking | null>(null);
  const [reviewTarget, setReviewTarget] = useState<AdminBooking | null>(null);

  // Confirm dialogs
  const [cancelTarget, setCancelTarget] = useState<AdminBooking | null>(null);

  // In-flight actions
  const [cancelling, setCancelling] = useState(false);

  // Toast
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  // ── Data loading ──────────────────────────────────────────────────────────

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getAllBookings();
      setBookings(data);
    } catch {
      setError('تعذّر تحميل الحجوزات. يرجى المحاولة مجدداً.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // ── Counts & filtered list ────────────────────────────────────────────────

  const counts = useMemo(() => ({
    upcoming: bookings.filter(b => isUpcoming(b)).length,
    ongoing:  bookings.filter(b => isOngoing(b)).length,
    past:     bookings.filter(b => isPast(b)).length,
    pending:  bookings.filter(b => isCancelled(b)).length,
  }), [bookings]);

  const filtered = useMemo(() => bookings.filter(b => {
    if (tab === 'upcoming'  && !isUpcoming(b))  return false;
    if (tab === 'ongoing'   && !isOngoing(b))   return false;
    if (tab === 'past'      && !isPast(b))      return false;
    if (tab === 'pending'   && !isCancelled(b)) return false;
    const matchesSearch = () => {
        if (!search) return true;
        const q = search.toLowerCase();
        const displayTitle = b.bookingType === 'AbroadDestination' ? 'رحلة خارجية' : b.destinationTitle;
        return (
          displayTitle?.toLowerCase().includes(q) ||
          b.propertyName?.toLowerCase().includes(q) ||
          b.guideName?.toLowerCase().includes(q)
        );
      };
    return matchesSearch();
  }), [bookings, tab, search]);

  // ── Action handlers ───────────────────────────────────────────────────────

  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.patch(`/Bookings/${cancelTarget.bookingNumber}/cancel`);
      setToast({ msg: isRTL ? '✅ تم إلغاء الحجز بنجاح' : '✅ Booking cancelled successfully', type: 'success' });
      // Optimistic local update — mark as Cancelled so it drops from tabs
      setBookings(prev =>
        prev.map(b => b.bookingNumber === cancelTarget.bookingNumber
          ? { ...b, status: 'Cancelled' } : b)
      );
      // Stay on current tab; item disappears from upcoming/pending naturally
    } catch {
      setToast({ msg: isRTL ? '❌ تعذّر إلغاء الحجز. يرجى المحاولة مجدداً.' : '❌ Failed to cancel booking.', type: 'error' });
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  // ── Step 1: Instant modal open — zero API calls ──────────────────────────
  /**
   * Called directly from the BookingCard "Complete" button.
   * No PATCH, no token fetch — just sets reviewTarget which mounts <ReviewModal />.
   */
  const handleOpenReviewModalTrigger = (booking: AdminBooking) => {
    console.log("🚀 [STEP 1] User clicked Complete. Instant popup for booking:", booking.bookingNumber);
    setReviewTarget(booking);
  };

  // ── Step 2: Atomic review submit — single POST completes everything ────────
  /**
   * Passed as `onSubmit` into <ReviewModal />.
   * The backend POST /Reviews atomically:
   *   • saves review stars + text
   *   • distributes wallet funds to the guide
   *   • flips booking status → Completed
   * Re-throws on failure so the modal can display the inline error message.
   */
  const handleFinalReviewAndCompleteSubmit = async (
    rate: number,
    guideRate: number | null,
    reviewText: string,
  ) => {
    if (!reviewTarget) return;
    try {
      console.log("🎬 [STEP 2] Submitting Review & completing booking atomically for ID:", reviewTarget.bookingNumber);

      await api.post('/Reviews', {
        bookingNumber: reviewTarget.bookingNumber,
        rate,
        guideRate: reviewTarget.guideName ? guideRate : null,
        reviewText,
      });

      setToast({
        msg: isRTL
          ? 'تم إرسال تقييمك بنجاح وإتمام الرحلة بنجاح! شكرًا لك 🌟'
          : '✅ Review submitted and trip completed! Thank you 🌟',
        type: 'success',
      });
      setReviewTarget(null);
      load(); // Re-trigger GET /Bookings to reload the grid with updated statuses
    } catch (err: any) {
      console.error("❌ [CRITICAL REVIEW FAILURE]:", err?.response?.data || err?.message);
      throw err; // Re-throw → ReviewModal catches it and shows inline error
    }
  };

  // ── Tab definitions ───────────────────────────────────────────────────────

  const TABS: { id: TabId; label: string; labelEn: string; icon: React.ReactNode; accent: string }[] = [
    { id: 'upcoming',  label: 'الحجوزات القادمة', labelEn: 'Upcoming', icon: <Clock className="w-4 h-4" />, accent: 'from-blue-600 to-[var(--nature-green)]' },
    { id: 'ongoing',   label: 'الحجوزات الحالية', labelEn: 'Ongoing',  icon: <MapPin className="w-4 h-4" />, accent: 'from-amber-500 to-orange-500' },
    { id: 'past',      label: 'الحجوزات السابقة', labelEn: 'Past',     icon: <CheckCircle2 className="w-4 h-4" />, accent: 'from-emerald-500 to-teal-600' },
    { id: 'pending',   label: 'الحجوزات الملغية', labelEn: 'Cancelled',icon: <XCircle className="w-4 h-4" />, accent: 'from-red-500 to-rose-600' },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="min-h-screen bg-slate-50 flex flex-col">
      <Header />
      <main className="flex-grow p-4 md:p-6 space-y-5">

      {/* Page Title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--nature-green)] flex items-center justify-center shadow-md">
            <CalendarDays className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-xl font-black text-gray-800">
              {isRTL ? 'حجوزاتي' : 'My Bookings'}
            </h1>
            <p className="text-xs text-gray-400">
              {isRTL ? 'تتبّع وإدارة جميع رحلاتك وحجوزاتك' : 'Track and manage all your trips'}
            </p>
          </div>
        </div>
        <button
          onClick={load}
          className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-gray-400 hover:text-[var(--nature-green)] hover:border-[var(--nature-green)]/40 transition-all flex items-center justify-center"
          title={isRTL ? 'تحديث' : 'Refresh'}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* ─────────────────────────────────────────────────── */}
      {/* 1️⃣  SEARCH BAR — static at the top               */}
      {/* ─────────────────────────────────────────────────── */}
      <div className="relative">
        <Search className={`absolute top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none ${isRTL ? 'right-3.5' : 'left-3.5'}`} />
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={isRTL ? 'بحث باسم الوجهة أو النُزل...' : 'Search by Destination or Property...'}
          className={`w-full py-3.5 rounded-2xl border-2 border-slate-200 outline-none focus:border-[var(--nature-green)] focus:ring-4 focus:ring-[var(--nature-green)]/8 text-sm bg-gray-50 transition-all font-medium placeholder:text-gray-400 shadow-[0_2px_12px_rgb(0,0,0,0.04)] ${isRTL ? 'pr-10 pl-10' : 'pl-10 pr-10'}`}
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-gray-200 hover:bg-red-100 text-gray-400 hover:text-red-500 flex items-center justify-center transition-all ${isRTL ? 'left-3' : 'right-3'}`}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* ─────────────────────────────────────────────────── */}
      {/* 2️⃣  FOUR TABS — full-width gradient switcher      */}
      {/* ─────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-[0_2px_12px_rgb(0,0,0,0.05)] p-1.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-1.5">
          {TABS.map(t => {
            const active = tab === t.id;
            const count  = counts[t.id];
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`relative flex flex-col items-center gap-1.5 py-4 rounded-xl font-bold transition-all duration-200 overflow-hidden ${active ? 'text-white shadow-lg scale-[1.01]' : 'text-gray-500 hover:text-gray-700 hover:bg-slate-50'}`}
              >
                {active && (
                  <div className={`absolute inset-0 bg-gradient-to-br ${t.accent} opacity-95 rounded-xl`} />
                )}
                <div className="relative z-10 flex flex-col items-center gap-1.5">
                  <div className={`flex items-center gap-1.5 text-xs font-bold ${active ? 'text-white' : 'text-gray-500'}`}>
                    {t.icon}
                    <span>{isRTL ? t.label : t.labelEn}</span>
                  </div>
                  <span className={`text-2xl font-black leading-none tabular-nums ${active ? 'text-white' : 'text-gray-800'}`}>
                    {count}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────── */}
      {/* 3️⃣  CONTENT CARDS                                 */}
      {/* ─────────────────────────────────────────────────── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-28 gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-slate-200" />
            <Loader2 className="w-16 h-16 animate-spin text-[var(--nature-green)] absolute inset-0" />
          </div>
          <p className="text-gray-400 font-bold text-sm">{isRTL ? 'جاري تحميل حجوزاتك...' : 'Loading your bookings...'}</p>
        </div>
      ) : error ? (
        <div className="flex items-center gap-4 px-6 py-5 rounded-2xl bg-red-50 border border-red-200 text-red-700">
          <AlertCircle className="w-6 h-6 shrink-0" />
          <p className="font-bold flex-1">{error}</p>
          <button onClick={load} className="flex items-center gap-1.5 text-sm underline font-bold">
            <RefreshCw className="w-3.5 h-3.5" />
            {isRTL ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-5 bg-white rounded-3xl border-2 border-dashed border-slate-200">
          <div className="w-20 h-20 rounded-full bg-[var(--nature-green)]/5 flex items-center justify-center">
            <Calendar className="w-10 h-10 text-[var(--nature-green)]/25" />
          </div>
          <div className="text-center">
            <p className="text-lg font-black text-gray-500">{isRTL ? 'لا توجد حجوزات في هذه الفئة' : 'No bookings in this category'}</p>
            <p className="text-sm text-gray-400 mt-1">
              {search
                ? (isRTL ? 'جرّب تعديل كلمة البحث' : 'Try adjusting your search')
                : (isRTL ? 'ستظهر هنا حجوزاتك عند إضافتها' : 'Your bookings will appear here')}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((b, idx) => (
            <div key={b.bookingNumber} style={{ animationDelay: `${idx * 40}ms` }}>
              <BookingCard
                b={b}
                tab={tab}
                onCancel={setCancelTarget}
                onComplete={handleOpenReviewModalTrigger}
                onChat={setChatTarget}
                isRTL={isRTL}
              />
            </div>
          ))}
        </div>
      )}

      {/* Dialogs & Modals */}

      {cancelTarget && (
        <ConfirmDialog
          title={isRTL ? 'إلغاء الحجز' : 'Cancel Booking'}
          message={isRTL ? 'هل أنت متأكد من رغبتك في إلغاء هذا الحجز بالكامل؟ لا يمكن التراجع عن هذا الإجراء.' : 'Are you sure you want to cancel? This cannot be undone.'}
          confirmLabel={isRTL ? 'نعم، إلغاء الحجز' : 'Yes, Cancel'}
          confirmClass="bg-red-500 hover:bg-red-600"
          icon={<XCircle className="w-8 h-8 text-red-500" />}
          onConfirm={confirmCancel}
          onCancel={() => setCancelTarget(null)}
          loading={cancelling}
        />
      )}

      {/* ✅ Completion ConfirmDialog removed — handleCompleteBooking is now called directly
           from the card button onClick, so no intermediate state hop is needed. */}

      {chatTarget && (
        <ChatModal booking={chatTarget} onClose={() => setChatTarget(null)} />
      )}

      {reviewTarget && (
        <ReviewModal
          isOpen={!!reviewTarget}
          bookingNumber={reviewTarget.bookingNumber}
          hasGuide={!!reviewTarget.guideName && reviewTarget.guideUserId > 0}
          guideName={reviewTarget.guideName}
          onClose={() => setReviewTarget(null)}
          onSubmit={handleFinalReviewAndCompleteSubmit}
        />
      )}

      {toast && (
        <Toast msg={toast.msg} type={toast.type} onDone={() => setToast(null)} />
      )}

      <style>{`
        @keyframes fadeInUp   { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes fadeInDown { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideDown  { from{opacity:0;transform:translate(-50%,-12px)} to{opacity:1;transform:translate(-50%,0)} }
        @keyframes scaleIn    { from{opacity:0;transform:scale(.94)} to{opacity:1;transform:scale(1)} }
      `}</style>
      </main>
      <Footer />
    </div>
  );
}
