import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLanguage } from '../context/LanguageContext';
import { Lock, Globe, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { login, saveAuthToStorage } from '../services/authService';
import PhoneInput from '../components/PhoneInput';

export default function Login() {
  const { t, isRTL, language, setLanguage } = useLanguage();
  const navigate = useNavigate();

  const [phone, setPhone] = useState('');
  const [dialCode, setDialCode] = useState('966'); // Default: Saudi Arabia
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** فك تشفير الـ JWT واستخراج قيمة الـ Role Claim */
  const extractRoleFromToken = (token: string): string => {
    try {
      const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      const role =
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
        payload.role ||
        payload.Role ||
        payload.roles ||
        '';
      return Array.isArray(role) ? role[0] : role;
    } catch {
      return '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      // Combine country dial code + phone number (no leading zero, no +)
      const finalPhoneNumber = dialCode + phone;

      const response = await login({
        phoneNumber: finalPhoneNumber,
        password,
      });

      // ── استخراج الـ Role مباشرةً من التوكن ──────────────────────────────
      const tokenStr = response.token || (response as any).Token || '';
      const tokenRole = extractRoleFromToken(tokenStr);

      // نحتفظ بـ tokenRole كـ type عشان saveAuthToStorage يخزنه صح
      saveAuthToStorage({ ...response, type: tokenRole });

      const role = tokenRole.trim();
      console.log('[Login] Token role:', role);

      // ── Routing بناءً على الـ Role ──────────────────────────────────────
      if (role === 'Admin' || role === 'admin') {
        window.location.href = '/admin';
      } else if (role === 'Employee' || role === 'employee') {
        window.location.href = '/employee/dashboard';
      } else if (role === 'Pending') {
        window.location.href = '/guide/complete-profile';
      } else if (role === 'PendingPayment') {
        window.location.href = '/guide/payment';
      } else if (role === 'PendingAdminApproval') {
        window.location.href = '/guide/waiting';
      } else if (role === 'ApprovedGuide' || role === 'TourGuide') {
        window.location.href = '/guide/dashboard';
      } else if (role === 'Tourist' || role === 'tourist') {
        window.location.href = '/';
      } else {
        console.warn('[Login] Unknown role:', role);
        window.location.href = '/';
      }

    } catch (err: any) {
      // Try to extract the most descriptive error message from the server
      let errorMessage = isRTL
        ? 'رقم الهاتف أو كلمة المرور غير صحيحة.'
        : 'Invalid phone number or password.';

      const data = err?.response?.data;
      if (data?.errors) {
        const firstKey = Object.keys(data.errors)[0];
        errorMessage = data.errors[firstKey]?.[0] ?? errorMessage;
      } else if (typeof data?.message === 'string' && data.message) {
        errorMessage = data.message;
      } else if (typeof data === 'string' && data) {
        errorMessage = data;
      } else if (err?.message) {
        errorMessage = err.message;
      }

      console.error('[Login] Error:', err?.response?.status, errorMessage);
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Simple Header with only Language Toggle */}
      <header className="p-6 flex justify-end">
        <button
          onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-2 px-6 py-2 border border-neutral-200 rounded-xl transition-all hover:bg-neutral-50 text-neutral-600 bg-white font-bold"
          style={{ fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}
        >
          <Globe className="w-4 h-4" />
          <span className="text-sm">{t('nav.langSwitcher')}</span>
        </button>
      </header>
      
      <main className="flex-grow flex items-center justify-center p-4 py-20 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-[0.02] pointer-events-none bg-gray-50"></div>

        <div className="w-full max-w-md bg-white border border-[#2d2d2d] rounded-[2rem] overflow-hidden shadow-xl shadow-neutral-100/50 relative z-10">
          <div className="p-8 md:p-12">
            <div className="mb-10 text-center">
              <h1 className="text-4xl font-bold text-gray-900 mb-3" style={{ fontFamily: 'var(--font-serif)' }}>
                {t('auth.login')}
              </h1>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Phone Field with Country Code */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>
                  {t('auth.phone')}
                </label>
                <PhoneInput
                  value={phone}
                  dialCode={dialCode}
                  onChange={(p, d) => { setPhone(p); setDialCode(d); }}
                  placeholder={isRTL ? '501234567' : '501234567'}
                  isRTL={isRTL}
                  required
                />
                <p className="text-[11px] text-gray-400 px-1">
                  {isRTL
                    ? 'أدخل رقمك بدون الصفر الأول — مثال: 501234567'
                    : 'Enter your number without leading zero — e.g. 501234567'}
                </p>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>
                  {t('auth.password')}
                </label>
                <div className="relative group">
                  <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none text-gray-400 group-focus-within:text-black transition-colors`}>
                    <Lock className="w-5 h-5" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    className={`w-full bg-white border border-neutral-200 text-neutral-900 rounded-xl py-4 ${isRTL ? 'pr-12 pl-12' : 'pl-12 pr-12'} focus:outline-none focus:border-neutral-800 transition-all placeholder:text-neutral-300 font-medium`}
                    placeholder={t('auth.enterPassword')}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-4' : 'right-0 pr-4'} flex items-center text-neutral-300 hover:text-neutral-800 transition-colors`}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !phone.trim()}
                className="w-full py-4.5 rounded-xl text-white font-bold text-lg shadow-lg shadow-neutral-200/50 transition-all hover:bg-neutral-700 active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-70 disabled:hover:scale-100 bg-[#2d2d2d]"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {isLoading ? <Loader2 className="w-5 h-5 animate-spin text-white" /> : t('auth.submitLogin')}
              </button>

              {/* Error Message — shown BELOW the button, always visible in red */}
              {error && (
                <div className="flex items-center gap-2 mt-1">
                  <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
                  <p className="text-sm font-bold text-red-500" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>
                </div>
              )}
            </form>

            <div className="mt-10 text-center">
              <p className="text-gray-600 mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                {t('auth.noAccount')}
              </p>
              <Link 
                to="/signup" 
                className="text-neutral-800 font-bold hover:underline text-lg"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {t('auth.signup')}
              </Link>
            </div>
          </div>
        </div>
      </main>

    </div>
  );
}
