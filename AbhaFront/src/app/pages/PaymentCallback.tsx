import { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, Loader2, RefreshCw, MapPin, User, Calendar, Users, CreditCard, MessageCircle, Home, Compass } from 'lucide-react';
import { paymentApi } from '../services/paymentService';
import { clearCart } from '../services/cartService';

type PageState = 'loading' | 'success' | 'error' | 'no-id';

const REDIRECT_SECONDS = 10; // slightly longer so user can read tour details

// ─── Tour booking snapshot (saved in DestinationDetail before redirect) ────────
interface TourBookingSnapshot {
  bookingNumber: number;
  bookingEntityType?: 'AbroadDestination' | 'Destination' | 'HeritageStay';
  tourName: string;
  guideName: string;
  guideId: number | null;
  roomId: number | null;
  startDate: string;
  endDate: string | null;
  totalPeople: number;
  noOfAdults: number;
  noOfChildren: number;
  noOfElderly: number;
  totalAmount: number | null;
  destinationId: number | null;
}

// ─── Helper: Arabic-friendly date ─────────────────────────────────────────────
function formatArabicDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—';
  try {
    return new Date(dateStr).toLocaleDateString('ar-SA', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

// ─── Helper: format SAR ────────────────────────────────────────────────────────
function formatSAR(amount: number | null | undefined): string {
  if (amount == null) return '—';
  return `${amount.toLocaleString('ar-SA')} ر.س`;
}

// ─── InfoRow — reusable detail row in the booking card ────────────────────────
function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3 py-3 border-b border-gray-100 last:border-0">
      <div className="w-8 h-8 rounded-xl bg-[#2d5016]/8 flex items-center justify-center shrink-0 mt-0.5"
           style={{ backgroundColor: 'rgba(45,80,22,0.08)' }}>
        {icon}
      </div>
      <div className="flex-1 min-w-0 text-right">
        <p className="text-[10px] font-black text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
        <p className="text-sm font-bold text-gray-800 leading-snug">{value}</p>
      </div>
    </div>
  );
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function PaymentCallback() {
  const [pageState, setPageState] = useState<PageState>('loading');
  const [paymentType, setPaymentType] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [countdown, setCountdown] = useState(REDIRECT_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Hydrate tour snapshot from sessionStorage (saved before Moyasar redirect)
  const [tourSnapshot, setTourSnapshot] = useState<TourBookingSnapshot | null>(null);

  // بدء العداد التنازلي بعد نجاح العملية
  const startCountdown = () => {
    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          window.location.href = '/';
        }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    // Read tour snapshot immediately — before async verify so it's ready to render
    try {
      const raw = sessionStorage.getItem('pendingTourBooking');
      if (raw) {
        setTourSnapshot(JSON.parse(raw));
        sessionStorage.removeItem('pendingTourBooking'); // consume once
      }
    } catch (_) { /* ignore parse errors */ }

    const params = new URLSearchParams(window.location.search);

    // ميسر تُرجع invoice_id وهو المعرف الصحيح للـ Verify API
    const paymentId = params.get('invoice_id') || params.get('id');

    console.log('[PaymentCallback] URL params:', window.location.search);
    console.log('[PaymentCallback] invoice_id:', params.get('invoice_id'));
    console.log('[PaymentCallback] id:', params.get('id'));
    console.log('[PaymentCallback] Using paymentId:', paymentId);

    if (!paymentId) {
      setPageState('no-id');
      return;
    }

    (async () => {
      try {
        const result = await paymentApi.verify(paymentId);
        console.log('[PaymentCallback] Verify response:', result);
        setPaymentType(result.type ?? null);
        setVerifyResult(result);

        // تفريغ السلة فقط عند نجاح دفع المنتجات
        if (result.type === 'ProductOrder') {
          try { await clearCart(); } catch (e) { /* تجاهل الخطأ لو السلة فارغة */ }
        }

        setPageState('success');
        startCountdown();
      } catch (err: any) {
        const serverMsg =
          err?.response?.data?.message ||
          err?.response?.data ||
          err?.message;
        setErrorMessage(
          typeof serverMsg === 'string' ? serverMsg : 'حدث خطأ أثناء التحقق من عملية الدفع'
        );
        setPageState('error');
      }
    })();

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const isGuideSubscription   = paymentType === 'GuideSubscription';

  // DEBUG — لمعرفة متغيرات التصنيف
  console.log('[PaymentCallback] paymentType:', paymentType, '| tourSnapshot:', tourSnapshot, '| verifyResult:', verifyResult);

  // تصنيف الحجز — أي حجز من نوع Booking (تراثي، وجهة محلية، عالمية) سيستخدم بطاقة النجاح الموحدة
  const isTourOrStayBooking = paymentType === 'Booking' || paymentType === 'DestinationBooking';

  const bookingType = verifyResult?.bookingType;
  const entityType = tourSnapshot?.bookingEntityType;
  const isHeritage = bookingType === 'HeritageStay' || entityType === 'HeritageStay';

  return (
    <div
      dir="rtl"
      className="min-h-screen flex items-center justify-center p-6 relative overflow-hidden"
      style={{ backgroundColor: '#faf8f3', fontFamily: 'var(--font-sans)' }}
    >
      {/* Background blobs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[10%] left-[-10%] w-[50%] h-[50%] bg-[var(--nature-green)] opacity-[0.04] rounded-full blur-[150px]" />
        <div className="absolute bottom-[10%] right-[-10%] w-[50%] h-[50%] bg-[var(--luxury-gold)] opacity-[0.05] rounded-full blur-[150px]" />
      </div>

      <div className="relative z-10 w-full max-w-lg">

        {/* ──────── LOADING ──────── */}
        {pageState === 'loading' && (
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 p-12 text-center">
            <div className="w-20 h-20 bg-[var(--nature-green)]/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Loader2 className="w-10 h-10 text-[var(--nature-green)] animate-spin" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-3" style={{ fontFamily: 'var(--font-serif)' }}>
              جاري التحقق من الدفع
            </h2>
            <p className="text-gray-500 text-sm leading-relaxed">
              يرجى الانتظار بينما نتحقق من حالة عملية الدفع مع الخادم…
            </p>
            <div className="flex justify-center gap-2 mt-8">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="w-2.5 h-2.5 bg-[var(--nature-green)] rounded-full opacity-70"
                  style={{ animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite` }}
                />
              ))}
            </div>
          </div>
        )}

        {/* ──────── SUCCESS — UNIFIED BOOKING CARD ──────── */}
        {pageState === 'success' && isTourOrStayBooking && (
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div
              className="px-8 pt-10 pb-8 text-center"
              style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                borderBottom: '1px solid #bbf7d0',
              }}
            >
              <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center mx-auto mb-5"
                style={{ animation: 'pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) both' }}
              >
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-green-800 mb-2" style={{ fontFamily: 'var(--font-serif)' }}>
                شكراً لك، تم تأكيد حجزك بنجاح! 🎉
              </h2>
              <p className="text-green-700 text-sm font-medium leading-relaxed max-w-xs mx-auto">
                سعداء باختيارك منصة أبها توب، تم تسجيل وتأكيد تفاصيل حجزك بنجاح وجاري إرسال التحديثات إليك.
              </p>
            </div>

            <div className="px-8 py-7 text-center">
              {/* My bookings — primary CTA */}
              <a
                href="/bookings"
                id="my-bookings-btn"
                className="w-full flex items-center justify-center gap-2 py-3.5 mb-6 rounded-2xl bg-[#2d5016]/8 text-[#2d5016] text-sm font-black hover:bg-[#2d5016]/15 transition-colors"
                style={{ backgroundColor: 'rgba(45,80,22,0.08)' }}
              >
                <Compass className="w-5 h-5" />
                عرض حجوزاتي
              </a>

              {/* ── Countdown ring ── */}
              <div className="flex flex-col items-center gap-2 mb-4">
                <div className="relative w-12 h-12">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="20" fill="none" stroke="#e5e7eb" strokeWidth="4" />
                    <circle
                      cx="24" cy="24" r="20" fill="none"
                      stroke="var(--nature-green)" strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 20}`}
                      strokeDashoffset={`${2 * Math.PI * 20 * (1 - countdown / REDIRECT_SECONDS)}`}
                      style={{ transition: 'stroke-dashoffset 1s linear' }}
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-base font-black text-gray-700">
                    {countdown}
                  </span>
                </div>
                <p className="text-xs text-gray-400">
                  سيتم تحويلك تلقائياً للصفحة الرئيسية خلال {countdown} ثوانٍ
                </p>
              </div>

              {/* Home link */}
              <div className="text-center">
                <a
                  href="/"
                  id="go-home-btn"
                  className="inline-flex items-center gap-1.5 text-sm text-gray-400 hover:text-gray-700 underline underline-offset-4 transition-colors"
                >
                  <Home className="w-3.5 h-3.5" />
                  العودة للصفحة الرئيسية
                </a>
              </div>
            </div>
          </div>
        )}



        {/* ──────── SUCCESS — GUIDE SUBSCRIPTION ──────── */}
        {pageState === 'success' && isGuideSubscription && (
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div
              className="px-8 pt-10 pb-8 text-center"
              style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                borderBottom: '1px solid #bbf7d0',
              }}
            >
              <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center mx-auto mb-5"
                style={{ animation: 'pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) both' }}
              >
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-green-800 mb-1" style={{ fontFamily: 'var(--font-serif)' }}>
                تمّ الدفع بنجاح!
              </h2>
              <p className="text-green-600 text-sm font-medium">
                شكراً لك على اشتراكك في منصة أبها
              </p>
            </div>

            <div className="px-8 py-7 text-center">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 text-right">
                <p className="text-gray-700 text-sm leading-7">
                  تم دفع رسوم الاشتراك بنجاح، طلبك الآن{' '}
                  <strong className="text-amber-700">قيد المراجعة من قبل الإدارة</strong>{' '}
                  وسيتم تفعيل حسابك قريباً. ستتلقى إشعاراً فور الموافقة.
                </p>
              </div>
              <CountdownRing countdown={countdown} total={REDIRECT_SECONDS} />
              <a href="/" id="go-home-btn" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 underline underline-offset-4 transition-colors mt-4">
                العودة للصفحة الرئيسية
              </a>
            </div>
          </div>
        )}

        {/* ──────── SUCCESS — PRODUCT ORDER / GENERIC ──────── */}
        {pageState === 'success' && !isTourOrStayBooking && !isGuideSubscription && (
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            <div
              className="px-8 pt-10 pb-8 text-center"
              style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 100%)',
                borderBottom: '1px solid #bbf7d0',
              }}
            >
              <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center mx-auto mb-5"
                style={{ animation: 'pop-in 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) both' }}
              >
                <CheckCircle2 className="w-10 h-10 text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-green-800 mb-1" style={{ fontFamily: 'var(--font-serif)' }}>
                تمّ الدفع بنجاح!
              </h2>
              <p className="text-green-600 text-sm font-medium">شكراً لثقتك بنا وتسوّقك معنا</p>
            </div>

            <div className="px-8 py-7 text-center">
              <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-6">
                <p className="text-green-800 text-sm font-semibold leading-7">
                  تم الدفع بنجاح! شكراً لثقتك بنا.
                </p>
              </div>
              <CountdownRing countdown={countdown} total={REDIRECT_SECONDS} />
              <a href="/" id="go-home-btn" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 underline underline-offset-4 transition-colors mt-4">
                العودة للصفحة الرئيسية
              </a>
            </div>
          </div>
        )}

        {/* ──────── ERROR / NO-ID ──────── */}
        {(pageState === 'error' || pageState === 'no-id') && (
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden">
            {/* Red top band */}
            <div
              className="px-8 pt-10 pb-8 text-center"
              style={{
                background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
                borderBottom: '1px solid #fecaca',
              }}
            >
              <div className="w-20 h-20 bg-white rounded-full shadow-lg flex items-center justify-center mx-auto mb-5">
                <XCircle className="w-10 h-10 text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-red-800 mb-2" style={{ fontFamily: 'var(--font-serif)' }}>
                {pageState === 'no-id' ? 'رابط غير صالح' : 'فشل التحقق من الدفع'}
              </h2>
              <p className="text-red-600 text-sm font-medium">
                {pageState === 'no-id'
                  ? 'لم يتم العثور على معرّف العملية في الرابط'
                  : 'حدث خطأ أثناء التحقق من عملية الدفع'}
              </p>
            </div>

            <div className="px-8 py-7 text-center space-y-4">
              {errorMessage && (
                <div className="bg-red-50 border border-red-200 rounded-2xl p-4">
                  <p className="text-red-700 text-sm leading-6">{errorMessage}</p>
                </div>
              )}

              <p className="text-gray-500 text-sm">
                إذا تم خصم المبلغ من حسابك، يرجى التواصل مع الدعم الفني.
              </p>

              <div className="flex items-center justify-center gap-4 pt-1">
                <button
                  id="retry-payment-btn"
                  onClick={() => window.history.back()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--nature-green)] text-white text-sm font-bold rounded-xl shadow-md hover:scale-105 active:scale-95 transition-all"
                >
                  <RefreshCw className="w-4 h-4" />
                  إعادة المحاولة
                </button>

                <a
                  href="/"
                  id="go-home-error-btn"
                  className="text-sm text-gray-500 hover:text-gray-800 underline underline-offset-4 transition-colors"
                >
                  الصفحة الرئيسية
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
          40% { transform: scale(1.2); opacity: 1; }
        }
        @keyframes pop-in {
          0%   { transform: scale(0.5); opacity: 0; }
          100% { transform: scale(1);   opacity: 1; }
        }
        @keyframes float-emoji {
          from { transform: translateY(0px) rotate(-5deg); }
          to   { transform: translateY(-12px) rotate(5deg); }
        }
      `}</style>
    </div>
  );
}

// ─── Shared countdown ring sub-component ──────────────────────────────────────
function CountdownRing({ countdown, total }: { countdown: number; total: number }) {
  return (
    <div className="flex flex-col items-center gap-2 mb-5">
      <div className="relative w-14 h-14">
        <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="24" fill="none" stroke="#e5e7eb" strokeWidth="4" />
          <circle
            cx="28" cy="28" r="24" fill="none"
            stroke="var(--nature-green)" strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={`${2 * Math.PI * 24}`}
            strokeDashoffset={`${2 * Math.PI * 24 * (1 - countdown / total)}`}
            style={{ transition: 'stroke-dashoffset 1s linear' }}
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center text-lg font-black text-gray-700">
          {countdown}
        </span>
      </div>
      <p className="text-xs text-gray-400">
        سيتم تحويلك تلقائياً للصفحة الرئيسية خلال {countdown} ثوانٍ
      </p>
    </div>
  );
}
