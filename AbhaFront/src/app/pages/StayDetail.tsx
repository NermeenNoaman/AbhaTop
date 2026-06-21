import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import SEO from '../components/SEO';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import {
  MapPin, ArrowLeft, CreditCard, Users, Calendar,
  X, Loader2, Baby, PersonStanding, FileText, CheckCircle, Images,
  ShieldAlert, Lock, Play
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getHeritageStayById, HeritageStayResponseDto,
  getStayPhotos, uploadStayMedia, StayPhotoItem
} from '../services/heritageStayService';
import { paymentApi } from '../services/paymentService';
import api, { getFullImageUrl } from '../services/api';
import MediaGalleryGrid, { MediaGalleryItem } from '../components/MediaGalleryGrid';
import { UploadCloud } from 'lucide-react';

// ————————————————————————————————————————————————————————————————————————————————————
const today = () => new Date().toISOString().split('T')[0];
const addDays = (dateStr: string, n: number) => {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().split('T')[0];
};
const diffDays = (start: string, end: string) =>
  Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86400000));

const FALLBACK: Record<string, HeritageStayResponseDto> = {
  '1': {
    id: 1,
    titleEn: 'Mountain View Lodge', titleAr: 'نزل إطلالة الجبل',
    locationEn: 'Aseer, Aseer, Aseer', locationAr: 'عسير، عسير، عسير',
    mainImage: 'https://images.unsplash.com/photo-1758552883709-e93f25b6011c?w=1080',
    pricePerNight: 450, maxGuests: 6, isAvailable: true,
    descriptionEn: 'A traditional stone house meticulously restored to preserve its historical charm.',
    descriptionAr: 'بيت حجر تقليدي تم ترميمه بدقة للحفاظ على سحره التاريخي مع توفير وسائل الراحة الحديثة.',
    photoUrls: []
  }
};

interface BookingForm {
  startDate: string; endDate: string;
  noOfAdults: number; noOfChildren: number; noOfElderly: number;
  notes: string;
}
type FlowStep = 'form' | 'submitting';

