import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import SEO from '../components/SEO';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { LocationSection } from '../components/LocationSection';
import {
  MapPin, ArrowLeft, X, Loader2, MessageCircle,
  Calendar, Users, Baby, PersonStanding, FileText,
  CreditCard, CheckCircle, Images, ShieldAlert, Lock, Zap, Play
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useChat } from '../context/ChatContext';
import { destinationApi } from '../services/destinationService';
import { getFullImageUrl } from '../services/api';
import { paymentApi } from '../services/paymentService';
import MediaGalleryGrid, { MediaGalleryItem } from '../components/MediaGalleryGrid';
import { slugify } from '../utils/slugify';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const today = () => new Date().toISOString().split('T')[0];
const addDays = (d: string, n: number) => {
  const dt = new Date(d);
  dt.setDate(dt.getDate() + n);
  return dt.toISOString().split('T')[0];
};

// ─── Counter ───────────────────────────────────────────────────────────────────────
function Counter({
  label, icon, value, min = 0, onChange,
}: { label: string; icon: React.ReactNode; value: number; min?: number; onChange: (v: number) => void }) {
  return (
    <div className="w-full flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <span className="text-sm font-bold text-gray-800 flex items-center gap-2" style={{ fontFamily: 'var(--font-sans)' }}>
        <span className="text-[#d4b26f]">{icon}</span>
        {label}
      </span>
      <div className="flex items-center gap-3" dir="ltr">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-lg active:scale-95 transition-all disabled:opacity-30 disabled:cursor-not-allowed hover:bg-gray-50 text-gray-600 shrink-0"
        >
          <span className="leading-none mb-0.5">−</span>
        </button>
        <span className="w-6 text-center font-semibold text-gray-900 text-lg tabular-nums">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(value + 1)}
          className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-lg active:scale-95 transition-all hover:bg-gray-50 text-gray-600 shrink-0"
        >
          <span className="leading-none mb-0.5">+</span>
        </button>
      </div>
    </div>
  );
}

// ─── Booking Form Component ───────────────────────────────────────────────────
interface BookingFormProps {
  destinationId: number;
  hasDuration: boolean; // if destination has fixed duration, endDate is optional
  isRTL: boolean;
  /** Metadata passed from the parent (DestinationDetail) for the success-page snapshot */
  tourMeta?: {
    tourName: string;
    guideName: string;
    guideId: number | null;
    pricePerPerson: number | null;
  };
}

