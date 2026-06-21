import { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';
import {
  Globe, Loader2, AlertCircle, CreditCard,
  ShieldCheck, CheckCircle2,
} from 'lucide-react';
import { paymentApi } from '../services/paymentService';
import { systemSettingsService, SystemSettings } from '../services/systemSettingsService';
import { guideApi } from '../services/guideService';

/** فك تشفير JWT واستخراج claim guideId */
function decodeToken(): { guideId: number | null; isAuthorized: boolean } {
  try {
    const token = localStorage.getItem('token');
    if (!token) return { guideId: null, isAuthorized: false };

    const payload = JSON.parse(atob(token.split('.')[1]));

    // البحث عن claim guideId بصيغه المختلفة
    const raw =
      payload['guideId'] ??
      payload['GuideId'] ??
      payload['guide_id'] ??
      null;

    const guideId = raw !== null && !isNaN(Number(raw)) ? Number(raw) : null;

    console.log('Guide ID from Token:', guideId);
    console.log('[GuidePayment] Full token payload:', payload);

    return { guideId, isAuthorized: true };
  } catch {
    return { guideId: null, isAuthorized: false };
  }
}

export default function GuidePayment() {
  const { isRTL, language, setLanguage } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guideId, setGuideId] = useState<number | null>(null);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(true);

  const fontSans = { fontFamily: 'var(--font-sans)' };
  const fontSerif = { fontFamily: 'var(--font-serif)' };

  // التحقق من التوكن عند تحميل الصفحة — لا نحتاج API call
  useEffect(() => {
    const { guideId: id, isAuthorized: auth } = decodeToken();
    setGuideId(id);
    setIsAuthorized(auth);
    setProfileLoading(false);

    if (!auth) {
      // لا يوجد توكن صالح — حوّل المستخدم لصفحة الدخول
      console.warn('[GuidePayment] No valid token found. Redirecting to login.');
      window.location.href = '/login';
      return;
    }

    const loadSettings = async () => {
      try {
        const data = await systemSettingsService.getSettings();
        setSettings(data);
      } catch (err) {
        console.error('Failed to fetch settings', err);
      } finally {
        setSettingsLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handlePayment = async () => {
    setError(null);

    // التحقق من وجود توكن صالح قبل الإرسال
    const { isAuthorized: tokenValid } = decodeToken();
    if (!tokenValid) {
      setError(
        isRTL
          ? 'يرجى تسجيل الدخول أولاً لإتمام عملية الدفع'
          : 'Please log in first to complete the payment'
      );
      return;
    }

    setIsLoading(true);

    try {
      const isFree = settings && (!settings.isGuideSubscriptionRequired || settings.guideSubscriptionFee === 0);

      if (isFree) {
        console.log('[GuidePayment] Subscription is free. Calling activateFreeGuide and bypassing Moyasar.');
        // إرسال ريكويست لتحديث حالة المرشد ليكون بانتظار الإدارة
        try {
          await paymentApi.activateFreeGuide();
        } catch (e) {
          console.warn('Backend activateFreeGuide returned error, proceeding to dashboard anyway', e);
        }
        window.alert(isRTL ? 'حسابك قيد المراجعة الإدارية حالياً وسيتم تفعيله قريباً' : 'Your account is currently under administrative review and will be activated soon');
        window.location.href = '/guide/dashboard';
        return;
      }

      // الـ Backend يقرأ guideId من JWT مباشرة — نُرسل referenceId=0
      console.log('[GuidePayment] Initiating payment — guideId from Token:', guideId);
      const result = await paymentApi.initiate({
        type: 'GuideSubscription',
        referenceId: 0,
        paymentMethod: 'creditcard',
        callbackUrl: `${window.location.origin}/payment-callback`,
        successUrl: `${window.location.origin}/payment-callback`,
        cancelUrl: `${window.location.origin}/guide/payment?status=cancelled`,
      });

      console.log('[GuidePayment] Full initiate response:', result);

      // الـ Backend يُرجع الرابط في حقل 'url' — نقرأ كلا الحقلين للأمان
      const redirectUrl = result.url ?? result.transaction_url ?? null;

      if (redirectUrl) {
        console.log('Redirecting to Moyasar:', redirectUrl);
        window.location.href = redirectUrl;
      } else {
        console.error('Transaction URL not found in response:', result);
        throw new Error('لم يتم العثور على رابط الدفع في الرد');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.response?.data ||
        err?.message;
      console.error('[GuidePayment] initiate error:', err?.response?.data ?? err?.message);
      setError(
        typeof msg === 'string'
          ? msg
          : isRTL
          ? 'حدث خطأ أثناء بدء عملية الدفع'
          : 'An error occurred while initiating payment'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const benefits = isRTL
    ? [
        'حساب مرشد موثّق ومُعتمد',
        'ظهور في نتائج البحث للسياح',
        'لوحة تحكم احترافية لإدارة العروض',
        'قناة تواصل مباشرة مع السياح',
      ]
    : [
        'Verified & approved guide account',
        'Appear in tourist search results',
        'Professional dashboard to manage offers',
        'Direct communication channel with tourists',
      ];

  const isFree = settings && (!settings.isGuideSubscriptionRequired || settings.guideSubscriptionFee === 0);
  const feeAmount = settings?.guideSubscriptionFee ?? 300;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: '#faf8f3' }}
      dir={isRTL ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <header className="p-6 flex justify-end">
        <button
          onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-2 px-6 py-2 border border-gray-300 rounded-lg transition-all hover:border-[var(--luxury-gold)] hover:text-[var(--luxury-gold)] text-gray-600 bg-white"
          style={isRTL ? fontSans : fontSerif}
        >
          <Globe className="w-4 h-4" />
          <span className="text-sm">{isRTL ? 'English' : 'العربية'}</span>
        </button>
      </header>

      <main className="flex-grow flex items-center justify-center p-4 py-8 relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-[15%] left-[-5%] w-[40%] h-[40%] bg-[var(--nature-green)] opacity-[0.04] rounded-full blur-[120px]" />
          <div className="absolute bottom-[15%] right-[-5%] w-[40%] h-[40%] bg-[var(--luxury-gold)] opacity-[0.06] rounded-full blur-[120px]" />
        </div>

        <div className="w-full max-w-xl relative z-10 space-y-5">
          {/* Main Card */}
          <div className="bg-white border border-gray-100 rounded-3xl overflow-hidden shadow-2xl">
            {/* Card Header Band */}
            <div
              className="px-8 pt-8 pb-6 text-center"
              style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #fefce8 100%)',
                borderBottom: '1px solid #e5e7eb',
              }}
            >
              <div className="w-16 h-16 bg-white rounded-2xl shadow-md flex items-center justify-center mx-auto mb-4">
                <CreditCard className="w-8 h-8 text-[var(--nature-green)]" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-1" style={fontSerif}>
                {isRTL ? 'تفعيل اشتراك المرشد' : 'Activate Guide Subscription'}
              </h1>
              <p className="text-gray-500 text-sm" style={fontSans}>
                {isRTL
                  ? 'أكمل عملية الدفع للانضمام إلى منصة أبها'
                  : 'Complete payment to join the Abha platform'}
              </p>
            </div>

            <div className="p-8">
              <div className="bg-gradient-to-br from-[var(--nature-green)]/5 to-[var(--luxury-gold)]/5 border border-gray-200 rounded-2xl p-6 mb-6 text-center shadow-inner">
                <p className="text-gray-500 mb-2 text-sm" style={fontSans}>
                  {isRTL ? 'رسوم الاشتراك' : 'Subscription Fee'}
                </p>
                <p className="text-6xl font-black text-[var(--nature-green)] leading-none">
                  {isFree ? (isRTL ? 'مجاناً' : 'Free') : feeAmount}
                </p>
                {!isFree && (
                  <p className="text-xl font-bold text-gray-400 mt-1">
                    {isRTL ? 'ريال سعودي' : 'SAR'}
                  </p>
                )}
                <p className="text-xs text-gray-400 mt-2" style={fontSans}>
                  {isFree ? (isRTL ? 'تفعيل الحساب مباشرة بدون رسوم' : 'Direct activation without fees') : (isRTL ? 'دفعة واحدة لمرة واحدة فقط' : 'One-time single payment')}
                </p>
              </div>

              {/* Benefits */}
              <ul className="space-y-2.5 mb-6">
                {benefits.map((b, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle2 className="w-4 h-4 text-[var(--nature-green)] shrink-0" />
                    <span className="text-gray-600 text-sm" style={fontSans}>
                      {b}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Payment error */}
              {error && (
                <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 mb-5">
                  <AlertCircle className="w-5 h-5 shrink-0" />
                  <p className="text-sm font-medium" style={fontSans}>
                    {error}
                  </p>
                </div>
              )}

              {/* معلومة تشخيصية — guideId من التوكن */}
              {guideId !== null && (
                <p className="text-xs text-gray-400 text-center mb-4" style={fontSans}>
                  {isRTL ? `معرّف المرشد (من التوكن): ${guideId}` : `Guide ID (from token): ${guideId}`}
                </p>
              )}

              {/* CTA Button — مُعطَّل فقط أثناء التحميل أو عملية الدفع */}
              <button
                id="guide-pay-btn"
                onClick={handlePayment}
                disabled={isLoading || profileLoading || settingsLoading}
                className="w-full py-4 rounded-2xl text-black font-bold text-lg shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed"
                style={{ backgroundColor: '#d4af37', ...fontSans }}
              >
                {isLoading || settingsLoading ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    {isRTL ? 'جاري التحميل...' : 'Loading...'}
                  </>
                ) : profileLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {isRTL ? 'جاري التحميل...' : 'Loading...'}
                  </>
                ) : (
                  <>
                    {isFree ? <CheckCircle2 className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />}
                    {isFree 
                      ? (isRTL ? 'تفعيل الحساب مجاناً' : 'Activate Account Free') 
                      : (isRTL ? `ادفع الآن — ${feeAmount} ريال` : `Pay Now — ${feeAmount} SAR`)}
                  </>
                )}
              </button>

              {/* Security note */}
              <div className="flex items-center justify-center gap-2 mt-4 text-gray-400">
                <ShieldCheck className="w-4 h-4" />
                <span className="text-xs" style={fontSans}>
                  {isRTL
                    ? 'جميع المدفوعات آمنة ومشفّرة عبر بوابة ميسر'
                    : 'All payments are secure & encrypted via Moyasar'}
                </span>
              </div>
            </div>
          </div>

          {/* Moyasar note */}
          {!isFree && (
            <div className="text-center">
              <p className="text-xs text-gray-400" style={fontSans}>
                {isRTL
                  ? 'سيتم توجيهك إلى صفحة الدفع الآمنة الخاصة بميسر'
                  : "You'll be redirected to Moyasar's secure payment page"}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
