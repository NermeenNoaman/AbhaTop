import { useState, useEffect } from 'react';

import { useParams, useNavigate } from 'react-router';
import SEO from '../components/SEO';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { LocationSection } from '../components/LocationSection';
import {
  MapPin, ArrowLeft, Loader2, Images,
  Calendar, Users, Baby, PersonStanding, FileText,
  CreditCard, ShieldAlert, X
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { abroadDestinationService, AbroadDestination } from '../services/abroadDestinationService';
import { getFullImageUrl } from '../services/api';
import { paymentApi } from '../services/paymentService';
import type { MediaGalleryItem } from '../components/MediaGalleryGrid';

const today = () => new Date().toISOString().split('T')[0];
const addDays = (d: string, n: number) => {
  const dt = new Date(d);
  dt.setDate(dt.getDate() + n);
  return dt.toISOString().split('T')[0];
};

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

interface BookingFormProps {
  destinationId: number;
  durationDays?: number;
  price: number;
  isRTL: boolean;
  title: string;
}

function BookingForm({ destinationId, durationDays, price, isRTL, title }: BookingFormProps) {
  const inputCls = `w-full px-3 py-2.5 rounded-xl border-2 border-gray-100 outline-none focus:border-[#d4b26f] transition-all font-bold bg-gray-50 text-gray-800 text-sm`;
  const labelCls = `text-[11px] font-black text-[#2d5016] uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`;

  const [form, setForm] = useState({
    startDate: today(),
    endDate: addDays(today(), durationDays || 1),
    noOfAdults: 2,
    noOfChildren: 0,
    noOfElderly: 0,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [agreedToPolicy, setAgreedToPolicy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  // Recalculate endDate when startDate changes and durationDays is known
  const computedEndDate = durationDays ? addDays(form.startDate, durationDays) : form.endDate;


  const dateRangeValid = !!form.startDate && form.startDate >= today();
  const travelersValid = (form.noOfAdults + form.noOfChildren + form.noOfElderly) > 0;
  const isFormValid = dateRangeValid && travelersValid && agreedToPolicy;

  const totalPeople = form.noOfAdults + form.noOfChildren + form.noOfElderly;

  const handleSubmit = async () => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!isLoggedIn) { window.location.href = '/login'; return; }
    if (!isFormValid) return;

    setSubmitting(true);
    setError(null);

    const formatDateToISO = (dateStr: string | null | undefined) => {
      if (!dateStr) return undefined;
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
        bookingEntityType: 'AbroadDestination',
        entityId: destinationId,
        startDate: formatDateToISO(form.startDate) || '',
        endDate: formatDateToISO(computedEndDate),
        noOfAdults: form.noOfAdults,
        noOfChildren: form.noOfChildren,
        noOfElderly: form.noOfElderly,
        notes: form.notes || undefined,
        paymentMethod: 'Online',
      });

      const url = payRes.portal_url || payRes.portalUrl || payRes.invoice_url || payRes.url;
      if (!url) throw new Error(isRTL ? 'لم يتم استلام رابط الدفع' : 'No payment URL received');

      // احفظ بيانات مؤقتة لصفحة التأكيد
      try {
        sessionStorage.setItem('pendingTourBooking', JSON.stringify({
          bookingEntityType: 'AbroadDestination',
          tourName:    destination?.titleAr || destination?.title || '',
          guideName:   'منصة أبهى توب الإدارية',
          guideId:     null,
          roomId:      null,
          startDate:   form.startDate,
          endDate:     computedEndDate,
          totalPeople: form.noOfAdults + form.noOfChildren + form.noOfElderly,
          noOfAdults:  form.noOfAdults,
          noOfChildren: form.noOfChildren,
          noOfElderly: form.noOfElderly,
          // سعر الواجهة ثابت — لا يُضرب في عدد الأفراد
          totalAmount: price ?? null,
          destinationId,
        }));
      } catch (_) { /* sessionStorage unavailable */ }

      window.location.href = url;
    } catch (err: any) {
      console.error('Payment initiation failed:', err);
      const msg = err?.response?.data?.message || err?.response?.data || err?.message
        || (isRTL ? 'فشل إتمام الحجز، يرجى المحاولة مجدداً' : 'Booking failed, please try again');
      setError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      setSubmitting(false);
    }
  };


  return (
    <div className="bg-white rounded-3xl p-6 shadow-xl border border-gray-100 sticky top-24">
      <h3 className="text-xl font-black text-[#2d5016] mb-6 font-serif">
        {isRTL ? 'احجز رحلتك الآن' : 'Book Your Trip Now'}
      </h3>

      {error && (
        <div className="mb-6 p-4 bg-red-50 rounded-2xl flex items-start gap-3 border border-red-100">
          <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <p className="text-sm font-bold text-red-800">{error}</p>
        </div>
      )}

      <div className="space-y-6">
        {/* Two side-by-side date inputs */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>
              <Calendar className="w-3.5 h-3.5" />
              {isRTL ? 'تاريخ البدء' : 'Start Date'}
            </label>
            <input
              type="date"
              min={today()}
              value={form.startDate}
              onChange={(e) => {
                const s = e.target.value;
                setForm((f) => ({
                  ...f,
                  startDate: s,
                  endDate: durationDays ? addDays(s, durationDays) : (f.endDate <= s ? addDays(s, 1) : f.endDate),
                }));
              }}
              className={inputCls}
              style={{ colorScheme: 'light' }}
            />
          </div>
          <div>
            <label className={labelCls}>
              <Calendar className="w-3.5 h-3.5" />
              {isRTL ? 'تاريخ الانتهاء' : 'End Date'}
            </label>
            <input
              type="date"
              min={addDays(form.startDate, 1)}
              value={computedEndDate}
              onChange={(e) => !durationDays && setForm({ ...form, endDate: e.target.value })}
              disabled={!!durationDays}
              className={`${inputCls} ${durationDays ? 'opacity-60 cursor-not-allowed' : ''}`}
              style={{ colorScheme: 'light' }}
            />
          </div>
        </div>

        <div className="bg-gray-50 rounded-2xl p-2 border border-gray-100">
          <div className="px-3 pt-3 pb-1 border-b border-gray-200/50 mb-1">
            <label className={labelCls}>
              <Users className="w-3.5 h-3.5" />
              {isRTL ? 'عدد المسافرين' : 'Number of Travelers'}
            </label>
          </div>
          <div className="px-2">
            <Counter
              label={isRTL ? 'البالغين' : 'Adults'}
              icon={<PersonStanding className="w-4 h-4" />}
              value={form.noOfAdults}
              min={1}
              onChange={(v) => setForm({ ...form, noOfAdults: v })}
            />
            <Counter
              label={isRTL ? 'الأطفال' : 'Children'}
              icon={<Baby className="w-4 h-4" />}
              value={form.noOfChildren}
              onChange={(v) => setForm({ ...form, noOfChildren: v })}
            />
            <Counter
              label={isRTL ? 'كبار السن' : 'Elderly'}
              icon={<Users className="w-4 h-4" />}
              value={form.noOfElderly}
              onChange={(v) => setForm({ ...form, noOfElderly: v })}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>
            <FileText className="w-3.5 h-3.5" />
            {isRTL ? 'ملاحظات إضافية' : 'Additional Notes'}
          </label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder={isRTL ? 'أي طلبات خاصة؟' : 'Any special requests?'}
            className={`${inputCls} resize-none h-24`}
          />
        </div>



        <label className="flex items-start gap-3 cursor-pointer group p-2">
          <div className="relative flex items-center justify-center shrink-0 mt-0.5">
            <input
              type="checkbox"
              checked={agreedToPolicy}
              onChange={(e) => setAgreedToPolicy(e.target.checked)}
              className="peer sr-only"
            />
            <div className="w-5 h-5 border-2 border-gray-300 rounded-md peer-checked:bg-[#d4b26f] peer-checked:border-[#d4b26f] transition-all" />
            <svg className="absolute w-3 h-3 text-white opacity-0 peer-checked:opacity-100 transition-opacity pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={4}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <span className="text-xs font-bold text-gray-500 leading-relaxed transition-colors mt-0.5">
            {isRTL ? 'أوافق على ' : 'I agree to the '}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                setShowTerms(true);
              }}
              className="text-[#d4b26f] hover:text-[#c5a030] underline underline-offset-4 decoration-2 font-black mx-1"
            >
              {isRTL ? 'سياسة الإلغاء والشروط والأحكام' : 'cancellation policy and terms & conditions'}
            </button>
            {isRTL ? 'الخاصة بالرحلة.' : 'of the trip.'}
          </span>
        </label>

        <button
          onClick={handleSubmit}
          disabled={!isFormValid || submitting}
          className={`w-full py-4 rounded-xl font-black flex items-center justify-center gap-2 transition-all shadow-lg ${
            isFormValid && !submitting
              ? 'bg-[#d4b26f] hover:bg-[#c5a030] text-black shadow-yellow-500/20 hover:-translate-y-0.5'
              : 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'
          }`}
        >
          {submitting ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> {isRTL ? 'جاري التحويل للدفع...' : 'Redirecting to payment...'}</>
          ) : (
            <><CreditCard className="w-5 h-5" /> {isRTL ? 'احجز وادفع الآن' : 'Book & Pay Now'}</>
          )}
        </button>
      </div>

      {showTerms && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-lg w-full shadow-2xl relative animate-in fade-in zoom-in duration-200">
            <h3 className="text-xl font-black text-gray-900 mb-6 flex items-center justify-center gap-2">
              {isRTL ? 'الشروط والأحكام وسياسة الإلغاء' : 'Terms & Cancellation Policy'}
              <ShieldAlert className="w-5 h-5 text-[#d4b26f]" />
            </h3>
            
            <div className="space-y-4">
              <div className="bg-[#fff9eb] rounded-2xl p-4 flex gap-4">
                <span className="w-6 h-6 rounded-full bg-[#faedce] text-[#d4b26f] font-black flex items-center justify-center shrink-0 text-sm mt-0.5">1</span>
                <p className="text-sm font-bold text-gray-700 leading-relaxed mt-0.5">
                  {isRTL ? 'يحق للسائح استرداد كامل المبلغ المدفوع (100%) في حال إلغاء الحجز قبل 48 ساعة أو أكثر من موعد انطلاق الرحلة.' : 'The tourist is entitled to a full refund (100%) if the booking is canceled 48 hours or more before the trip departure.'}
                </p>
              </div>

              <div className="bg-[#fff9eb] rounded-2xl p-4 flex gap-4">
                <span className="w-6 h-6 rounded-full bg-[#faedce] text-[#d4b26f] font-black flex items-center justify-center shrink-0 text-sm mt-0.5">2</span>
                <p className="text-sm font-bold text-gray-700 leading-relaxed mt-0.5">
                  {isRTL ? 'في حال إلغاء الحجز خلال أقل من 48 ساعة من موعد انطلاق الرحلة، سيتم خصم 50% من إجمالي القيمة كرسوم إلغاء متأخرة.' : 'If canceled less than 48 hours before departure, 50% of the total value will be deducted as a late cancellation fee.'}
                </p>
              </div>
            </div>

            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setShowTerms(false)}
                className="px-6 py-2.5 rounded-full bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-700 font-bold flex items-center gap-2 transition-colors shadow-sm"
              >
                <X className="w-4 h-4" />
                {isRTL ? 'إغلاق' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AbroadDestinationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isRTL, t } = useLanguage();

  const [destination, setDestination] = useState<AbroadDestination | null>(null);
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<MediaGalleryItem | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchDestination = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await abroadDestinationService.getById(id);
        setDestination(data);
      } catch (err) {
        console.error('Failed to fetch destination details', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDestination();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf8f3]">
        <Header />
        <div className="flex flex-col items-center justify-center py-40">
          <Loader2 className="w-12 h-12 animate-spin text-[#2d5016] mb-4" />
          <p className="text-gray-400 font-bold">{isRTL ? 'جاري تحميل تفاصيل الرحلة...' : 'Loading trip details...'}</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!destination) {
    return (
      <div className="min-h-screen bg-[#faf8f3]">
        <Header />
        <div className="text-center py-40 px-4">
          <h2 className="text-3xl font-black text-gray-900 mb-4">{isRTL ? 'الرحلة غير موجودة' : 'Trip not found'}</h2>
          <button onClick={() => navigate('/abroad-destinations')} className="text-[#d4b26f] font-bold hover:underline">
            {isRTL ? 'العودة للرحلات الخارجية' : 'Back to Abroad Destinations'}
          </button>
        </div>
        <Footer />
      </div>
    );
  }

  const title = isRTL ? destination.titleAr : destination.titleEn;
  const description = isRTL ? destination.descriptionAr : destination.descriptionEn;
  const location = isRTL ? destination.locationAr : destination.locationEn;
  const activities = isRTL ? destination.activitiesAr : destination.activitiesEn;

  // Build gallery items — 'gallery' is the correct API field, photoUrl is the correct media field
  const rawGallery = destination.gallery ?? (destination as any).mediaGallery ?? [];
  const galleryItems: MediaGalleryItem[] = rawGallery
    .filter((g: any) => !!(g.photoUrl || g.fileUrl))
    .map((g: any) => ({
      id: g.id,
      photoUrl: g.photoUrl || g.fileUrl || '',
      title: g.title,
      mediaType: g.mediaType === 'Video' || g.mediaType === 1 ? 1 : 0,
    }));
  const whatsappNumber = "966537537213";
  const abroadMsg = encodeURIComponent(`مرحباً منصة أبها توب، أود الاستفسار عن تفاصيل الرحلة العالمية: (${destination.titleAr || 'الرحلة الدولية'})`);
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${abroadMsg}`;

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <SEO 
        title={`${title} - Abha Top Tours`} 
        description={description} 
        image={getFullImageUrl(destination.mainPhoto)} 
      />
      <Header />

      {/* ── Hero ── */}
      <section className="relative w-full h-[320px] md:h-[400px] overflow-hidden" dir={isRTL ? 'rtl' : 'ltr'}>
        {/* Background: video or image */}
        {(/\.(mp4|mov|webm|ogg)$/i.test(destination.mainPhoto || '') || (destination.mainPhoto || '').toLowerCase().includes('/video/')) ? (
          <video
            src={getFullImageUrl(destination.mainPhoto)}
            autoPlay loop muted playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full"
            style={{ backgroundImage: `url(${getFullImageUrl(destination.mainPhoto)})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 to-black/40" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end items-start pb-12">
          
          <button
            onClick={() => navigate(-1)}
            className={`inline-flex items-center gap-2 text-white mb-6 hover:opacity-80 transition-opacity ${isRTL ? 'flex-row-reverse' : ''}`}
            style={{ width: 'fit-content' }}>
            <ArrowLeft className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
            <span>{isRTL ? 'عودة' : 'Back'}</span>
          </button>
          
          <h1 className={`text-white mb-4 text-4xl md:text-5xl ${isRTL ? 'text-right' : ''}`}
            style={{ fontFamily: 'var(--font-serif)' }}>{title}</h1>
            
          <div className={`flex items-center gap-2 text-white ${isRTL ? 'flex-row-reverse' : ''}`}>
            <MapPin className="w-5 h-5" /><span>{location}</span>
          </div>

          <div className={`mt-4 flex flex-wrap items-center gap-4 ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div className="bg-[#d4af37] text-black px-5 py-2 rounded-full text-sm font-black flex items-baseline gap-1.5 shadow-lg">
              <span className="text-xs font-bold opacity-80 uppercase">{isRTL ? 'ريال' : 'SAR'}</span> {destination.price?.toLocaleString('en-US')}
            </div>
            {destination.durationInDays && String(destination.durationInDays).trim() !== '' && String(destination.durationInDays) !== '0' && String(destination.durationInDays) !== 'null' ? (
              <div className="bg-black/40 backdrop-blur-md text-white border border-white/20 px-5 py-2 rounded-full text-sm font-bold shadow-lg">
                {destination.durationInDays} {isRTL ? 'أيام' : 'Days'}
              </div>
            ) : null}
            <a 
              href={whatsappUrl}
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/20 text-white font-bold text-xs md:text-sm hover:bg-white/20 transition-all shadow-sm active:scale-95 mt-3"
            >
              <svg className="w-4 h-4 fill-current text-green-400" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
              </svg>
              <span>{isRTL ? 'استفسار عبر الواتساب' : 'WhatsApp Inquiry'}</span>
            </a>
          </div>
        </div>
      </section>

      <QattDivider />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
        {/* Full Width Section for Description and Activities */}
        <div className="w-full space-y-12">
          <section className="bg-white rounded-3xl p-8 md:p-10 shadow-sm border border-gray-100 w-full">
            <h2 className="text-2xl font-black text-[#2d5016] mb-6 font-serif flex items-center gap-3">
              <FileText className="w-6 h-6 text-[#d4b26f]" />
              {isRTL ? 'عن الرحلة' : 'About the Trip'}
            </h2>
            <p className="text-gray-600 leading-loose text-lg font-medium whitespace-pre-wrap">
              {description}
            </p>
          </section>

          {activities && activities.length > 0 && (
            <section className="w-full">
              <h2 className="text-2xl font-black text-gray-900 mb-6 font-serif px-2">
                {isRTL ? 'الأنشطة المتوفرة' : 'Available Activities'}
              </h2>
              <div className="flex flex-wrap gap-3">
                {activities.map((act, idx) => (
                  <span
                    key={idx}
                    className="px-5 py-3 bg-white rounded-xl shadow-sm border border-gray-100 font-bold text-gray-700 text-sm flex items-center gap-2 hover:-translate-y-1 hover:shadow-md transition-all cursor-default"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#d4b26f]" />
                    {act}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* 50/50 Split Section for Booking Form and Media Gallery */}
        <div className={`grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start ${isRTL ? '' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
          {/* Media Gallery – appears on RIGHT in Arabic (first in RTL flow) */}
          <div className="w-full" dir="ltr">
            {galleryItems.length > 0 ? (
              <section className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 overflow-hidden relative">
                <h2 className={`text-2xl font-black text-[#2d5016] mb-8 font-serif flex items-center gap-3 relative z-10 ${isRTL ? 'flex-row-reverse' : ''}`}>
                  <div className="w-10 h-10 rounded-xl bg-[#d4b26f]/15 flex items-center justify-center shrink-0">
                    <Images className="w-5 h-5 text-[#d4b26f]" />
                  </div>
                  {isRTL ? 'معرض الصور والفيديوهات' : 'Photos & Videos'}
                </h2>
                <div className="relative z-10 grid grid-cols-2 gap-3">
                  {galleryItems.map((item) => {
                    const isVid = item.mediaType === 1 || /\.(mp4|mov|webm|ogg)$/i.test(item.photoUrl || '');
                    const src = getFullImageUrl(item.photoUrl || '');
                    return (
                      <div
                        key={item.id}
                        onClick={() => !isVid && setLightbox(item)}
                        className={`relative overflow-hidden rounded-2xl bg-black aspect-video group ${!isVid ? 'cursor-pointer' : ''}`}
                      >
                        {isVid ? (
                          <video
                            src={src}
                            controls
                            playsInline
                            preload="metadata"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <img
                            src={src}
                            alt={item.title || (isRTL ? 'صورة من الرحلة' : 'Trip image')}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            loading="lazy"
                            onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                          />
                        )}
                        {item.title && (
                          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-3 py-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <p className="text-white text-xs font-semibold truncate">{item.title}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : (
              <div className="bg-white rounded-3xl p-10 border border-gray-100 h-full flex flex-col items-center justify-center gap-4 text-center min-h-[300px]">
                <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center">
                  <Images className="w-8 h-8 text-gray-300" />
                </div>
                <p className="text-gray-400 font-bold text-base">
                  {isRTL ? 'لا توجد صور إضافية لهذه الرحلة حالياً' : 'No additional media available for this trip yet.'}
                </p>
              </div>
            )}
          </div>

          {/* Booking Form – appears on LEFT in Arabic (second in RTL flow) */}
          <div className="w-full relative">
            <BookingForm 
              destinationId={destination.id} 
              durationDays={destination.durationInDays}
              price={destination.price}
              isRTL={isRTL} 
              title={title} 
            />
          </div>
        </div>
      </main>

      <LocationSection />
      <Footer />

      {/* ── Lightbox ── */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shadow-lg border border-white/10"
            onClick={() => setLightbox(null)}
          >
            <X className="w-6 h-6 text-white" />
          </button>
          <img
            src={getFullImageUrl(lightbox.photoUrl || lightbox.fileUrl || '')}
            alt={lightbox.title || ''}
            className="max-w-[90vw] max-h-[88vh] object-contain rounded-2xl shadow-2xl animate-in zoom-in duration-200"
            onClick={(e) => e.stopPropagation()}
          />
          {lightbox.title && (
            <div
              className="absolute bottom-6 inset-x-0 text-center px-4"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="text-white font-bold text-lg drop-shadow-md bg-black/40 inline-block px-4 py-1.5 rounded-full backdrop-blur-md">
                {lightbox.title}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