function BookingForm({ destinationId, hasDuration, isRTL, tourMeta }: BookingFormProps) {
  const navigate = useNavigate();
  const inputCls = `w-full px-3 py-2.5 rounded-xl border-2 border-gray-100 outline-none focus:border-[#d4b26f] transition-all font-bold bg-gray-50 text-gray-800 text-sm`;
  const labelCls = `text-[11px] font-black text-[#2d5016] uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`;

  const [form, setForm] = useState({
    startDate: today(),
    endDate: addDays(today(), 3),
    noOfAdults: 2,
    noOfChildren: 0,
    noOfElderly: 0,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreedToPolicy, setAgreedToPolicy] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Derived: is date range valid?
  const dateRangeValid =
    !!form.startDate &&
    form.startDate >= today() &&
    !!form.endDate &&
    form.endDate > form.startDate;

  const canSubmit = agreedToPolicy && dateRangeValid;

  const validate = (): string | null => {
    if (!form.startDate) return isRTL ? 'يرجى تحديد تاريخ الانطلاق' : 'Please select start date';
    if (form.startDate < today()) return isRTL ? 'تاريخ الانطلاق لا يمكن أن يكون في الماضي' : 'Start date cannot be in the past';
    if (form.endDate && form.endDate <= form.startDate)
      return isRTL ? 'تاريخ العودة يجب أن يكون بعد تاريخ الانطلاق' : 'End date must be after start date';
    if (form.noOfAdults < 1) return isRTL ? 'يجب وجود بالغ واحد على الأقل' : 'At least 1 adult required';
    return null;
  };

  const handleBook = async () => {
    if (localStorage.getItem('isLoggedIn') !== 'true') { navigate('/login'); return; }
    if (!agreedToPolicy) {
      setError(isRTL ? 'يجب الموافقة على الشروط وسياسة الإلغاء أولاً' : 'You must agree to the terms and cancellation policy first');
      return;
    }
    const err = validate();
    if (err) { setError(err); return; }
    setError(null);
    setSubmitting(true);

    const formatDateToISO = (dateStr: string) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    try {
      // ── NEW FLOW: send booking details directly to Payment/initiate ──
      // Backend creates the booking record ONLY after payment succeeds.
      const payRes = await paymentApi.initiateBooking({
        type: 'Booking',
        bookingEntityType: 'Destination',
        entityId: destinationId,
        startDate: formatDateToISO(form.startDate),
        endDate: hasDuration ? null : formatDateToISO(form.endDate),
        noOfAdults: form.noOfAdults,
        noOfChildren: form.noOfChildren,
        noOfElderly: form.noOfElderly,
        notes: form.notes || undefined,
        paymentMethod: 'Online',
      });

      const url = payRes.portal_url || payRes.invoice_url || payRes.url || payRes.transaction_url;
      if (!url) throw new Error(isRTL ? 'لم يتم استلام رابط الدفع' : 'No payment URL received');

      // احفظ بيانات مؤقتة لصفحة التأكيد
      try {
        const totalPeople = form.noOfAdults + form.noOfChildren + form.noOfElderly;
        sessionStorage.setItem('pendingTourBooking', JSON.stringify({
          tourName: tourMeta?.tourName || '',
          guideName: tourMeta?.guideName || '',
          guideId: tourMeta?.guideId || null,
          roomId: tourMeta?.roomId || null,
          startDate: form.startDate,
          endDate: hasDuration ? null : form.endDate,
          totalPeople,
          noOfAdults: form.noOfAdults,
          noOfChildren: form.noOfChildren,
          noOfElderly: form.noOfElderly,
          // سعر الواجهة ثابت للمجموعة كلها — لا يُضرب في عدد الأفراد
          totalAmount: tourMeta?.pricePerPerson ?? null,
          destinationId,
        }));
      } catch (_) { /* sessionStorage unavailable */ }

      window.location.href = url;
    } catch (e: any) {
      const msg = e?.response?.data?.message || e?.response?.data || e?.message || 'حدث خطأ';
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      setSubmitting(false);
    }
  };

  if (submitting) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <div className="w-16 h-16 rounded-full bg-[#2d5016]/10 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#2d5016] animate-spin" />
        </div>
        <p className="text-base font-black text-[#2d5016]">
          {isRTL ? 'جاري تجهيز حجزك...' : 'Preparing your booking...'}
        </p>
        <p className="text-xs text-gray-400">{isRTL ? 'سيتم تحويلك لبوابة الدفع' : 'Redirecting to payment gateway'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">

      {/* ── Dates ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Start Date */}
        <div>
          <label className={labelCls}>
            <Calendar className="w-3.5 h-3.5 text-[#d4b26f]" />
            {isRTL ? 'تاريخ البدء' : 'Start Date'}
          </label>
          <input
            type="date"
            className={inputCls}
            min={today()}
            value={form.startDate}
            onChange={e => {
              const s = e.target.value;
              setForm(f => ({ ...f, startDate: s, endDate: f.endDate <= s ? addDays(s, 1) : f.endDate }));
            }}
          />
        </div>
        {/* End Date — always visible */}
        <div>
          <label className={labelCls}>
            <Calendar className="w-3.5 h-3.5 text-[#d4b26f]" />
            {isRTL ? 'تاريخ الانتهاء' : 'End Date'}
          </label>
          <input
            type="date"
            className={inputCls}
            min={addDays(form.startDate, 1)}
            value={form.endDate}
            onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))}
          />
        </div>
      </div>

      {/* ── Guests ── */}
      <div>
        <p className={`text-[11px] font-black text-[#2d5016] uppercase tracking-wider mb-4 flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
          <Users className="w-3.5 h-3.5" />{isRTL ? 'عدد الأفراد' : 'Guests'}
        </p>
        <div className="flex flex-col bg-slate-50 rounded-2xl px-4 border border-slate-100">
          <Counter
            label={isRTL ? 'بالغين' : 'Adults'}
            icon={<Users className="w-3 h-3" />}
            value={form.noOfAdults} min={1}
            onChange={v => setForm(f => ({ ...f, noOfAdults: v }))}
          />
          <Counter
            label={isRTL ? 'أطفال' : 'Children'}
            icon={<Baby className="w-3 h-3" />}
            value={form.noOfChildren} min={0}
            onChange={v => setForm(f => ({ ...f, noOfChildren: v }))}
          />
          <Counter
            label={isRTL ? 'كبار سن' : 'Elderly'}
            icon={<PersonStanding className="w-3 h-3" />}
            value={form.noOfElderly} min={0}
            onChange={v => setForm(f => ({ ...f, noOfElderly: v }))}
          />
        </div>
      </div>

      {/* ── Notes ── */}
      <div>
        <label className={labelCls}>
          <FileText className="w-3.5 h-3.5" />{isRTL ? 'ملاحظات (اختياري)' : 'Notes (optional)'}
        </label>
        <textarea
          className={`${inputCls} resize-none`}
          rows={3}
          maxLength={500}
          placeholder={isRTL ? 'أي تفاصيل إضافية للرحلة...' : 'Any additional trip details...'}
          value={form.notes}
          onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
        />
        <p className={`text-[10px] text-gray-400 mt-0.5 ${isRTL ? 'text-left' : 'text-right'}`}>
          {form.notes.length}/500
        </p>
      </div>

      {/* ────────────────────────────────────────────────── */}
      {/* Checkbox + Terms Link                                 */}
      {/* ────────────────────────────────────────────────── */}
      <div dir={isRTL ? 'rtl' : 'ltr'}>
        <label
          className={`flex items-center gap-2.5 cursor-pointer select-none group ${
            isRTL ? 'flex-row-reverse' : ''
          }`}
        >
          {/* Custom checkbox */}
          <div className="relative shrink-0">
            <input
              type="checkbox"
              checked={agreedToPolicy}
              onChange={e => setAgreedToPolicy(e.target.checked)}
              className="sr-only"
            />
            <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-all ${
              agreedToPolicy ? 'bg-[#d4b26f] border-[#d4b26f]' : 'bg-white border-gray-300 group-hover:border-[#d4b26f]/60'
            }`}>
              {agreedToPolicy && (
                <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
          </div>

          {/* Label text with gold hyperlink */}
          <span className={`text-xs text-gray-600 leading-snug ${isRTL ? 'text-right' : ''}`}>
            {isRTL ? (
              <>
                أوافق على{ }
                <button
                  type="button"
                  onClick={e => { e.preventDefault(); setIsModalOpen(true); }}
                  className="text-[#d4b26f] font-medium underline underline-offset-2 hover:text-[#c5a45e] transition-colors"
                >
                  الشروط والأحكام
                </button>
                { }الخاصة بالحجز{ }
                <span className="text-red-500">*</span>
              </>
            ) : (
              <>
                I agree to the{ }
                <button
                  type="button"
                  onClick={e => { e.preventDefault(); setIsModalOpen(true); }}
                  className="text-[#d4b26f] font-medium underline underline-offset-2 hover:text-[#c5a45e] transition-colors"
                >
                  Terms &amp; Conditions
                </button>
                { }of the booking{ }
                <span className="text-red-500">*</span>
              </>
            )}
          </span>
        </label>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className={`flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
          <X className="w-4 h-4 shrink-0 mt-0.5" /><p className="font-bold">{error}</p>
        </div>
      )}

      {/* ── Submit – Gold Gradient ── */}
      <button
        onClick={handleBook}
        disabled={!canSubmit}
        className={`w-full py-4 rounded-xl text-white text-base font-bold tracking-wide
          flex items-center justify-center gap-2.5 shadow-md transition-all ${
          canSubmit
            ? 'bg-gradient-to-r from-[#c5a45e] to-[#d4b26f] hover:opacity-90 active:scale-[0.98]'
            : 'bg-gray-200 text-gray-400 cursor-not-allowed'
        }`}
      >
        <CreditCard className="w-5 h-5" />
        {isRTL ? 'تأكيد الحجز والذهاب للدفع' : 'Confirm & Proceed to Secure Payment'}
      </button>

      <p className={`text-center text-[10px] text-gray-400 leading-relaxed ${isRTL ? 'text-right' : ''}`}>
        {isRTL
          ? '🔒 لن يُخصم أي مبلغ حتى تؤكد في بوابة الدفع.'
          : '🔒 No charge until confirmed in payment gateway.'}
      </p>

      {/* ────────────────────────────────────────────────── */}
      {/* Terms & Conditions Modal                               */}
      {/* ────────────────────────────────────────────────── */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm px-4"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 relative"
            style={{ animation: 'scaleIn .18s ease' }}
            dir={isRTL ? 'rtl' : 'ltr'}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-xl bg-[#d4b26f]/10 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5 text-[#d4b26f]" />
              </div>
              <h3 className="text-base font-black text-gray-800 leading-snug">
                {isRTL ? 'الشروط والأحكام وسياسة الإلغاء' : 'Terms, Conditions & Cancellation Policy'}
              </h3>
            </div>

            {/* Clauses */}
            <div className="space-y-3">
              {(isRTL ? [
                'يحق للسائح استرداد كامل المبلغ المدفوع (100%) في حال إلغاء الحجز قبل 48 ساعة أو أكثر من موعد انطلاق الرحلة.',
                'في حال إلغاء الحجز خلال أقل من 48 ساعة من موعد انطلاق الرحلة، سيتم خصم 50% من إجمالي القيمة كرسوم إلغاء متأخرة.',
              ] : [
                'Tourists are entitled to a full refund (100%) if the booking is cancelled 48 hours or more before trip departure.',
                'If cancelled less than 48 hours before departure, a 50% late cancellation fee will be deducted from the total amount.',
              ]).map((clause, i) => (
                <div key={i} className={`flex items-start gap-3 p-3 rounded-xl bg-amber-50 border border-amber-100 ${
                  isRTL ? 'flex-row-reverse text-right' : ''
                }`}>
                  <span className="shrink-0 w-6 h-6 rounded-full bg-[#d4b26f]/20 border border-[#d4b26f]/30 text-[#d4b26f] text-[11px] font-black flex items-center justify-center mt-0.5">
                    {i + 1}
                  </span>
                  <p className="text-[12px] text-gray-700 leading-relaxed">{clause}</p>
                </div>
              ))}
            </div>

            {/* Close button */}
            <button
              onClick={() => setIsModalOpen(false)}
              className="mt-6 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium px-6 py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <X className="w-4 h-4" />
              {isRTL ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function DestinationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, isRTL } = useLanguage();
  useChat(); // ChatContext still needed for SignalR room subscription

  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [destination, setDestination] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!id) return;
    (async () => {
      try {
        setLoading(true);
        const data = await destinationApi.getById(Number(id));
        setDestination(data);
      } catch (err) { console.error('Failed to fetch destination', err); }
      finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return (
    <div className="min-h-screen bg-[#faf8f3]"><Header />
      <div className="flex flex-col items-center justify-center py-40">
        <Loader2 className="w-12 h-12 animate-spin text-[#2d5016] mb-4" />
        <p className="text-gray-400 font-bold">{isRTL ? 'جاري تحميل تفاصيل الوجهة...' : 'Loading...'}</p>
      </div><Footer />
    </div>
  );

  if (!destination) return (
    <div className="min-h-screen bg-[#faf8f3]"><Header />
      <div className="max-w-7xl mx-auto px-4 py-40 text-center">
        <h1 className="text-3xl font-black text-[#2d5016] mb-4">{isRTL ? 'الوجهة غير موجودة' : 'Destination Not Found'}</h1>
        <Link to="/destinations" className="text-[#d4af37] font-bold hover:underline">{isRTL ? 'العودة لقائمة الوجهات' : 'Return to Destinations'}</Link>
      </div><Footer />
    </div>
  );

  const name = isRTL ? destination.titleAr : destination.titleEn;
  const region = isRTL ? destination.locationAr : destination.locationEn;
  const description = isRTL ? destination.descriptionAr : destination.descriptionEn;
  const gallery = [destination.mainPhoto, ...(destination.photoUrls || [])].filter(Boolean);
  const mainVideo = destination.mainVideo;
  const hasDuration = !!destination.durationInDays;
  const activities: string[] = Array.isArray(destination.activities) ? destination.activities : [];

  // ── Unified mediaGallery: prefer API mediaGallery, fall back to legacy photoUrls ──
  const richGallery: MediaGalleryItem[] = destination.mediaGallery?.length
    ? destination.mediaGallery.map(m => ({ ...m, photoUrl: m.fileUrl || m.photoUrl || '' }))
    : gallery.map((url: string, i: number) => ({ id: i, photoUrl: url }));

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';

  // Helper function to extract a clean image background wrapper
  const getBannerUrl = (url: string) => {
    if (!url) return "";
    // 🎯 Cloudinary Magic: Convert video streaming paths to static image frame snapshots seamlessly
    if (url.includes("/video/upload/")) {
      return url
        .replace("/video/upload/", "/video/upload/w_1200,h_500,c_fill,so_0/")
        .replace(".mp4", ".jpg");
    }
    return url;
  };

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <SEO 
        title={name} 
        description={description ? description.substring(0, 160) : undefined} 
        image={getFullImageUrl(destination.mainPhoto || gallery[0])} 
      />
      <Header />

      {/* ── Hero ── */}
      <section className="relative w-full h-[320px] md:h-[400px] overflow-hidden" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="absolute inset-0 w-full h-full"
          style={{ backgroundImage: `url(${getBannerUrl(getFullImageUrl(destination.mainPhoto || gallery[0]))})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-black/40" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end items-start pb-12">
          <Link to="/"
            className={`inline-flex items-center gap-2 text-white mb-6 hover:opacity-80 transition-opacity ${isRTL ? 'flex-row-reverse' : ''}`}
            style={{ width: 'fit-content' }}>
            <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
            <span>{t('destDetail.backToHome')}</span>
          </Link>
          <h1 className={`text-white mb-4 text-4xl md:text-5xl ${isRTL ? 'text-right' : ''}`}
            style={{ fontFamily: 'var(--font-serif)' }}>{name}</h1>
          <div className={`flex items-center gap-2 text-white ${isRTL ? 'flex-row-reverse' : ''}`}>
            <MapPin className="w-5 h-5" /><span>{region}</span>
          </div>
          {destination.guideId && (
            <div className={`mt-4 flex flex-wrap items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
              <Link to={`/guide/${destination.guideId}/${slugify(destination.guideNameEn || destination.guideName || '')}`}
                className={`flex items-center gap-3 bg-black/40 backdrop-blur-md rounded-full px-4 py-2 w-fit hover:bg-black/60 transition-colors border border-white/10 ${isRTL ? 'flex-row-reverse' : ''}`}>
                {destination.guidePhoto && (
                  <img src={getFullImageUrl(destination.guidePhoto)} alt={isRTL ? (destination.guideNameAr || destination.guideNameEn || '') : (destination.guideNameEn || destination.guideNameAr || '')} className="w-8 h-8 rounded-full object-cover border border-white/20" />
                )}
                <span className="text-white text-sm">
                  {isRTL ? 'مقدمة من المرشد:' : 'By Guide:'} <strong className="text-[#d4af37]">
                    {isRTL
                      ? (destination.guideNameAr || destination.guideNameEn || destination.guideName || '-')
                      : (destination.guideNameEn || destination.guideNameAr || destination.guideName || '-')}
                  </strong>
                </span>
              </Link>
              <button
                onClick={async () => {
                  // 1. Auth guard
                  if (localStorage.getItem('isLoggedIn') !== 'true') {
                    navigate('/login');
                    return;
                  }
                  // 2. Safety check — must have a real guideId from THIS destination
                  const targetGuideId = destination.guideId;
                  if (!targetGuideId) {
                    console.error('[Chat] destination.guideId is missing — cannot open chat!', destination);
                    return;
                  }
                  console.log('[Chat] Initiating room for guideId:', targetGuideId, '| destination:', destination.titleEn || destination.titleAr);
                  try {
                    // 3. Create or retrieve the existing room for THIS specific guide
                    const { chatService: svc } = await import('../services/chatService');
                    const room = await svc.createRoom(Number(targetGuideId));
                    const roomId = room.roomId ?? (room as any).id;
                    console.log('[Chat] Room resolved:', roomId, '| for guideId:', targetGuideId);
                    // 4. Navigate using React Router state so Chat.tsx picks up the correct roomId
                    //    (window.location.href would destroy React context and the roomId would
                    //     be placed in query-string which Chat.tsx does NOT read)
                    navigate('/chat', { state: { roomId } });
                  } catch (err) {
                    console.error('[Chat] Failed to create/get room:', err);
                  }
                }}
                className="bg-[#d4af37] text-white px-5 py-2 rounded-full text-sm font-black flex items-center gap-2 hover:scale-105 transition-transform active:scale-95 shadow-lg"
              >
                <MessageCircle className="w-4 h-4" />
                {isRTL ? 'دردشة مع المرشد' : 'Chat with Guide'}
              </button>

            </div>
          )}
        </div>
      </section>

      <QattDivider />

      {/* ── 1. Description — full width ── */}
      <section className="py-12 md:py-16" style={{ backgroundColor: '#faf8f3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" dir={isRTL ? 'rtl' : 'ltr'}>
          <h2 className={`text-2xl font-black mb-4 flex items-center gap-3 ${isRTL ? 'justify-end flex-row-reverse' : ''}`}
            style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}>
            {isRTL ? 'عن هذه الوجهة' : 'About this Destination'}
            <div className="w-10 h-10 rounded-xl bg-[#2d5016]/10 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-[#2d5016]" />
            </div>
          </h2>
          <p className={`text-gray-700 text-lg leading-relaxed ${isRTL ? 'text-right' : ''}`}
            style={{ fontFamily: 'var(--font-sans)' }}>
            {description || t('destDetail.placeholders.intro')}
          </p>

          {/* ── Activities Pills ── */}
          {activities.length > 0 && (
            <div className={`mt-6 flex flex-wrap gap-2 justify-start`}>
              <div className={`w-full flex items-center gap-2 mb-2`}>
                <Zap className="w-4 h-4 text-[#d4b26f]" />
                <span className="text-sm font-black text-[#2d5016] uppercase tracking-wide">
                  {isRTL ? 'أنشطة الرحلة' : 'Trip Activities'}
                </span>
              </div>
              {activities.map((act, i) => {
                // Translate activity to English if needed
                const safeAct = act.trim();
                const actMap: Record<string, string> = {
                  'غوص': 'Scuba Diving',
                  'هايكنج وتنزه': 'Hiking',
                  'تخييم': 'Camping',
                  'تسلق الجبال': 'Mountain Climbing',
                  'طيران شراعي': 'Paragliding',
                  'جولات ثقافية وتراثية': 'Cultural Tours',
                  'جولات ثقافية': 'Cultural Tours',
                  'استرخاء واستجمام': 'Relaxation',
                };
                const displayAct = !isRTL && actMap[safeAct] ? actMap[safeAct] : act;

                return (
                  <span
                    key={i}
                    className="px-4 py-1.5 rounded-full border border-[#d4b26f]/40 bg-[#d4b26f]/10 text-[#c5a45e] text-sm font-semibold"
                    style={{ fontFamily: 'var(--font-sans)' }}
                  >
                    {displayAct}
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
           2. UNIFIED SPLIT GRID — Gallery (left 7 cols) + Booking (right 5 cols sticky)
           Mobile: stacked — gallery first, booking card second
          ══════════════════════════════════════════════════════════════════ */}
      <section className="py-12 md:py-16 bg-white">
        <div
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8
                     grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          dir={isRTL ? 'rtl' : 'ltr'}
        >

          {/* ── LEFT / FIRST ON MOBILE — Gallery col-span-7 ── */}
          <div className="lg:col-span-7 order-1">
            {/* Section heading */}
            <div className={`flex flex-col items-center justify-center text-center gap-3 mb-8`}>
              <div className="w-12 h-12 rounded-2xl bg-[#d4b26f]/15 flex items-center justify-center shrink-0 shadow-sm">
                <Images className="w-6 h-6 text-[#d4b26f]" />
              </div>
              <h2
                className="text-2xl font-black"
                style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
              >
                {isRTL ? 'المعرض' : 'The Gallery'}
              </h2>
            </div>

            {richGallery.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {richGallery.map(item => {
                  const url = item.photoUrl || item.fileUrl || '';
                  const isVid = item.mediaType === 1 || /\.(mp4|mov|webm|ogg)$/i.test(url);
                  const fullUrl = getFullImageUrl(url);
                  return (
                    <div
                      key={item.id}
                      className={`group relative overflow-hidden rounded-2xl border-2 border-white shadow-md bg-black ${!isVid ? 'cursor-pointer' : ''}`}
                      style={{ aspectRatio: '16/9' }}
                      onClick={() => !isVid && setLightboxSrc(fullUrl)}
                    >
                      {isVid ? (
                        <div className="relative w-full h-full">
                          <video
                            src={fullUrl}
                            className="w-full h-full object-cover"
                            controls
                            preload="metadata"
                          />
                          <span className="absolute top-2 right-2 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-black/60 text-white pointer-events-none">
                            {isRTL ? 'فيديو' : 'Video'}
                          </span>
                        </div>
                      ) : (
                        <img
                          src={fullUrl}
                          alt={item.title || ''}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                        />
                      )}
                      {(item.title || item.description) && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 pt-4 pb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          {item.title && <p className="text-white text-xs font-semibold truncate">{item.title}</p>}
                          {item.description && <p className="text-white/70 text-[10px] truncate">{item.description}</p>}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-48 rounded-3xl border-2 border-dashed border-gray-200 text-gray-400 text-sm">
                {isRTL ? 'لا توجد صور أو فيديوهات بعد' : 'No media uploaded yet'}
              </div>
            )}
          </div>

          {/* ── RIGHT / SECOND ON MOBILE — Sticky Booking Card col-span-5 ── */}
          <div className="lg:col-span-5 order-2">
            <div className="lg:sticky lg:top-24 h-fit">
              <div className="bg-white rounded-3xl shadow-2xl border border-[#d4af37]/20 overflow-hidden">

                {/* Form Header */}
                <div
                  className="px-6 pt-6 pb-4 border-b border-gray-100"
                  style={{ background: 'linear-gradient(135deg,#f0fdf4,#faf8f3)' }}
                >
                  <div className="flex flex-col items-center justify-center text-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#2d5016] flex items-center justify-center shadow shrink-0">
                      <Calendar className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2
                        className="text-xl font-black text-[#2d5016]"
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {isRTL ? 'احجز رحلتك القادمة' : 'Book Your Trip'}
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {isRTL ? 'أدخل التفاصيل وانتقل للدفع الآمن' : 'Enter details & proceed to secure payment'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-6">
                  {isLoggedIn ? (
                    <BookingForm
                      destinationId={Number(id)}
                      hasDuration={hasDuration}
                      isRTL={isRTL}
                      tourMeta={{
                        tourName: isRTL
                          ? (destination.titleAr || destination.titleEn || '')
                          : (destination.titleEn || destination.titleAr || ''),
                        guideName: isRTL
                          ? (destination.guideNameAr || destination.guideNameEn || destination.guideName || '')
                          : (destination.guideNameEn || destination.guideNameAr || destination.guideName || ''),
                        guideId:   destination.guideId   || null,
                        pricePerPerson: destination.price || null,
                      }}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-4 py-10 text-center">
                      <div className="w-14 h-14 rounded-full bg-[#d4af37]/10 flex items-center justify-center">
                        <CreditCard className="w-7 h-7 text-[#d4af37]" />
                      </div>
                      <h3 className="text-lg font-black text-gray-800">
                        {isRTL ? 'يجب تسجيل الدخول أولاً' : 'Login Required'}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {isRTL ? 'سجّل دخولك لإتمام حجز الرحلة' : 'Please log in to book this trip'}
                      </p>
                      <Link
                        to="/login"
                        className="px-8 py-3 rounded-2xl text-white font-black shadow-lg hover:scale-105 transition-transform"
                        style={{ background: 'linear-gradient(135deg,#d4af37,#b8960c)' }}
                      >
                        {isRTL ? 'تسجيل الدخول' : 'Log In'}
                      </Link>
                    </div>
                  )}
                </div>

              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── 3. Map — full width ── */}
      <LocationSection />

      <Footer />

      {/* Lightbox */}
      {lightboxSrc && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4"
          onClick={() => setLightboxSrc(null)}>
          <button className="absolute top-4 right-4 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-colors"
            onClick={() => setLightboxSrc(null)}>
            <X className="w-6 h-6 text-gray-700" />
          </button>
          <img src={lightboxSrc} alt="Full size"
            className="max-w-full max-h-[90vh] object-contain rounded-2xl shadow-2xl"
            onClick={e => e.stopPropagation()} />
        </div>
      )}
    </div>
  );
}