// ————————————————————————————————————————————————————————————————————————————————————
function Counter({ label, icon, value, min = 0, onChange }: {
  label: string; icon: React.ReactNode; value: number; min?: number; onChange: (v: number) => void;
}) {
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

// ————————————————————————————————————————————————————————————————————————————————————
export default function StayDetail() {
  const { id } = useParams();
  const { isRTL } = useLanguage();
  const navigate = useNavigate();

  const [stay, setStay] = useState<HeritageStayResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);

  // — Gallery state —
  const [stayPhotos, setStayPhotos] = useState<StayPhotoItem[]>([]);
  const [photosLoading, setPhotosLoading] = useState(false);

  // — Admin upload state —
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploading, setUploading] = useState(false);

  // — Role check — userRole is stored lowercase by saveAuthToStorage —
  // Fallback reads userRoleRaw (original case) and normalises it.
  const storedRole = (
    localStorage.getItem('userRole') ||
    localStorage.getItem('userRoleRaw') ||
    ''
  ).toLowerCase().trim();
  const canUpload = storedRole === 'admin' || storedRole === 'employee';

  const [step, setStep] = useState<FlowStep>('form');
  const [formError, setFormError] = useState<string | null>(null);
  const [agreedToPolicy, setAgreedToPolicy] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<BookingForm>({
    startDate: today(), endDate: addDays(today(), 1),
    noOfAdults: 2, noOfChildren: 0, noOfElderly: 0, notes: '',
  });

  useEffect(() => {
    window.scrollTo(0, 0);
    (async () => {
      try {
        setLoading(true);
        if (!id) return;
        const data = await getHeritageStayById(Number(id));
        setStay(data);
        // — Fetch gallery photos —
        try {
          setPhotosLoading(true);
          const photos = await getStayPhotos(Number(id));
          setStayPhotos(Array.isArray(photos) ? photos : []);
        } catch { setStayPhotos([]); }
        finally { setPhotosLoading(false); }
      } catch {
        setStay(FALLBACK[id || '1'] || FALLBACK['1']);
        setUsingFallback(true);
      } finally { setLoading(false); }
    })();
  }, [id]);

  const handleUploadStayMedia = async () => {
    if (!uploadFile || !id) return;
    try {
      setUploading(true);
      await uploadStayMedia(Number(id), uploadFile, uploadTitle, uploadDesc);
      setUploadFile(null); setUploadTitle(''); setUploadDesc('');
      const photos = await getStayPhotos(Number(id));
      setStayPhotos(Array.isArray(photos) ? photos : []);
    } catch (err: any) {
      const msg = err?.response?.data?.message ||
        (typeof err?.response?.data === 'string' ? err.response.data : null) ||
        err?.message || 'فشل رفع الملف';
      window.alert(`خطأ في الرفع: ${msg}`);
    } finally { setUploading(false); }
  };

  const nights = diffDays(form.startDate, form.endDate);
  const estimatedTotal = nights * (stay?.pricePerNight ?? 0);

  const validate = (): string | null => {
    if (!form.startDate) return isRTL ? 'يرجى اختيار تاريخ البدء' : 'Please select a start date';
    if (!form.endDate) return isRTL ? 'يرجى اختيار تاريخ المغادرة' : 'Please select end date';
    if (form.startDate < today()) return isRTL ? 'تاريخ البدء لا يمكن أن يكون في الماضي' : 'Start date cannot be in the past';
    if (form.endDate <= form.startDate) return isRTL ? 'تاريخ المغادرة يجب أن يكون بعد تاريخ البدء بيوم على الأقل' : 'End date must be after start';
    if (form.noOfAdults < 1) return isRTL ? 'يجب وجود بالغ واحد على الأقل' : 'At least 1 adult required';
    return null;
  };

  const handleBooking = async () => {
    if (localStorage.getItem('isLoggedIn') !== 'true') { navigate('/login'); return; }
    if (!stay) return;
    if (!agreedToPolicy) {
      setFormError(isRTL ? 'يجب الموافقة على شروط الإقامة وسياسة الإلغاء أولاً' : 'You must agree to the accommodation terms and policy first');
      return;
    }
    const validErr = validate();
    if (validErr) { setFormError(validErr); return; }

    setFormError(null);
    setStep('submitting');

    /**
     * تحويل التاريخ إلى YYYY-MM-DD بدون استخدام new Date() لتجنب مشكلة timezone shift.
     * new Date("2026-06-19") تُفسَّر كـ UTC منتصف الليل، وفي التوقيت المحلي (+3)
     * تصبح 2026-06-18T21:00 → يعطي getDate() = 18 بدل 19.
     * الحل: تقسيم الـ string مباشرةً إذا كان بصيغة YYYY-MM-DD بالفعل.
     */
    const formatDateToISO = (dateStr: string): string => {
      if (!dateStr) return '';
      // إذا كان بصيغة YYYY-MM-DD بالفعل أعده كما هو بدون أي تحويل
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
        return dateStr.trim();
      }
      // صيغ أخرى (MM/DD/YYYY مثلاً): نحوّلها يدوياً بدون timezone
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const year = d.getUTCFullYear();
      const month = String(d.getUTCMonth() + 1).padStart(2, '0');
      const day = String(d.getUTCDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };

    try {
      // ── STEP 1: إنشاء الحجز ──────────────────────────────────────────────
      // POST /Bookings/heritagestay — الـ DTO يطلب جميع حقول الحجز بما فيها PaymentMethod
      const bookingPayload = {
        HeritageStayId: Number(stay.id),
        StartDate:      formatDateToISO(form.startDate),
        EndDate:        formatDateToISO(form.endDate),
        NoOfAdults:     Math.max(1, Number(form.noOfAdults)  || 1),
        NoOfChildren:   Number(form.noOfChildren) || 0,
        NoOfElderly:    Number(form.noOfElderly)  || 0,
        Notes:          form.notes || '',
        PaymentMethod:  'Online',
      };

      // DEBUG — تحقق من الـ payload في Console قبل الإرسال
      console.log('[HeritageStay Booking] bookingPayload ->', JSON.stringify(bookingPayload));

      // baseURL = '.../api/api' → endpoint بدون /api prefix إضافي
      const checkResponse = await api.post('/Bookings/heritagestay', bookingPayload);

      // Only proceed to payment when the availability check explicitly returns 200
      if (checkResponse.status !== 200) {
        throw new Error(
          isRTL
            ? 'تعذّر التحقق من إتاحة النُزل، يرجى المحاولة مجدداً'
            : 'Availability check failed, please try again'
        );
      }

      // ── STEP 2: Initiate payment ─────────────────────────────────────────
      // Backend creates the actual booking record ONLY after payment succeeds.
      const paymentResponse = await api.post('/Payment/initiate', {
        type:              'Booking',
        bookingEntityType: 'HeritageStay',
        entityId:          Number(stay.id),
        startDate:         formatDateToISO(form.startDate),
        endDate:           formatDateToISO(form.endDate),
        noOfAdults:        Number(form.noOfAdults),
        noOfChildren:      Number(form.noOfChildren),
        noOfElderly:       Number(form.noOfElderly),
        notes:             form.notes || '',
        paymentMethod:     'Online',
      });

      const payData = typeof paymentResponse.data === 'string'
        ? JSON.parse(paymentResponse.data)
        : paymentResponse.data;

      const url = payData?.portal_url || payData?.portalUrl
               || payData?.invoice_url || payData?.invoiceUrl
               || payData?.url;

      if (!url) throw new Error(isRTL ? 'لم يتم استلام رابط الدفع' : 'No payment URL received');

      // احفظ بيانات مؤقتة لصفحة التأكيد
      try {
        sessionStorage.setItem('pendingTourBooking', JSON.stringify({
          tourName:   stay.titleAr || stay.titleEn || '',
          guideName:  null,
          guideId:    null,
          roomId:     null,
          startDate:  form.startDate,
          endDate:    form.endDate,
          totalPeople: form.noOfAdults + form.noOfChildren + form.noOfElderly,
          noOfAdults:  form.noOfAdults,
          noOfChildren: form.noOfChildren,
          noOfElderly: form.noOfElderly,
        }));
      } catch (_) { /* sessionStorage unavailable */ }

      window.location.href = url;

    } catch (err: any) {
      // ── STEP 3: Handle errors — 409 stops everything ─────────────────────
      if (err?.response?.status === 409) {
        setFormError(
          isRTL
            ? 'عذراً، هذا النُزل الريفي محجوز بالفعل خلال الفترات المختارة، يرجى اختيار تواريخ أخرى!'
            : 'Sorry, this heritage stay is already booked for the selected dates. Please choose different dates!'
        );
        setStep('form');
        return; // ❌ Hard stop — never reaches payment
      }

      // Any other error — show message and reset
      const msg = err?.response?.data?.message
               || (typeof err?.response?.data === 'string' ? err.response.data : null)
               || err?.message
               || (isRTL ? 'حدث خطأ، يرجى المحاولة مجدداً' : 'An error occurred, please try again');
      setFormError(typeof msg === 'string' ? msg : JSON.stringify(msg));
      setStep('form');
    }
  };



  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#faf8f3]"><Loader2 className="w-12 h-12 animate-spin text-[#2d5016]" /></div>;
  if (!stay) return <div className="min-h-screen flex items-center justify-center bg-[#faf8f3]"><h2 className="text-2xl font-bold text-gray-500">Not found</h2></div>;

  // — Resolve gallery from API response — supports both PascalCase and camelCase —
  // Backend may return MediaGallery (PascalCase) or mediaGallery (camelCase)
  const rawGallery: Array<{ id: number; photoUrl?: string; PhotoUrl?: string; title?: string; description?: string; mediaType?: 0 | 1 }> | undefined =
    (stay as any).MediaGallery?.length
      ? (stay as any).MediaGallery
      : (stay as any).mediaGallery?.length
        ? (stay as any).mediaGallery
        : undefined;

  const mediaGallery: MediaGalleryItem[] = rawGallery
    ? rawGallery.map(item => ({
        id: item.id,
        photoUrl: item.photoUrl || item.PhotoUrl || '',   // ✅ handle PhotoUrl PascalCase
        title: item.title,
        description: item.description,
        mediaType: item.mediaType,
      }))
    : [
        ...(stay.mainImage ? [{ id: 0, photoUrl: stay.mainImage }] : []),
        ...(stay.photoUrls?.map((p, i) => ({ id: i + 1, photoUrl: p })) ?? []),
      ];

  // Legacy lightbox still used inside the two-column section for quick preview
  const galleryImages = [
    ...(stay.mainImage ? [getFullImageUrl(stay.mainImage)] : []),
    ...(stay.photoUrls?.map(p => getFullImageUrl(p)) ?? []),
  ];

  // — Also seed stayPhotos from MediaGallery if the dedicated /photos endpoint returned nothing —
  // (runs once after stay is set)
  if (stayPhotos.length === 0 && mediaGallery.length > 0 && !photosLoading) {
    // convert MediaGalleryItem → StayPhotoItem shape so the gallery grid renders immediately
    // without waiting for a second network call
    setStayPhotos(
      mediaGallery.map(g => ({
        id: g.id,
        photoUrl: g.photoUrl,
        title:    (g as any).title,
        description: (g as any).description,
        mediaType: (g as any).mediaType,
      }))
    );
  }


  const inputCls = `w-full px-3 py-2.5 rounded-xl border-2 border-gray-100 outline-none focus:border-[#d4b26f] transition-all font-bold bg-gray-50 text-gray-800 text-sm`;
  const labelCls = `text-[11px] font-black text-[#2d5016] uppercase tracking-wider mb-1.5 flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`;

  // Derived: is date range valid?
  const dateRangeValid =
    !!form.startDate &&
    form.startDate >= today() &&
    !!form.endDate &&
    form.endDate > form.startDate;

  const canSubmit = agreedToPolicy && dateRangeValid;

  const whatsappNumber = "966537537213";
  const stayMsg = encodeURIComponent(`مرحباً منصة أبها توب، أود الاستفسار عن حجز وإتاحة النُزل الريفي: (${stay.titleAr || 'نُزل ريفي'})`);
  const stayWhatsappUrl = `https://wa.me/${whatsappNumber}?text=${stayMsg}`;

  return (
    <div className="min-h-screen pb-20" style={{ backgroundColor: '#faf8f3' }}>
      <SEO 
        title={isRTL ? stay.titleAr : stay.titleEn} 
        description={isRTL ? stay.descriptionAr?.substring(0, 160) : stay.descriptionEn?.substring(0, 160)} 
        image={stay.mainImage ? getFullImageUrl(stay.mainImage) : undefined} 
      />
      <Header />

      {usingFallback && (
        <div className="bg-amber-50 border-b border-amber-200 py-2 text-center text-amber-700 text-sm font-bold">
          {isRTL ? '⚠️ بيانات محلية' : '⚠️ Local data'}
        </div>
      )}

      {/* Hero */}
      <section className="relative w-full h-[320px] md:h-[400px] overflow-hidden">
        <img src={stay.mainImage ? getFullImageUrl(stay.mainImage) : ''} className="w-full h-full object-cover" alt="" />
        <div className="absolute inset-0 bg-black/45" />
        <div className="absolute bottom-0 left-0 right-0 z-20 p-6 md:p-10"
          style={{ background: 'linear-gradient(to top,rgba(0,0,0,0.85),transparent)' }}>
          <div className="max-w-7xl mx-auto" dir={isRTL ? 'rtl' : 'ltr'}>
            <h1 className="text-2xl md:text-4xl font-black text-white mb-3" style={{ fontFamily: 'var(--font-serif)' }}>
              {isRTL ? stay.titleAr : stay.titleEn}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              {/* Location — prominent pill badge */}
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full"
                style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(8px)', border: '1px solid rgba(255,255,255,0.25)' }}>
                <MapPin className="w-4 h-4 text-orange-400 shrink-0" />
                <span className="text-white font-bold text-base tracking-wide">
                  {isRTL ? stay.locationAr : stay.locationEn}
                </span>
              </div>
              <a 
                href={stayWhatsappUrl}
                target="_blank" 
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-black/20 backdrop-blur-md border border-white/10 text-white font-bold text-sm hover:bg-black/35 transition-all shadow-sm active:scale-95"
              >
                <svg className="w-4 h-4 fill-current text-green-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                </svg>
                <span>{isRTL ? 'تواصل للاستفسار' : 'Contact for Inquiry'}</span>
              </a>
            </div>
          </div>
        </div>
        <div className="absolute top-6 left-0 right-0 z-30 max-w-7xl mx-auto px-4">
          <Link to="/heritage-stays"
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/90 backdrop-blur-md shadow-lg text-gray-800 hover:bg-white transition-all hover:scale-105 text-sm font-bold ${isRTL ? 'flex-row-reverse ml-auto' : ''}`}
            style={{ width: 'fit-content' }}>
            <ArrowLeft className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
            {isRTL ? 'العودة لقائمة النزل' : 'Back to Listings'}
          </Link>
        </div>
      </section>

      <QattDivider />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10" dir={isRTL ? 'rtl' : 'ltr'}>

        {/* — 1. DESCRIPTION — full width top — */}
        <div className="mb-10" dir={isRTL ? 'rtl' : 'ltr'}>
          <h2 className={`text-2xl font-black mb-4 flex items-center gap-3 ${isRTL ? 'justify-end flex-row-reverse' : ''}`}
            style={{ color: '#2d5016' }}>
            {isRTL ? 'عن هذا النزل التاريخي' : 'About this Historic Stay'}
            <div className="w-10 h-10 rounded-xl bg-[#2d5016]/10 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-[#2d5016]" />
            </div>
          </h2>
          <p className={`text-base text-gray-700 leading-loose ${isRTL ? 'text-right' : 'text-left'}`}
            style={{ fontFamily: 'var(--font-sans)' }}>
            {isRTL
              ? `${stay.descriptionAr} اكتشف روعة التراث العسيري في هذا النزل الفريد الذي يجمع بين أصالة الحجر وعبق الماضي، إذ تطل نوافذه على مناظر طبيعية خلابة وجبال شاهقة ذات خضرة دائمة. صُمِّم هذا المكان ليمنحك إقامة لا تُنسى بعيداً عن صخب المدينة، حيث الهواء النقي والضيافة العسيرية الأصيلة ترحِّب بك في كل زاوية.`
              : `${stay.descriptionEn} Nestled in the heart of the Asir highlands, this unique heritage stay offers a rare window into centuries-old traditions. Wake up to breathtaking mountain views, enjoy authentic Asiri hospitality, and immerse yourself in a landscape of lush terraced gardens and ancient stone architecture.`}
          </p>
        </div>

        {/* — 2. TWO COLUMNS: Gallery (left) + Booking Card (right) — */}
        <div className="flex flex-col lg:flex-row gap-8 items-stretch mb-10">

          {/* ▮▮▮▮ LEFT: Media Gallery — reads stayPhotos from GET /photos ▮▮▮▮ */}
          <div className="w-full lg:w-[55%] h-full rounded-2xl shadow-xl border-2 border-white overflow-hidden bg-white">
            {/* Header completely removed as requested */}
            {photosLoading ? (
              <div className="flex items-center justify-center h-56 rounded-2xl bg-gray-50">
                <Loader2 className="w-8 h-8 animate-spin text-[#d4af37]" />
              </div>
            ) : stayPhotos.length > 0 ? (
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto custom-scrollbar" style={{ maxHeight: '500px' }}>
                {stayPhotos.map((item) => {
                  const url = getFullImageUrl(item.photoUrl);
                  const isVid = item.mediaType === 1 || /\.(mp4|mov|webm|ogg)$/i.test(item.photoUrl || '');
                  return (
                    <div
                      key={item.id}
                      className="w-full h-[200px] md:h-[240px] rounded-2xl overflow-hidden shadow-sm relative cursor-pointer group"
                      onClick={() => setLightboxImg(url)}
                    >
                      {isVid ? (
                        <video
                          src={url}
                          className="w-full h-full object-cover pointer-events-none focus:outline-none"
                          preload="metadata"
                        />
                      ) : (
                        <img
                          src={url}
                          alt={item.title || ''}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                      
                      {/* Play Button Overlay for Videos */}
                      {isVid && (
                        <div className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                          <div className="w-14 h-14 rounded-full bg-white/20 backdrop-blur-sm group-hover:bg-white/40 flex items-center justify-center transition-all duration-300">
                            <Play className="w-6 h-6 text-white ml-1" />
                          </div>
                        </div>
                      )}
                      
                      {/* Title Overlay */}
                      {item.title && (
                        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent px-4 pt-6 pb-3">
                          <p className="text-white text-sm font-semibold">{item.title}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Fallback: show main image if no photos fetched yet */
              stay.mainImage ? (
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div
                    className="w-full h-[200px] md:h-[240px] rounded-2xl overflow-hidden shadow-sm relative cursor-pointer group"
                    onClick={() => setLightboxImg(getFullImageUrl(stay.mainImage!))}
                  >
                    <img src={getFullImageUrl(stay.mainImage)} alt=""
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-[240px] m-4 rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200">
                  <p className="text-gray-400 text-sm">{isRTL ? 'لا توجد صور بعد' : 'No photos yet'}</p>
                </div>
              )
            )}

            {/* Admin upload panel inline (below thumbnails) */}
            {canUpload && (
              <details className="mt-4 bg-white rounded-2xl border border-[#d4b26f]/20 shadow-sm overflow-hidden">
                <summary className="px-5 py-3 cursor-pointer text-sm font-bold text-gray-700 flex items-center gap-2 list-none select-none">
                  <UploadCloud className="w-4 h-4 text-[#d4b26f]" />
                  {isRTL ? 'رفع صورة / فيديو جديد' : 'Upload New Media'}
                </summary>
                <div className="px-5 pb-5 pt-2 space-y-3">
                  <label className="block w-full border-2 border-dashed border-[#d4b26f]/40 rounded-xl p-4 text-center cursor-pointer hover:bg-[#d4b26f]/5 transition-colors">
                    <UploadCloud className="w-6 h-6 text-[#d4b26f] mx-auto mb-1" />
                    {uploadFile
                      ? <p className="text-sm font-semibold text-slate-700 truncate">{uploadFile.name}</p>
                      : <p className="text-sm text-slate-500">{isRTL ? 'اختر صورة أو فيديو' : 'Choose image or video'}</p>
                    }
                    <input type="file" accept="image/*,video/*" className="hidden"
                      onChange={e => setUploadFile(e.target.files?.[0] ?? null)} />
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <input value={uploadTitle} onChange={e => setUploadTitle(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-[#d4b26f]"
                      placeholder={isRTL ? 'العنوان (اختياري)' : 'Title (optional)'} />
                    <input value={uploadDesc} onChange={e => setUploadDesc(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-gray-200 text-sm outline-none focus:border-[#d4b26f]"
                      placeholder={isRTL ? 'الوصف (اختياري)' : 'Description (optional)'} />
                  </div>
                  <button onClick={handleUploadStayMedia} disabled={!uploadFile || uploading}
                    className="w-full py-2 rounded-xl text-white text-sm font-semibold bg-gradient-to-r from-[#c5a45e] to-[#d4b26f] hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                    {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
                    {isRTL ? 'رفع وحفظ' : 'Upload'}
                  </button>
                </div>
              </details>
            )}
          </div>

          {/* RIGHT: Booking Form */}
          <div className="w-full lg:w-[45%]">
            <div className="bg-white rounded-3xl shadow-2xl border border-[#d4af37]/20 overflow-hidden">

              <div className="px-6 pt-6 pb-4 border-b border-gray-100"
                style={{ background: 'linear-gradient(135deg,#f0fdf4,#faf8f3)' }}>
                <div className="flex flex-col items-center justify-center text-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#2d5016] flex items-center justify-center shadow shrink-0">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black text-[#2d5016]"
                      style={{ fontFamily: 'var(--font-serif)' }}>
                      {isRTL ? 'تفاصيل الحجز' : 'Booking Details'}
                    </h2>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {isRTL ? 'أدخل التفاصيل وانتقل للدفع الآمن' : 'Enter details & proceed to secure payment'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="px-6 py-6">
                {localStorage.getItem('isLoggedIn') !== 'true' ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-5 text-center">
                    <div className="w-16 h-16 rounded-full bg-amber-50 flex items-center justify-center">
                      <Lock className="w-8 h-8 text-[#d4b26f]" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-800 mb-2">{isRTL ? 'تسجيل الدخول مطلوب' : 'Login Required'}</h3>
                      <p className="text-sm text-gray-500 mb-6 px-4">{isRTL ? 'يرجى تسجيل الدخول أو إنشاء حساب جديد لتتمكن من إتمام عملية الحجز' : 'Please log in or create an account to proceed with the booking.'}</p>
                      <button onClick={() => navigate('/login')} className="px-8 py-3 rounded-xl text-white font-bold bg-gradient-to-r from-[#c5a45e] to-[#d4b26f] hover:opacity-90 transition-all shadow-md">
                        {isRTL ? 'تسجيل الدخول الآن' : 'Log In Now'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>                {/* Submitting */}
                {step === 'submitting' && (
                  <div className="flex flex-col items-center justify-center py-14 gap-4">
                    <div className="w-16 h-16 rounded-full bg-[#2d5016]/10 flex items-center justify-center">
                      <Loader2 className="w-8 h-8 text-[#2d5016] animate-spin" />
                    </div>
                    <p className="text-base font-black text-[#2d5016]">
                      {isRTL ? 'جاري تجهيز الحجز...' : 'Preparing booking...'}
                    </p>
                    <p className="text-xs text-gray-400">{isRTL ? 'سيتم تحويلك لبوابة الدفع' : 'Redirecting to payment'}</p>
                  </div>
                )}

                  {step === 'form' && (
                    <div className="space-y-5">

                      {/* Dates row */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className={labelCls}>
                            <Calendar className="w-3.5 h-3.5 text-[#d4b26f]" />
                            {isRTL ? 'تاريخ الوصول' : 'Start Date'}
                          </label>
                          <input type="date" className={inputCls} min={today()} value={form.startDate}
                            onChange={e => {
                              const s = e.target.value;
                              setForm(f => ({ ...f, startDate: s, endDate: f.endDate <= s ? addDays(s, 1) : f.endDate }));
                            }} />
                        </div>
                        <div>
                          <label className={labelCls}>
                            <Calendar className="w-3.5 h-3.5 text-[#d4b26f]" />
                            {isRTL ? 'تاريخ المغادرة' : 'End Date'}
                          </label>
                          <input type="date" className={inputCls} min={addDays(form.startDate, 1)} value={form.endDate}
                            onChange={e => setForm(f => ({ ...f, endDate: e.target.value }))} />
                        </div>
                      </div>

                      {/* Guests */}
                      <div>
                        <p className={`text-[11px] font-black text-[#2d5016] uppercase tracking-wider mb-4 flex items-center gap-1.5 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <Users className="w-3.5 h-3.5" />{isRTL ? 'عدد الضيوف' : 'Guests'}
                        </p>
                        <div className="flex flex-col bg-slate-50 rounded-2xl px-4 border border-slate-100">
                          <Counter label={isRTL ? 'بالغين' : 'Adults'} icon={<Users className="w-3 h-3" />}
                            value={form.noOfAdults} min={1} onChange={v => setForm(f => ({ ...f, noOfAdults: v }))} />
                          <Counter label={isRTL ? 'أطفال' : 'Children'} icon={<Baby className="w-3 h-3" />}
                            value={form.noOfChildren} min={0} onChange={v => setForm(f => ({ ...f, noOfChildren: v }))} />
                          <Counter label={isRTL ? 'كبار سن' : 'Elderly'} icon={<PersonStanding className="w-3 h-3" />}
                            value={form.noOfElderly} min={0} onChange={v => setForm(f => ({ ...f, noOfElderly: v }))} />
                        </div>
                      </div>

                      {/* Notes */}
                      <div>
                        <label className={labelCls}>
                          <FileText className="w-3.5 h-3.5" />{isRTL ? 'ملاحظات (اختياري)' : 'Notes (optional)'}
                        </label>
                        <textarea className={`${inputCls} resize-none`} rows={3} maxLength={500}
                          placeholder={isRTL ? 'أي طلبات خاصة...' : 'Any special requests...'}
                          value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                        <p className={`text-[10px] text-gray-400 mt-0.5 ${isRTL ? 'text-left' : 'text-right'}`}>{form.notes.length}/500</p>
                      </div>

                      {/* —————————————————————————————— */}
                      {/* Checkbox + Terms Link                       */}
                      {/* —————————————————————————————— */}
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

                          {/* Label with gold hyperlink */}
                          <span className={`text-xs text-gray-600 leading-snug ${isRTL ? 'text-right' : ''}`}>
                            {isRTL ? (
                              <>
                                أوافق على{' '}
                                <button
                                  type="button"
                                  onClick={e => { e.preventDefault(); setIsModalOpen(true); }}
                                  className="text-[#d4b26f] font-medium underline underline-offset-2 hover:text-[#c5a45e] transition-colors"
                                >
                                  الشروط والأحكام
                                </button>
                                {' '}الخاصة بالحجز{' '}
                                <span className="text-red-500">*</span>
                              </>
                            ) : (
                              <>
                                I agree to the{' '}
                                <button
                                  type="button"
                                  onClick={e => { e.preventDefault(); setIsModalOpen(true); }}
                                  className="text-[#d4b26f] font-medium underline underline-offset-2 hover:text-[#c5a45e] transition-colors"
                                >
                                  Terms &amp; Conditions
                                </button>
                                {' '}of the booking{' '}
                                <span className="text-red-500">*</span>
                              </>
                            )}
                          </span>
                        </label>
                      </div>

                      {/* Error */}
                      {formError && (
                        <div className={`flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <X className="w-4 h-4 shrink-0 mt-0.5" /><p className="font-bold">{formError}</p>
                        </div>
                      )}

                      {/* Submit — Gold Gradient */}
                      <button
                        onClick={handleBooking}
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

                      {/* Terms Modal — Heritage Stay */}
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
                                {isRTL ? 'شروط وسياسة إقامة النزل الريفية' : 'Heritage Stay Accommodation Policy'}
                              </h3>
                            </div>

                            {/* Clauses */}
                            <div className="space-y-3">
                              {(isRTL ? [
                                'تخضع الحجوزات لسياسة الإشغال الفوري وتأكيد التواريخ؛ يرجى الالتزام بمواعيد تسجيل الوصول والمغادرة المحددة في الفاتورة.',
                                'في حال الإلغاء قبل موعد الحجز بـ 48 ساعة يتم استرداد المبلغ، وخلاف ذلك يتم تطبيق رسوم الإشغال حسب لوائح النزل المستضيف.',
                              ] : [
                                'Bookings are subject to immediate occupancy and fixed dates; please adhere to the check-in and check-out times specified on the invoice.',
                                'Cancellations made 48 hours before the check-in date are eligible for a refund; otherwise, occupancy fees apply according to host regulations.',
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
                  )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* — 3. MAP — */}
        <div className="max-w-4xl mx-auto bg-white rounded-3xl shadow-xl p-4 overflow-hidden">
          <h3 className={`text-xl font-black mb-4 ${isRTL ? 'text-right' : ''}`} style={{ color: '#2d5016' }}>
            {isRTL ? 'موقع الإقامة' : 'Location on Map'}
          </h3>
          <div className="w-full h-[400px] rounded-2xl overflow-hidden border-2 border-gray-50">
            <iframe
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d60566.25597970425!2d42.4578130836104!3d18.235948332997193!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x15e84f7065997237%3A0x673946001047190e!2sAbha%20Saudi%20Arabia!5e0!3m2!1sen!2sus!4v1712534400000"
              width="100%" height="100%" style={{ border: 0 }}
              allowFullScreen loading="lazy" referrerPolicy="no-referrer-when-downgrade" title="Map" />
          </div>
        </div>

      </div>

      {/* Lightbox */}
      {lightboxImg && (
        <div className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}>
          <button className="absolute top-6 right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors z-50"
            onClick={() => setLightboxImg(null)}>
            <X className="w-6 h-6" />
          </button>
          
          {/\.(mp4|mov|webm|ogg)$/i.test(lightboxImg) ? (
            <video 
              src={lightboxImg} 
              controls autoPlay 
              className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl focus:outline-none"
              onClick={e => e.stopPropagation()} 
            />
          ) : (
            <img 
              src={lightboxImg} 
              className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain" 
              alt=""
              onClick={e => e.stopPropagation()} 
            />
          )}
        </div>
      )}

      <Footer />
    </div>
  );
}
