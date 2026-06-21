import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLanguage } from '../context/LanguageContext';
import { User, Lock, ChevronRight, ChevronLeft, Mail, Globe, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { register, saveAuthToStorage } from '../services/authService';
import PhoneInput, { COUNTRIES } from '../components/PhoneInput';

export default function SignUp() {
  const { t, isRTL, language, setLanguage } = useLanguage();
  const navigate = useNavigate();
  
  const [role, setRole] = useState<'tourist' | 'guide'>('tourist');
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: ''
  });

  const [phone, setPhone] = useState('');
  const [dialCode, setDialCode] = useState('966'); // Default: Saudi Arabia
  const [phoneError, setPhoneError] = useState<string | null>(null);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── Per-field validation errors ──────────────────────────────────────────
  const [fieldErrors, setFieldErrors] = useState<{ email?: string }>({});
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;
  const isPasswordInvalid = formData.password.length > 0 && !PASSWORD_REGEX.test(formData.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ── Phone length validation based on selected country ──────────────────
    const countryLengths: Record<string, number> = {
      '966': 9,  // السعودية
      '20': 10,  // مصر
      '971': 9,  // الإمارات
      '965': 8,  // الكويت
      '973': 8,  // البحرين
      '974': 8,  // قطر
      '968': 8,  // عُمان
    };
    const selectedLength = countryLengths[dialCode] || 9; // Fallback الافتراضي 9 أرقام
    const cleanPhone = phone.replace(/\D/g, '');

    if (cleanPhone.length !== selectedLength) {
      setPhoneError(
        isRTL
          ? `يجب أن يتكون رقم الهاتف الخاص بهذه الدولة من ${selectedLength} أرقام صريحة (بدون الصفر الأول)`
          : `Phone number must be exactly ${selectedLength} digits for this country (without leading zero).`
      );
      return;
    }
    setPhoneError(null);

    // ── Email validation ───────────────────────────────────────────
    const newFieldErrors: { email?: string } = {};
    if (!formData.email.trim()) {
      newFieldErrors.email = isRTL ? 'البريد الإلكتروني مطلوب دائمًا' : 'Email is required';
    } else if (!EMAIL_REGEX.test(formData.email.trim())) {
      newFieldErrors.email = isRTL ? 'صيغة البريد الإلكتروني غير صحيحة' : 'Invalid email format';
    }
    setFieldErrors(newFieldErrors);
    if (Object.keys(newFieldErrors).length > 0) return;

    if (formData.password !== formData.confirmPassword) {
      setError(isRTL ? 'كلمات المرور غير متطابقة!' : 'Passwords do not match!');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    try {
      // Combine country dial code + phone number (no leading zero, no +)
      const finalPhoneNumber = dialCode + phone;

      const response = await register({
        fullName: formData.name,
        phoneNumber: finalPhoneNumber,
        email: formData.email,
        password: formData.password,
        accountType: role === 'guide' ? 'TourGuide' : 'Tourist',
      });
      saveAuthToStorage(response);
      
      if (role === 'tourist') {
        navigate('/');
        window.location.reload();
      } else {
        // Guide: redirect to complete profile page
        navigate('/guide/complete-profile');
      }
    } catch (err: any) {
      let errorMessage = isRTL ? 'حدث خطأ أثناء التسجيل، يرجى المحاولة مجدداً.' : 'Registration failed, please try again.';
      
      if (err?.response?.data?.errors) {
        const firstErrorKey = Object.keys(err.response.data.errors)[0];
        errorMessage = err.response.data.errors[firstErrorKey][0];
      } else if (err?.response?.data?.message || typeof err?.response?.data === 'string') {
        errorMessage = err?.response?.data?.message || err?.response?.data;
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-white" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Simple Header */}
      <header className="p-6 flex justify-end">
        <button
          onClick={() => setLanguage(language === 'en' ? 'ar' : 'en')}
          className="flex items-center gap-2 px-6 py-2 border-2 border-black rounded-lg transition-all hover:bg-black hover:text-white text-black bg-white font-bold"
          style={{ fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}
        >
          <Globe className="w-4 h-4" />
          <span className="text-sm">{t('nav.langSwitcher')}</span>
        </button>
      </header>
      
      <main className="flex-grow flex items-center justify-center p-4 py-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-full h-full opacity-[0.02] pointer-events-none bg-gray-50"></div>

        <div className="w-full max-w-2xl bg-white border border-[#2d2d2d] rounded-[2.5rem] overflow-hidden shadow-2xl shadow-neutral-100/50 relative z-10">
          <div className="p-8 md:p-12">
            <div className="animate-in fade-in slide-in-from-right-4 duration-500">
              <div className="mb-8 text-center">
                <h1 className="text-4xl font-bold text-gray-900 mb-3" style={{ fontFamily: 'var(--font-serif)' }}>
                  {t('auth.signup')}
                </h1>
              </div>

              {/* Role Selection Toggle */}
              <div className="flex bg-neutral-50 rounded-xl p-1 mb-8 border border-neutral-100">
                <button
                  onClick={() => setRole('tourist')}
                  type="button"
                  className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${role === 'tourist' ? 'bg-[#2d2d2d] text-white shadow-sm' : 'text-neutral-400 hover:text-neutral-900'}`}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {isRTL ? 'سائح' : 'Tourist'}
                </button>
                <button
                  onClick={() => setRole('guide')}
                  type="button"
                  className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${role === 'guide' ? 'bg-[#2d2d2d] text-white shadow-sm' : 'text-neutral-400 hover:text-neutral-900'}`}
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {isRTL ? 'مرشد سياحي' : 'Tour Guide'}
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Name Field */}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>{t('auth.name')}</label>
                    <div className="relative group">
                      <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center text-gray-400 group-focus-within:text-black`}><User className="w-5 h-5" /></div>
                      <input type="text" required className={`w-full bg-white border-2 border-gray-100 text-gray-900 rounded-xl py-3.5 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none focus:border-black placeholder:text-gray-400 transition-all font-bold`} placeholder={t('auth.enterName')} value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                    </div>
                  </div>

                  {/* Phone Field with Country Code */}
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>{t('auth.phone')}</label>
                    <PhoneInput
                      value={phone}
                      dialCode={dialCode}
                      onChange={(p, d) => {
                        setPhone(p);
                        setDialCode(d);
                        // Clear phone error as user types or changes country
                        if (phoneError) setPhoneError(null);
                      }}
                      placeholder="501234567"
                      isRTL={isRTL}
                      required
                    />
                    {/* Phone validation error */}
                    {phoneError && (
                      <p className="flex items-center gap-1.5 text-xs font-bold text-red-500 px-1 mt-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {phoneError}
                      </p>
                    )}
                    {!phoneError && (
                      <p className="text-[11px] text-gray-400 px-1">
                        {isRTL ? 'بدون الصفر الأول — مثال: 501234567' : 'Without leading zero — e.g. 501234567'}
                      </p>
                    )}
                  </div>
                </div>

                {/* Email Field */}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>
                    {t('auth.email')}
                    <span className="text-red-500 font-black mr-1 ml-1">*</span>
                  </label>
                  <div className="relative group">
                    <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center transition-colors ${
                      fieldErrors.email ? 'text-red-400' : 'text-gray-400 group-focus-within:text-black'
                    }`}>
                      <Mail className="w-5 h-5" />
                    </div>
                    <input
                      type="email"
                      required
                      className={`w-full bg-white border-2 text-gray-900 rounded-xl py-3.5 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none placeholder:text-gray-400 transition-all font-bold ${
                        fieldErrors.email
                          ? 'border-red-400 focus:border-red-500'
                          : 'border-gray-100 focus:border-black'
                      }`}
                      placeholder={t('auth.enterEmail')}
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({...formData, email: e.target.value});
                        if (fieldErrors.email) setFieldErrors(prev => ({ ...prev, email: undefined }));
                      }}
                    />
                  </div>
                  {/* Inline error */}
                  {fieldErrors.email && (
                    <p className="flex items-center gap-1.5 text-xs font-bold text-red-500 px-1 mt-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>{t('auth.password')}</label>
                    <div className="relative group">
                      <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center text-gray-400 group-focus-within:text-black`}><Lock className="w-5 h-5" /></div>
                      <input type={showPassword ? 'text' : 'password'} required className={`w-full bg-white border-2 border-gray-100 text-gray-900 rounded-xl py-3.5 ${isRTL ? 'pr-12 pl-12' : 'pl-12 pr-12'} focus:outline-none focus:border-black placeholder:text-gray-400 transition-all font-bold`} placeholder={t('auth.enterPassword')} value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
                      <button type="button" onClick={() => setShowPassword(!showPassword)} className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-4' : 'right-0 pr-4'} flex items-center text-gray-400 hover:text-black transition-colors`}>
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    {isPasswordInvalid && (
                      <p className="flex items-start gap-1.5 text-xs font-bold text-red-500 px-1 mt-2">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        {isRTL ? 'يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، تتضمن حروفاً كبيرة وصغيرة، وأرقاماً، ورموزاً خاصة' : 'Password must be at least 8 characters, include uppercase, lowercase, numbers, and special characters.'}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-sm font-medium text-gray-700 px-1" style={{ fontFamily: 'var(--font-sans)' }}>{t('auth.confirmPassword')}</label>
                    <div className="relative group">
                      <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center text-gray-400 group-focus-within:text-black`}><Lock className="w-5 h-5" /></div>
                      <input type={showConfirmPassword ? 'text' : 'password'} required className={`w-full bg-white border-2 border-gray-100 text-gray-900 rounded-xl py-3.5 ${isRTL ? 'pr-12 pl-12' : 'pl-12 pr-12'} focus:outline-none focus:border-black placeholder:text-gray-400 transition-all font-bold`} placeholder={t('auth.enterPassword')} value={formData.confirmPassword} onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})} />
                      <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-4' : 'right-0 pr-4'} flex items-center text-gray-400 hover:text-black transition-colors`}>
                        {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Error message */}
                {error && (
                  <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="text-sm font-medium" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading || isPasswordInvalid || formData.password.length === 0 || !phone.trim()}
                  className="w-full py-4.5 mt-4 rounded-xl text-white font-bold text-lg shadow-lg shadow-neutral-200/50 transition-all hover:bg-neutral-700 active:scale-[0.98] flex items-center justify-center gap-3 disabled:opacity-70 disabled:hover:scale-100 bg-[#2d2d2d]"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('auth.submitSignup')}
                </button>
              </form>

              <div className="mt-8 text-center border-t border-gray-100 pt-8">
                <p className="text-gray-600 mb-2" style={{ fontFamily: 'var(--font-sans)' }}>{t('auth.haveAccount')}</p>
                <Link to="/login" className="text-neutral-800 font-bold hover:underline inline-flex items-center gap-1 text-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                  {t('auth.login')}
                  {isRTL ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
