import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { useLanguage } from '../context/LanguageContext';
import { User, Mail, Phone, Eye, EyeOff, LogOut, CheckCircle, Star, Calendar, MapPin, X, Loader2, AlertCircle, Tent, Hash, Search } from 'lucide-react';
import { logout, clearAuthFromStorage, changePassword } from '../services/authService';
import { useChat } from '../context/ChatContext';
import { getAllBookings, AdminBooking } from '../services/bookingService';
import api from '../services/api';

// ─── Inline Review Body used inside the real-bookings modal ─────────────────
function ProfileReviewBody({
  hasGuide, guideName, isRTL, submitting, externalErr, onSubmit, onClose,
}: {
  hasGuide: boolean;
  guideName?: string;
  isRTL: boolean;
  submitting: boolean;
  externalErr: string | null;
  onSubmit: (rate: number, guideRate: number | null, reviewText: string) => Promise<void>;
  onClose: () => void;
}) {
  const [rate,       setRate]       = useState(0);
  const [guideRate,  setGuideRate]  = useState(0);
  const [reviewText, setReviewText] = useState('');
  const [localErr,   setLocalErr]   = useState<string | null>(null);

  const stars = (val: number, onChange: (v: number) => void) => (
    <div className="flex gap-1">
      {[1,2,3,4,5].map(s => (
        <button key={s} type="button" onClick={() => onChange(s)}
          className="transition-transform hover:scale-110 active:scale-95 focus:outline-none">
          <Star className={`w-8 h-8 ${val >= s ? 'text-yellow-500 fill-current' : 'text-gray-200'}`} />
        </button>
      ))}
    </div>
  );

  const handleSubmit = async () => {
    if (rate === 0) { setLocalErr(isRTL ? 'يرجى اختيار تقييم الرحلة' : 'Please rate the trip'); return; }
    if (hasGuide && guideRate === 0) { setLocalErr(isRTL ? 'يرجى تقييم المرشد' : 'Please rate the guide'); return; }
    setLocalErr(null);
    try { await onSubmit(rate, hasGuide ? guideRate : null, reviewText.trim()); }
    catch { /* parent sets externalErr; modal stays open */ }
  };

  const err = localErr || externalErr;

  return (
    <div className="p-6 space-y-5">
      {/* Guide row */}
      {guideName && (
        <div className="flex items-center gap-3 bg-slate-50 rounded-2xl px-4 py-3 border border-slate-100">
          <User className="w-4 h-4 text-[#2d5016]" />
          <div>
            <p className="text-[10px] font-bold text-gray-400">{isRTL ? 'المرشد السياحي' : 'Tour Guide'}</p>
            <p className="font-black text-gray-800 text-sm">{guideName}</p>
          </div>
        </div>
      )}
      {/* Trip rating */}
      <div className="space-y-2">
        <p className="text-xs font-black text-gray-700">{isRTL ? 'تقييم الرحلة الإجمالي' : 'Overall Trip Rating'}</p>
        {stars(rate, setRate)}
      </div>
      {/* Guide rating */}
      {hasGuide && (
        <div className="space-y-2">
          <p className="text-xs font-black text-gray-700">{isRTL ? 'تقييم أداء المرشد' : 'Guide Rating'}</p>
          {stars(guideRate, setGuideRate)}
        </div>
      )}
      {/* Text */}
      <div>
        <p className="text-xs font-black text-gray-500 mb-1.5">{isRTL ? 'تعليقك المكتوب (اختياري)' : 'Written Feedback (optional)'}</p>
        <textarea value={reviewText} onChange={e => setReviewText(e.target.value)} rows={3} maxLength={500}
          placeholder={isRTL ? 'اكتب تجربتك هنا...' : 'Share your experience...'}
          className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-[#2d5016] outline-none text-sm resize-none transition-all" />
      </div>
      {/* Error */}
      {err && (
        <div className="flex items-start gap-2 px-4 py-3 rounded-2xl bg-red-50 border border-red-200">
          <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
          <p className="text-xs font-bold text-red-600">{err}</p>
        </div>
      )}
      {/* Actions */}
      <div className="flex gap-2.5 pt-1">
        <button onClick={onClose} disabled={submitting}
          className="px-5 py-3 rounded-2xl border-2 border-slate-200 text-gray-500 font-bold text-sm hover:bg-slate-50 transition-all disabled:opacity-50">
          {isRTL ? 'تخطي' : 'Skip'}
        </button>
        <button onClick={handleSubmit} disabled={submitting}
          className="flex-1 py-3 rounded-2xl text-white font-black text-sm flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all disabled:opacity-60"
          style={{ background: 'linear-gradient(135deg, #1e293b, #0f172a)' }}>
          {submitting
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Star className="w-4 h-4" fill="white" strokeWidth={0} />}
          {submitting ? (isRTL ? 'جاري الإرسال...' : 'Submitting...') : (isRTL ? 'إرسال التقييم' : 'Submit Review')}
        </button>
      </div>
    </div>
  );
}

export default function Profile() {
  const { t, isRTL } = useLanguage();
  const { startChatWithGuide } = useChat();
  const navigate = useNavigate();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'info' | 'password' | 'bookings'>((location.state as any)?.activeTab || 'info');

  useEffect(() => {
    if ((location.state as any)?.activeTab) {
      setActiveTab((location.state as any).activeTab);
    }
  }, [location.state]);
  const [bookingTab, setBookingTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedGuideId, setSelectedGuideId] = useState<number | null>(null);
  // Real-bookings review target — set instantly when tourist clicks Complete
  const [reviewTarget, setReviewTarget] = useState<AdminBooking | null>(null);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewErr, setReviewErr] = useState<string | null>(null);
  
  const [reviewForm, setReviewForm] = useState({
    knowledge: 0,
    communication: 0,
    punctuality: 0,
    overall: 0,
    text: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: ''
  });

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isModified, setIsModified] = useState(false);

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }

    setFormData({
      name: localStorage.getItem('userName') || '',
      email: localStorage.getItem('userEmail') || '',
      phone: localStorage.getItem('userPhone') || ''
    });
  }, [navigate]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setIsModified(true);
  };

  const handleUpdateProfile = (e: React.FormEvent) => {
    e.preventDefault();

    // ── Email validation ──
    setEmailError(null);
    if (!formData.email || formData.email.trim() === '') {
      setEmailError(isRTL ? 'حقل البريد الإلكتروني مطلوب إلزامياً!' : 'Email address is strictly required!');
      return;
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      setEmailError(isRTL ? 'صيغة البريد الإلكتروني غير صحيحة!' : 'Invalid email format!');
      return;
    }

    localStorage.setItem('userName', formData.name);
    localStorage.setItem('userEmail', formData.email);
    localStorage.setItem('userPhone', formData.phone);

    setMessage(t('auth.profileUpdated'));
    setIsModified(false);
    setTimeout(() => setMessage(''), 3000);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError(isRTL ? 'كلمات المرور غير متطابقة!' : 'Passwords do not match!');
      return;
    }
    
    setIsLoading(true);
    setError(null);
    setMessage('');
    
    try {
      await changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
        confirmNewPassword: passwordData.confirmPassword
      });
      
      setMessage(isRTL ? 'تم تغيير كلمة المرور بنجاح!' : 'Password changed successfully!');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setMessage(''), 3000);
    } catch (err: any) {
      let errorMessage = isRTL ? 'حدث خطأ، يرجى المحاولة مجدداً.' : 'An error occurred, please try again.';
      
      if (err?.response?.data?.errors) {
        const firstErrorKey = Object.keys(err.response.data.errors)[0];
        errorMessage = err.response.data.errors[firstErrorKey][0];
      } else if (Array.isArray(err?.response?.data) && err.response.data.length > 0 && err.response.data[0].description) {
        // Handles ASP.NET Identity Errors: [{ code: "...", description: "..." }]
        errorMessage = err.response.data[0].description;
      } else if (err?.response?.data?.message || typeof err?.response?.data === 'string') {
        errorMessage = err?.response?.data?.message || err?.response?.data;
      }
      
      // Auto-translate common .NET errors to Arabic if in RTL mode
      if (isRTL) {
        const errorStr = errorMessage.toLowerCase();
        if (errorStr.includes('minimum length of')) errorMessage = 'كلمة المرور يجب أن تكون 8 أحرف على الأقل.';
        else if (errorStr.includes('required')) errorMessage = 'يرجى تعبئة جميع الحقول المطلوبة.';
        else if (errorStr.includes('incorrect password')) errorMessage = 'كلمة المرور الحالية غير صحيحة.';
        else if (errorStr.includes('passwords must have at least one non alphanumeric')) errorMessage = 'كلمة المرور يجب أن تحتوي على رمز خاص (مثل @, #, $).';
        else if (errorStr.includes('passwords must have at least one lowercase')) errorMessage = 'كلمة المرور يجب أن تحتوي على حرف صغير (a-z).';
        else if (errorStr.includes('passwords must have at least one uppercase')) errorMessage = 'كلمة المرور يجب أن تحتوي على حرف كبير (A-Z).';
        else if (errorStr.includes('do not match')) errorMessage = 'كلمات المرور غير متطابقة.';
      }
      
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await logout(refreshToken);
      }
    } catch (err) {
      console.error('Logout API failed', err);
    } finally {
      clearAuthFromStorage();
      navigate('/');
      window.location.reload();
    }
  };

  // ── Real bookings state ────────────────────────────────────────────────────
  const [realBookings, setRealBookings]   = useState<AdminBooking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [bookingSearch, setBookingSearch] = useState('');
  const [actioningId, setActioningId]     = useState<number | null>(null);
  const [bookingToast, setBookingToast]   = useState<string | null>(null);

  const loadBookings = async () => {
    setBookingsLoading(true); setBookingsError(null);
    try { const d = await getAllBookings(); setRealBookings(d); }
    catch { setBookingsError('تعذّر تحميل الحجوزات.'); }
    finally { setBookingsLoading(false); }
  };

  useEffect(() => { if (activeTab === 'bookings') loadBookings(); }, [activeTab]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcomingReal = useMemo(() => realBookings.filter(b =>
    (b.status === 'Pending' || b.status === 'Confirmed') && new Date(b.endDate || b.startDate) >= today
  ), [realBookings]);
  const pastReal = useMemo(() => realBookings.filter(b =>
    new Date(b.endDate || b.startDate) < today || b.status === 'Completed' || b.status === 'Cancelled'
  ), [realBookings]);

  const activeList = bookingTab === 'upcoming' ? upcomingReal : pastReal;
  const filteredList = useMemo(() => {
    if (!bookingSearch.trim()) return activeList;
    const q = bookingSearch.toLowerCase();
    return activeList.filter(b =>
      b.destinationTitle?.toLowerCase().includes(q) ||
      b.propertyName?.toLowerCase().includes(q) ||
      b.guideName?.toLowerCase().includes(q)
    );
  }, [activeList, bookingSearch]);

  const handleCancelBooking = async (n: number) => {
    setActioningId(n);
    try { await api.patch(`/Bookings/${n}/cancel`); setBookingToast('✅ تم إلغاء الحجز بنجاح'); await loadBookings(); }
    catch { setBookingToast('❌ تعذّر الإلغاء'); }
    finally { setActioningId(null); }
  };

  const handleCompleteBooking = async (n: number) => {
    setActioningId(n);
    try { await api.patch(`/Bookings/${n}/cancel`); setBookingToast('✅ تم إلغاء الحجز بنجاح'); await loadBookings(); }
    catch { setBookingToast('❌ تعذّر الإلغاء'); }
    finally { setActioningId(null); }
  };

  /**
   * Step 1 — Tourist clicks "تأكيد إتمام الرحلة".
   * NO API call here. Just open the review modal instantly.
   */
  const handleOpenReviewModal = (booking: AdminBooking) => {
    console.log('🚀 [STEP 1] Instant modal open for booking:', booking.bookingNumber);
    setReviewErr(null);
    setReviewTarget(booking);
  };

  /**
   * Step 2 — Tourist submits ratings inside the modal.
   * Single POST to /Reviews. Backend atomically saves the review,
   * transfers wallet funds to the guide, and flips status → Completed.
   */
  const handleProfileReviewSubmit = async (
    rate: number,
    guideRate: number | null,
    reviewText: string,
  ) => {
    if (!reviewTarget) return;
    setReviewSubmitting(true);
    try {
      console.log('🎬 [STEP 2] Submitting review + completing booking atomically:', reviewTarget.bookingNumber);
      await api.post('/Reviews', {
        bookingNumber: reviewTarget.bookingNumber,
        rate,
        guideRate: reviewTarget.guideName ? guideRate : null,
        reviewText,
      });
      setBookingToast('✅ تم إرسال تقييمك وإتمام الرحلة بنجاح! شكرًا لك 🌟');
      setReviewTarget(null);
      await loadBookings(); // Refresh grid so status flips to Completed
    } catch (err: any) {
      console.error('❌ [REVIEW FAILURE]:', err?.response?.data || err?.message);
      setReviewErr(
        err?.response?.data?.message ||
        (isRTL ? 'حدث خطأ أثناء إرسال التقييم. يرجى المحاولة مجدداً.' : 'Failed to submit review. Please try again.')
      );
      throw err; // Re-throw so the inline error shows inside the modal
    } finally {
      setReviewSubmitting(false);
    }
  };

  // ── old mock (kept for reference but unused) ─────────────────────────────
  const initialUpcoming = [
    {
      id: 'B002',
      type: 'Stay',
      title: isRTL ? 'إقامة في قصر أبو سراح' : 'Stay at Abu Sarrah Palace',
      date: '2026-05-10',
      price: 1200,
      details: isRTL ? 'جناح ملكي - ليلتين' : 'Royal Suite - 2 Nights',
      status: 'upcoming'
    },
    {
      id: 'B003',
      type: 'Destination',
      title: isRTL ? 'أبها - الجبل الأخضر' : 'Abha - Green Mountain',
      date: '2026-06-15',
      price: 350,
      status: 'upcoming'
    },
    {
       id: 'B004',
       type: 'Gear',
       title: isRTL ? 'طقم خيمة تخييم فاخرة' : 'Premium Camping Tent Set',
       date: '2026-04-25',
       price: 150,
       returnDate: '2026-04-28',
       status: 'upcoming'
    }
  ];

  const initialPast = [
    {
      id: 'B001',
      type: 'Guide',
      guideId: 1,
      title: isRTL ? 'جولة مع المرشد محمد القرني' : 'Tour with Guide Mohammed Al-Qarni',
      date: '2026-03-15',
      amount: 450,
      status: 'active',
      isReviewed: false
    },
    {
      id: 'B005',
      type: 'Car',
      title: isRTL ? 'جولة بسائق - دفع رباعي' : 'Chauffeur Tour - SUV',
      date: '2026-03-01',
      price: 600,
      status: 'completed'
    },
    {
      id: 'B006',
      type: 'Store',
      title: isRTL ? 'مشتريات هدايا تراثية' : 'Heritage Souvenirs Purchase',
      date: '2026-03-10',
      items: isRTL ? ['مبخرة نحاسية', 'سدو يدوي'] : ['Copper Incense Burner', 'Handmade Sadu'],
      price: 320,
      status: 'completed'
    },
    {
      id: 'B007',
      type: 'Festival',
      title: isRTL ? 'مهرجان أبها الصيفي' : 'Abha Summer Festival',
      date: '2026-03-05',
      amount: 100,
      status: 'completed'
    }
  ];

  const [upcomingBookings, setUpcomingBookings] = useState<any[]>(initialUpcoming);
  const [pastBookings, setPastBookings] = useState<any[]>(initialPast);

  useEffect(() => {
    // Sync with LocalStorage or perform auto-move
    const runAutoMove = () => {
      const today = new Date();
      today.setHours(0,0,0,0);
      
      const toMove: any[] = [];
      const stillUpcoming = upcomingBookings.filter(b => {
        const bDate = new Date(b.date);
        if (bDate < today) {
          toMove.push({ ...b, status: b.type === 'Guide' ? 'active' : 'completed' });
          return false;
        }
        return true;
      });

      if (toMove.length > 0) {
        setUpcomingBookings(stillUpcoming);
        setPastBookings(prev => [...toMove, ...prev]);
        // Note: Real app would sync to server here
      }
    };

    const savedPast = localStorage.getItem('mockPastBookings');
    if (savedPast) {
      try {
        setPastBookings(JSON.parse(savedPast));
      } catch (e) {
        console.error("Failed to parse bookings", e);
        runAutoMove();
      }
    } else {
       runAutoMove();
    }
  }, []);

  const handleCompleteTrip = (bookingId: string, guideId: number) => {
    setSelectedGuideId(guideId);
    setShowReviewModal(true);
    const updated = pastBookings.map(b => 
      b.id === bookingId ? { ...b, status: 'completed' } : b
    );
    setPastBookings(updated);
    localStorage.setItem('mockPastBookings', JSON.stringify(updated));
  };

  const handleReviewSubmit = () => {
    if (!selectedGuideId) return;

    const newReview = {
      id: Date.now(),
      name: localStorage.getItem('userName') || (isRTL ? 'السائح' : 'Tourist'),
      rating: reviewForm.overall,
      text: reviewForm.text,
      textAr: reviewForm.text,
      criteria: {
        knowledge: reviewForm.knowledge,
        communication: reviewForm.communication,
        punctuality: reviewForm.punctuality
      },
      date: new Date().toISOString()
    };

    const existingReviews = JSON.parse(localStorage.getItem(`guideRatings_${selectedGuideId}`) || '[]');
    existingReviews.push(newReview);
    localStorage.setItem(`guideRatings_${selectedGuideId}`, JSON.stringify(existingReviews));

    const updated = pastBookings.map(b => 
      b.guideId === selectedGuideId ? { ...b, isReviewed: true } : b
    );
    setPastBookings(updated);
    localStorage.setItem('mockPastBookings', JSON.stringify(updated));

    setShowReviewModal(false);
    setReviewForm({ knowledge: 0, communication: 0, punctuality: 0, overall: 0, text: '' });
    setSelectedGuideId(null);
    alert(isRTL ? 'تم إرسال التقييم بنجاح، شكراً لك!' : 'Review submitted successfully, thank you!');
  };

  const viewMode = 'account';

  return (
    <div className="min-h-screen bg-white flex flex-col" dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />
      
      <main className="flex-grow py-12 px-4 md:px-8">
        <div className="max-w-5xl mx-auto">
          {/* Page Title & Logout - Only in Account Mode */}
          <div className="flex items-center justify-between mb-10">
            <h1 className="text-4xl font-bold text-gray-900" style={{ fontFamily: 'var(--font-serif)' }}>
              {isRTL ? 'إعدادات الحساب' : 'Account Settings'}
            </h1>
            {viewMode === 'account' && (
              <button 
                onClick={handleLogout}
                className="px-6 py-2.5 border border-red-200 text-red-500 rounded-lg flex items-center gap-2 hover:bg-red-50 transition-all font-medium"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                <LogOut className="w-4 h-4" />
                {t('auth.logout')}
              </button>
            )}
          </div>

          {/* Tabs Navigation - Only in Account Mode */}
          {viewMode === 'account' && (
            <div className="flex border-b border-gray-100 mb-8 overflow-x-auto">
              <button
                onClick={() => setActiveTab('info')}
                className={`pb-4 px-6 text-lg font-bold transition-all border-b-2 whitespace-nowrap ${
                  activeTab === 'info' 
                    ? 'border-purple-800 text-purple-900' 
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {t('auth.personalInfo')}
              </button>
              <button
                onClick={() => setActiveTab('password')}
                className={`pb-4 px-6 text-lg font-bold transition-all border-b-2 whitespace-nowrap ${
                  activeTab === 'password' 
                    ? 'border-purple-800 text-purple-900' 
                    : 'border-transparent text-gray-400 hover:text-gray-600'
                }`}
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {t('auth.resetPassword')}
              </button>
            </div>
          )}

          {message && (
            <div className="mb-6 p-4 bg-green-50 border border-green-100 text-green-600 rounded-xl text-center animate-fade-in" style={{ fontFamily: 'var(--font-sans)' }}>
              {message}
            </div>
          )}

          {/* Content Container (Premium Light Theme) */}
          <div className="bg-white border border-gray-100 rounded-[2rem] p-8 md:p-12 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.08)]">
            {activeTab === 'info' ? (
              <form onSubmit={handleUpdateProfile} className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                  {/* Name Field */}
                  <div className="space-y-2">
                    <label className="block text-lg font-bold text-gray-700">
                      {t('auth.name')}
                    </label>
                    <div className="relative group">
                      <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none text-gray-400`}>
                        <User className="w-5 h-5" />
                      </div>
                      <input
                        type="text"
                        className={`w-full bg-gray-50/50 border border-gray-100 text-gray-900 rounded-xl py-4 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none focus:border-[var(--luxury-gold)] focus:bg-white transition-all font-medium`}
                        value={formData.name}
                        onChange={(e) => handleInputChange('name', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Phone Field */}
                  <div className="space-y-2">
                    <label className="block text-lg font-bold text-gray-700">
                      {t('auth.phone')}
                    </label>
                    <div className="relative group">
                      <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none text-gray-400 group-focus-within:text-[var(--luxury-gold)] transition-colors`}>
                        <Phone className="w-5 h-5" />
                      </div>
                      <input
                        type="tel"
                        className={`w-full bg-gray-50/50 border border-gray-100 text-gray-900 rounded-xl py-4 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none focus:border-[var(--luxury-gold)] focus:bg-white transition-all font-medium`}
                        value={formData.phone}
                        onChange={(e) => handleInputChange('phone', e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Email Field */}
                  <div className="space-y-2">
                    <label className="block text-lg font-bold text-gray-700">
                      {t('auth.email')} <span className="text-red-500">*</span>
                    </label>
                    <div className="relative group">
                      <div className={`absolute inset-y-0 ${isRTL ? 'right-0 pr-4' : 'left-0 pl-4'} flex items-center pointer-events-none transition-colors ${emailError ? 'text-red-400' : 'text-gray-400 group-focus-within:text-[var(--luxury-gold)]'}`}>
                        <Mail className="w-5 h-5" />
                      </div>
                      <input
                        type="email"
                        required
                        className={`w-full bg-gray-50/50 border text-gray-900 rounded-xl py-4 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:outline-none focus:bg-white transition-all font-medium ${
                          emailError
                            ? 'border-red-400 focus:border-red-500 bg-red-50/30'
                            : 'border-gray-100 focus:border-[var(--luxury-gold)]'
                        }`}
                        value={formData.email}
                        onChange={(e) => {
                          handleInputChange('email', e.target.value);
                          if (emailError) setEmailError(null);
                        }}
                      />
                    </div>
                    {emailError && (
                      <div className="flex items-center gap-2 mt-1.5 text-red-500">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <p className="text-sm font-semibold">{emailError}</p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-6 flex justify-start">
                   <button
                    type="submit"
                    disabled={!isModified}
                    className={`px-12 py-4 rounded-xl font-bold text-lg transition-all ${
                      isModified 
                        ? 'bg-[var(--luxury-gold)] text-black hover:scale-105 active:scale-95 shadow-[0_10px_30px_rgba(212,175,55,0.2)]' 
                        : 'bg-gray-100 text-gray-400 cursor-not-allowed opacity-50'
                    }`}
                  >
                    {t('auth.updateBtn')}
                  </button>
                </div>
              </form>
            ) : activeTab === 'password' ? (
              <form onSubmit={handleUpdatePassword} className="max-w-xl mx-auto space-y-8">
                {/* Error Message */}
                {error && (
                  <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 animate-fade-in">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="text-sm font-medium" style={{ fontFamily: 'var(--font-sans)' }}>{error}</p>
                  </div>
                )}

                {/* Current Password */}
                <div className="space-y-2">
                  <label className="block text-lg font-bold text-gray-700">
                    {isRTL ? 'كلمة المرور الحالية' : 'Current Password'}
                  </label>
                  <div className="relative group">
                    <input
                      type="password"
                      required
                      className={`w-full bg-gray-50/50 border border-gray-100 text-gray-900 rounded-xl py-4 px-4 focus:outline-none focus:border-[var(--luxury-gold)] focus:bg-white transition-all font-medium`}
                      placeholder={t('auth.passwordPlaceholder')}
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                    />
                  </div>
                </div>

                {/* New Password */}
                <div className="space-y-2">
                  <label className="block text-lg font-bold text-gray-700">
                    {t('auth.newPassword')}
                  </label>
                  <div className="relative group">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={`w-full bg-gray-50/50 border border-gray-100 text-gray-900 rounded-xl py-4 px-4 focus:outline-none focus:border-[var(--luxury-gold)] focus:bg-white transition-all font-medium`}
                      placeholder={t('auth.passwordPlaceholder')}
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-4' : 'right-0 pr-4'} flex items-center text-gray-400 hover:text-[var(--luxury-gold)] transition-colors`}
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div className="space-y-2">
                  <label className="block text-lg font-bold text-gray-700">
                    {t('auth.confirmNewPassword')}
                  </label>
                  <div className={`relative group`}>
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      className={`w-full bg-gray-50/50 border border-gray-100 text-gray-900 rounded-xl py-4 px-4 focus:outline-none focus:border-[var(--luxury-gold)] focus:bg-white transition-all font-medium`}
                      placeholder={t('auth.passwordPlaceholder')}
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className={`absolute inset-y-0 ${isRTL ? 'left-0 pl-4' : 'right-0 pr-4'} flex items-center text-gray-400 hover:text-[var(--luxury-gold)] transition-colors`}
                    >
                      {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="pt-6 flex justify-start">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-12 py-4 rounded-xl bg-[var(--luxury-gold)] text-black font-bold text-lg hover:scale-105 active:scale-95 shadow-[0_10px_30px_rgba(212,175,55,0.2)] disabled:opacity-70 disabled:hover:scale-100 flex items-center justify-center gap-3"
                  >
                    {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : t('auth.updatePasswordBtn')}
                  </button>
                </div>
              </form>
            ) : (
              <div className="space-y-6" dir="rtl">
                {/* Toast */}
                {bookingToast && (
                  <div className="fixed top-5 left-1/2 -translate-x-1/2 z-[200] px-5 py-3 rounded-2xl bg-gray-900 text-white text-sm font-bold shadow-2xl">
                    {bookingToast}
                    {setTimeout(() => setBookingToast(null), 3500) && null}
                  </div>
                )}

                {/* Search + Tabs row */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                  <div className="relative flex-1">
                    <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                    <input value={bookingSearch} onChange={e => setBookingSearch(e.target.value)}
                      placeholder="بحث باسم الرحلة أو النزل أو المرشد..."
                      className="w-full pr-9 pl-4 py-2.5 rounded-xl border border-gray-200 outline-none focus:border-[var(--luxury-gold)] text-sm bg-gray-50" />
                  </div>
                  <div className="flex border border-gray-200 rounded-xl overflow-hidden">
                    <button onClick={() => setBookingTab('upcoming')}
                      className={`px-5 py-2.5 text-sm font-bold transition-all ${
                        bookingTab === 'upcoming' ? 'bg-[var(--luxury-gold)] text-black' : 'text-gray-500 hover:bg-gray-50'
                      }`}>
                      حجوزات قادمة
                      <span className="mr-1.5 px-1.5 py-0.5 rounded-full text-xs bg-black/10">{upcomingReal.length}</span>
                    </button>
                    <button onClick={() => setBookingTab('past')}
                      className={`px-5 py-2.5 text-sm font-bold transition-all border-r border-gray-200 ${
                        bookingTab === 'past' ? 'bg-[var(--luxury-gold)] text-black' : 'text-gray-500 hover:bg-gray-50'
                      }`}>
                      حجوزات سابقة
                      <span className="mr-1.5 px-1.5 py-0.5 rounded-full text-xs bg-black/10">{pastReal.length}</span>
                    </button>
                  </div>
                </div>

                {/* Content */}
                {bookingsLoading ? (
                  <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 animate-spin text-[var(--luxury-gold)]" /></div>
                ) : bookingsError ? (
                  <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-200 rounded-2xl text-red-700">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p className="font-bold flex-1">{bookingsError}</p>
                    <button onClick={loadBookings} className="text-sm underline font-bold">إعادة المحاولة</button>
                  </div>
                ) : filteredList.length === 0 ? (
                  <div className="text-center py-16 text-gray-400">
                    <Calendar className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    <p className="font-bold">{bookingSearch ? 'لا نتائج مطابقة' : 'لا توجد حجوزات في هذه الفئة'}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5">
                    {filteredList.map(b => {
                      const isDest = b.bookingDetails?.[0]?.entityType === 'Destination';
                      const done   = b.status === 'Completed';
                      const cancelled = b.status === 'Cancelled';
                      const pastPending = bookingTab === 'past' && !done && !cancelled;
                      const busy = actioningId === b.bookingNumber;
                      const nights = isDest ? null : Math.round(
                        (new Date(b.endDate).getTime() - new Date(b.startDate).getTime()) / 86400000
                      );
                      return (
                        <div key={b.bookingNumber} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300">
                          {/* Card header */}
                          <div className="bg-gradient-to-l from-[var(--nature-green)]/8 to-[var(--luxury-gold)]/8 px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Hash className="w-3.5 h-3.5 text-[var(--luxury-gold)]" />
                              <span className="font-bold text-gray-800 text-sm">حجز رقم: {b.bookingNumber}</span>
                              <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${
                                done ? 'bg-green-100 text-green-700 border-green-200' :
                                cancelled ? 'bg-red-100 text-red-700 border-red-200' :
                                b.status === 'Confirmed' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                                'bg-orange-100 text-orange-700 border-orange-200'
                              }`}>{done?'مكتمل':cancelled?'ملغي':b.status==='Confirmed'?'مؤكد':'قيد الانتظار'}</span>
                            </div>
                            <span className="text-sm font-bold text-[var(--luxury-gold)]">{b.totalAmount?.toLocaleString()} ر.س</span>
                          </div>

                          {/* Card body */}
                          <div className="p-5 space-y-3">
                            {/* Type badge */}
                            <span className={`inline-block text-xs font-bold px-2.5 py-1 rounded-full ${
                              isDest ? 'bg-[var(--nature-green)]/10 text-[var(--nature-green)]' : 'bg-amber-100 text-amber-600'
                            }`}>{isDest ? 'رحلة سياحية' : 'نزل ريفي'}</span>

                            {/* Dates */}
                            <div className="flex items-center justify-between text-sm">
                              <div className="flex items-center gap-1.5 text-gray-500">
                                <Calendar className="w-3.5 h-3.5 text-[var(--luxury-gold)]" />
                                <span>{new Date(b.startDate).toLocaleDateString('ar-SA')}</span>
                                <span className="text-gray-300">—</span>
                                <span>{new Date(b.endDate).toLocaleDateString('ar-SA')}</span>
                              </div>
                              {!isDest && nights !== null && (
                                <span className="text-xs font-bold text-gray-400">{nights} ليلة</span>
                              )}
                            </div>

                            {/* Destination info */}
                            {isDest ? (
                              <div className="space-y-2">
                                {b.destinationTitle && (
                                  <div className="flex items-center gap-2">
                                    <MapPin className="w-3.5 h-3.5 text-[var(--nature-green)] shrink-0" />
                                    <span className="text-xs text-gray-400">اسم الرحلة:</span>
                                    <span className="text-sm font-bold text-gray-800 truncate">{b.destinationTitle}</span>
                                  </div>
                                )}
                                {b.guideName && (
                                  <div className="flex items-center gap-2">
                                    <User className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                    <span className="text-xs text-gray-400">المرشد:</span>
                                    <span className="text-sm font-bold text-gray-800 truncate">{b.guideName}</span>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {b.propertyName && (
                                  <div className="flex items-center gap-2">
                                    <Tent className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                                    <span className="text-xs text-gray-400">النزل:</span>
                                    <span className="text-sm font-bold text-gray-800 truncate">{b.propertyName}</span>
                                  </div>
                                )}
                                {b.propertyLocation && (
                                  <div className="flex items-center gap-2">
                                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                                    <span className="text-xs text-gray-400">الموقع:</span>
                                    <span className="text-sm font-bold text-gray-800 truncate">{b.propertyLocation}</span>
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Status message */}
                            {done && <p className="text-sm font-bold text-green-600 flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> تم الاستمتاع بالرحلة وإتمامها</p>}
                            {cancelled && <p className="text-sm font-bold text-red-400">هذا الحجز ملغي</p>}

                            {/* Actions */}
                            <div className="flex flex-col gap-2 pt-1">
                              {bookingTab === 'upcoming' && !cancelled && (
                                <button onClick={() => handleCancelBooking(b.bookingNumber)} disabled={busy}
                                  className="w-full py-2.5 rounded-xl border-2 border-red-200 text-red-500 text-sm font-bold hover:bg-red-50 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                                  {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'إلغاء الحجز'}
                                </button>
                              )}
                              {pastPending && isDest && (
                                <button
                                  onClick={() => handleOpenReviewModal(b)}
                                  className="w-fit px-6 mx-auto py-2.5 rounded-lg text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-all flex items-center justify-center gap-2"
                                >
                                  ✓ تأكيد إتمام الرحلة
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── Real-bookings Review Modal ──────────────────────────────────── */}
      {reviewTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[200]" dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden" style={{ animation: 'scaleIn .3s cubic-bezier(.34,1.56,.64,1) both' }}>
            {/* Header */}
            <div className="px-6 py-5 text-white relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #1e293b, #0f172a)' }}>
              <div className="flex items-center justify-between relative">
                <div>
                  <p className="font-black text-base">{isRTL ? 'شاركنا رأيك في المغامرة! 🌟' : 'Rate your adventure! 🌟'}</p>
                  <p className="text-xs text-white/65 mt-0.5">{isRTL ? 'حجز رقم #' : 'Booking #'}{reviewTarget.bookingNumber}</p>
                </div>
                <button onClick={() => { setReviewTarget(null); setReviewErr(null); }}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            {/* Body */}
            <ProfileReviewBody
              hasGuide={!!reviewTarget.guideName && reviewTarget.guideUserId > 0}
              guideName={reviewTarget.guideName}
              isRTL={isRTL}
              submitting={reviewSubmitting}
              externalErr={reviewErr}
              onSubmit={handleProfileReviewSubmit}
              onClose={() => { setReviewTarget(null); setReviewErr(null); }}
            />
          </div>
        </div>
      )}


      {showReviewModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white border border-gray-100 rounded-3xl p-8 w-full max-w-lg shadow-2xl relative">
            <button onClick={() => setShowReviewModal(false)} className={`absolute top-6 ${isRTL ? 'left-6' : 'right-6'} text-gray-400 hover:text-gray-600 transition-colors`}>
              <X className="w-6 h-6" />
            </button>
            <h2 className="text-3xl text-gray-900 font-bold mb-8" style={{ fontFamily: 'var(--font-serif)' }}>{isRTL ? 'تقييم المرشد السياحي' : 'Rate Your Tour Guide'}</h2>
            
            <div className="space-y-6">
              <div className="pt-2">
                <label className="block text-gray-900 font-bold mb-3 text-xl" style={{ fontFamily: 'var(--font-sans)' }}>{isRTL ? 'التقييم العام' : 'Overall Rating'}</label>
                <div className={`flex gap-3 px-2 ${isRTL ? 'flex-row-reverse justify-end' : ''}`}>
                  {[1,2,3,4,5].map(star => (
                    <button key={star} onClick={() => setReviewForm({...reviewForm, overall: star})} className="transition-all hover:scale-125 focus:outline-none">
                      <Star className={`w-12 h-12 ${reviewForm.overall >= star ? 'text-yellow-500 fill-current' : 'text-gray-200'}`} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4">
                <label className="block text-gray-700 font-bold mb-3 text-lg" style={{ fontFamily: 'var(--font-sans)' }}>{isRTL ? 'رأيك يهمنا' : 'Write a review'}</label>
                <textarea 
                  className={`w-full bg-gray-50 border border-gray-100 text-gray-900 rounded-2xl p-5 focus:border-[var(--luxury-gold)] focus:bg-white outline-none min-h-[120px] shadow-inner transition-all ${isRTL ? 'text-right' : 'text-left'}`}
                  style={{ fontFamily: 'var(--font-sans)' }}
                  value={reviewForm.text}
                  onChange={(e) => setReviewForm({...reviewForm, text: e.target.value})}
                  placeholder={isRTL ? 'اكتب تجربتك مع المرشد هنا...' : 'Write your experience here...'}
                />
              </div>

              <button 
                onClick={handleReviewSubmit}
                disabled={reviewForm.overall === 0}
                className="w-full py-5 bg-[var(--luxury-gold)] text-black font-bold rounded-2xl disabled:opacity-50 disabled:hover:scale-100 hover:scale-[1.02] active:scale-95 transition-all text-xl shadow-[0_10px_30px_rgba(212,175,55,0.3)] mt-4"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                {isRTL ? 'إرسال التقييم' : 'Submit Review'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
