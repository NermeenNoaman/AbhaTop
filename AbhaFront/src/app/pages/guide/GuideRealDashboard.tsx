import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router';
import { useLanguage } from '../../context/LanguageContext';
import { dashboardService, TourGuideDashboardData } from '../../services/dashboardService';
import { getFullImageUrl } from '../../services/api';
import {
  User,
  Globe,
  MapPin,
  Star,
  Calendar,
  CheckCircle,
  Clock,
  Compass,
  DollarSign,
  TrendingUp,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldCheck,
  MessageSquare,
  Images,
  ArrowUpRight,
  Loader2,
  Inbox
} from 'lucide-react';

export default function GuideRealDashboard() {
  const { language, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState<TourGuideDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Local Translations
  const t = {
    ar: {
      title: 'لوحة التحكم للمرشد',
      subtitle: 'نظرة سريعة على جولاتك السياحية القادمة، أرباحك، وتقييمات العملاء',
      profileCompletion: 'اكتمل الملف الشخصي',
      missingFields: 'بيانات مفقودة بملفك الشخصي',
      subscriptionActive: 'اشتراكك نشط ومفعّل',
      subscriptionExpiringSoon: 'اشتراكك ينتهي قريباً',
      subscriptionExpired: 'اشتراكك منتهي الصلاحية',
      expiresOn: 'ينتهي في',
      totalTrips: 'إجمالي الرحلات',
      completedTrips: 'الرحلات المكتملة',
      upcomingTrips: 'الرحلات القادمة',
      activeTrips: 'الرحلات النشطة',
      tripsNeedingConfirm: 'رحلات تتطلب تأكيداً',
      earningsSection: 'إحصائيات الأرباح والمحفظة',
      totalEarnings: 'إجمالي الأرباح',
      monthlyEarnings: 'أرباح هذا الشهر',
      walletBalance: 'الرصيد المتاح بالسحب',
      pendingBalance: 'الرصيد المعلق (أمان)',
      upcomingTripsTitle: 'الرحلات والأنشطة القادمة',
      confirmTripsTitle: 'حجوزات تتطلب موافقتك',
      recentReviews: 'تقييمات وآراء السياح الجدد',
      confirmBtn: 'تأكيد الحجز',
      editProfileBtn: 'تعديل الملف',
      languages: 'اللغات المتقنة:',
      tourist: 'السائح:',
      dates: 'التواريخ:',
      status: 'الحالة:',
      noTripsNeedingConfirm: 'لا توجد طلبات حجز معلقة حالياً',
      noUpcomingTrips: 'لا توجد رحلات قادمة مجدولة',
      noReviews: 'لا توجد مراجعات أو تقييمات بعد',
      confirmed: 'مؤكد',
      pending: 'معلق',
      cancelled: 'ملغي',
      completed: 'مكتمل',
      sar: 'ريال سعودي',
      activeChatRooms: 'غرف المحادثة النشطة:',
      totalPhotos: 'صور جولاتك بالمعرض:',
      totalDestinations: 'عروضك السياحية المنشورة:'
    },
    en: {
      title: 'Tour Guide Dashboard',
      subtitle: 'Quick glance at your upcoming excursions, earnings, and client reviews',
      profileCompletion: 'Profile Completed',
      missingFields: 'Missing Profile Information',
      subscriptionActive: 'Your Subscription is Active',
      subscriptionExpiringSoon: 'Subscription Expiring Soon',
      subscriptionExpired: 'Subscription Expired',
      expiresOn: 'Expires on',
      totalTrips: 'Total Trips',
      completedTrips: 'Completed Trips',
      upcomingTrips: 'Upcoming Trips',
      activeTrips: 'Active Trips',
      tripsNeedingConfirm: 'Awaiting Confirmation',
      earningsSection: 'Earnings & Digital Wallet',
      totalEarnings: 'Total Earnings',
      monthlyEarnings: 'This Month Earnings',
      walletBalance: 'Available for Payout',
      pendingBalance: 'Pending / Escrow Balance',
      upcomingTripsTitle: 'Upcoming Excursions & Trips',
      confirmTripsTitle: 'Bookings Awaiting Your Approval',
      recentReviews: 'Recent Tourist Reviews',
      confirmBtn: 'Confirm Booking',
      editProfileBtn: 'Edit Profile',
      languages: 'Languages Spoken:',
      tourist: 'Tourist:',
      dates: 'Dates:',
      status: 'Status:',
      noTripsNeedingConfirm: 'No pending booking requests',
      noUpcomingTrips: 'No upcoming trips scheduled',
      noReviews: 'No reviews received yet',
      confirmed: 'Confirmed',
      pending: 'Pending',
      cancelled: 'Cancelled',
      completed: 'Completed',
      sar: 'SAR',
      activeChatRooms: 'Active Chats:',
      totalPhotos: 'Gallery Photos:',
      totalDestinations: 'Published Offers:'
    }
  }[language] || {
    ar: {},
    en: {}
  };

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      setError(null);
      try {
        const dashboardData = await dashboardService.getTourGuideDashboard();
        setData(dashboardData);
      } catch (err: any) {
        console.error('Error fetching tourguide dashboard:', err);
        setError(language === 'ar' ? 'فشل تحميل بيانات لوحة التحكم.' : 'Failed to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [language]);

  // Utility helpers
  const formatCurrency = (val?: number) => {
    if (val === undefined || val === null) return 'SAR 0.00';
    return `SAR ${val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const date = new Date(dateStr);
      return date.toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const getStatusBadgeClass = (status?: string) => {
    const s = (status || '').toLowerCase().trim();
    if (s === 'confirmed') return 'bg-slate-50 text-slate-800 border-slate-200';
    if (s === 'pending') return 'bg-amber-50 text-amber-700 border-amber-200';
    if (s === 'cancelled') return 'bg-red-50 text-red-700 border-red-200';
    if (s === 'completed') return 'bg-purple-50 text-purple-700 border-purple-200';
    return 'bg-gray-50 text-gray-700 border-gray-200';
  };

  const getStatusLabel = (status?: string) => {
    const s = (status || '').toLowerCase().trim();
    if (s === 'confirmed') return t.confirmed;
    if (s === 'pending') return t.pending;
    if (s === 'cancelled') return t.cancelled;
    if (s === 'completed') return t.completed;
    return status;
  };

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse" dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="space-y-3">
          <div className="h-8 bg-gray-200 rounded-lg w-1/4"></div>
          <div className="h-4 bg-gray-200 rounded-lg w-1/2"></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 bg-white rounded-3xl h-64 border border-gray-100"></div>
          <div className="bg-white rounded-3xl h-64 border border-gray-100"></div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-red-100 shadow-sm" dir={isRTL ? 'rtl' : 'ltr'}>
        <AlertCircle className="w-14 h-14 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-gray-800 mb-2">{error || 'Something went wrong'}</h2>
        <button onClick={() => window.location.reload()} className="px-6 py-2.5 bg-[#1e293b] text-white font-bold rounded-xl shadow-md transition-transform hover:scale-105 active:scale-95 text-sm">
          {language === 'ar' ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  // Circular progress specs
  const radius = 24;
  const strokeWidth = 5;
  const normalizedRadius = radius - strokeWidth * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const strokeDashoffset = circumference - (data.profileCompletionPercentage / 100) * circumference;

  return (
    <div className="space-y-8" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-gray-900 leading-tight" style={{ fontFamily: 'var(--font-serif)' }}>
          {t.title}
        </h1>
        <p className="text-gray-500 mt-1 text-sm">{t.subtitle}</p>
      </div>

      {/* Subscription Banner */}
      <div className={`p-5 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm transition-all duration-300 ${
        data.isSubscriptionActive 
          ? 'bg-slate-50/70 border-slate-200 text-green-900' 
          : data.isSubscriptionExpiringSoon 
          ? 'bg-amber-50/70 border-amber-200 text-amber-900' 
          : 'bg-red-50/70 border-red-200 text-red-900'
      }`}>
        <div className="flex items-center gap-3">
          {data.isSubscriptionActive ? (
            <ShieldCheck className="w-6 h-6 text-[#d4af37] shrink-0" />
          ) : (
            <AlertTriangle className="w-6 h-6 text-amber-500 shrink-0" />
          )}
          <div>
            <h4 className="font-bold text-sm">
              {data.isSubscriptionActive 
                ? t.subscriptionActive 
                : data.isSubscriptionExpiringSoon 
                ? t.subscriptionExpiringSoon 
                : t.subscriptionExpired}
            </h4>
            <p className="text-xs text-gray-600 mt-0.5">
              {t.expiresOn}: {formatDate(data.subscriptionExpiry)}
            </p>
          </div>
        </div>
        {data.isSubscriptionExpiringSoon && (
          <Link to="/guide/payment" className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-xs shadow-sm transition-transform hover:scale-105 active:scale-95 shrink-0 text-center">
            {language === 'ar' ? 'تجديد الاشتراك الآن' : 'Renew Subscription'}
          </Link>
        )}
      </div>

      {/* Profile Card & Analytics Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Profile Completion Card */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between relative group hover:shadow-md transition-all duration-300 lg:col-span-2">
          <div className="absolute top-0 right-0 left-0 h-1.5 bg-gradient-to-r from-emerald-600 to-green-600"></div>
          
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-slate-100 shadow-sm bg-slate-50 relative shrink-0">
              {data.profilePhoto ? (
                <img 
                  src={getFullImageUrl(data.profilePhoto)} 
                  alt="" 
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#d4af37] bg-slate-50">
                  <User className="w-10 h-10" />
                </div>
              )}
            </div>

            <div className="flex-grow text-center sm:text-start min-w-0">
              <h2 className="text-xl font-bold text-gray-900 leading-tight">
                {language === 'ar' ? (data.nameAr || data.nameEn) : (data.nameEn || data.nameAr)}
              </h2>
              <p className="text-xs text-gray-400 mt-1 flex items-center justify-center sm:justify-start gap-1">
                <Globe className="w-3.5 h-3.5" />
                <span className="truncate">{t.languages} {language === 'ar' ? (data.languagesAr || '—') : (data.languagesEn || '—')}</span>
              </p>
              
              <div className="flex gap-2 flex-wrap justify-center sm:justify-start mt-3 text-[10px] font-bold text-gray-500">
                <span className="bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg">🏷️ {t.totalDestinations} {data.totalDestinations}</span>
                <span className="bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg">📸 {t.totalPhotos} {data.totalTourPhotos}</span>
                <span className="bg-slate-50 border border-slate-100 px-2 py-0.5 rounded-lg">💬 {t.activeChatRooms} {data.activeChatRooms}</span>
              </div>
            </div>

            {/* Circular Progress Ring */}
            <div className="relative shrink-0 flex flex-col items-center gap-1.5 p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <svg className="w-14 h-14 transform -rotate-90">
                <circle
                  cx="28"
                  cy="28"
                  r={normalizedRadius}
                  className="stroke-slate-200"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={normalizedRadius}
                  className="stroke-[#1e293b]"
                  strokeWidth={strokeWidth}
                  fill="transparent"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute top-[26px] text-center w-full">
                <span className="text-[11px] font-black text-slate-800 leading-none">{data.profileCompletionPercentage}%</span>
              </div>
              <p className="text-[9px] font-black text-slate-500 tracking-tight">{t.profileCompletion}</p>
            </div>
          </div>

          {/* Missing profile warning banner */}
          {data.missingProfileFields && data.missingProfileFields.length > 0 && (
            <div className="mt-5 bg-amber-50/50 border border-amber-100 p-3.5 rounded-2xl">
              <p className="text-[10px] font-black text-amber-700 mb-2 uppercase tracking-wide flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{t.missingFields}:</span>
              </p>
              <div className="flex flex-wrap gap-1.5">
                {data.missingProfileFields.map((field, idx) => (
                  <span key={idx} className="bg-amber-100/70 border border-amber-200/50 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-lg">
                    {field}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Ratings Review Summary */}
        <div className="bg-gradient-to-br from-green-900 to-green-950 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden flex flex-col justify-between group hover:scale-[1.01] transition-transform duration-300">
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none transform translate-x-4 -translate-y-4">
            <Star className="w-56 h-56" />
          </div>
          
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#e6c885] uppercase tracking-widest">{language === 'ar' ? 'متوسط التقييم' : 'Average Rate'}</span>
            <span className="bg-white/10 text-white border border-white/10 px-2 py-0.5 rounded-lg text-[10px] font-bold">
              {data.totalReviews} {t.reviews}
            </span>
          </div>

          <div className="my-5 flex items-baseline gap-2">
            <h2 className="text-5xl font-black text-amber-400 leading-none">{data.averageGuideRate.toFixed(1)}</h2>
            <div className="flex flex-col justify-center">
              <div className="flex gap-0.5">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star 
                    key={s} 
                    className={`w-3.5 h-3.5 ${
                      s <= Math.round(data.averageGuideRate) ? 'fill-amber-400 text-amber-400' : 'text-slate-800'
                    }`} 
                  />
                ))}
              </div>
              <span className="text-[10px] text-[#e6c885] mt-1 font-bold">{language === 'ar' ? 'تقييم ممتاز' : 'Highly Rated'}</span>
            </div>
          </div>

          <Link to="/guide/profile" className="flex items-center justify-between text-xs font-bold text-white bg-white/10 hover:bg-white/20 p-3 rounded-2xl transition-all border border-white/10">
            <span>{t.editProfileBtn}</span>
            <ArrowRight className={`w-4 h-4 ${isRTL ? 'transform rotate-180' : ''}`} />
          </Link>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {/* Total Trips */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 hover:bg-slate-100/50 transition-colors">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.totalTrips}</p>
          <h4 className="text-2xl font-black text-slate-800 leading-tight mt-1">{data.totalTrips}</h4>
        </div>
        {/* Completed Trips */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 hover:bg-slate-100/50 transition-colors">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.completedTrips}</p>
          <h4 className="text-2xl font-black text-slate-800 leading-tight mt-1">{data.completedTrips}</h4>
        </div>
        {/* Upcoming Trips */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 hover:bg-slate-100/50 transition-colors">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.upcomingTrips}</p>
          <h4 className="text-2xl font-black text-slate-800 leading-tight mt-1">{data.upcomingTrips}</h4>
        </div>
        {/* Active Trips */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 hover:bg-slate-100/50 transition-colors">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.activeTrips}</p>
          <h4 className="text-2xl font-black text-slate-800 leading-tight mt-1">{data.activeTrips}</h4>
        </div>
        {/* Needs Confirmation */}
        <div className={`p-4 rounded-2xl border transition-colors ${
          data.tripsNeedingConfirmation > 0 
            ? 'bg-amber-50 border-amber-200 text-amber-900 animate-pulse' 
            : 'bg-slate-50 border-slate-100 text-slate-800 hover:bg-slate-100/50'
        }`}>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.tripsNeedingConfirm}</p>
          <h4 className="text-2xl font-black leading-tight mt-1">{data.tripsNeedingConfirmation}</h4>
        </div>
      </div>

      {/* Earnings Section */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
        <div className="border-b border-gray-50 pb-4 mb-6">
          <h2 className="font-bold text-gray-950 text-lg flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#1e293b]" />
            <span>{t.earningsSection}</span>
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{t.totalEarnings}</p>
            <h3 className="text-2xl font-black text-gray-900 leading-tight">{formatCurrency(data.totalEarnings)}</h3>
          </div>
          <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{t.monthlyEarnings}</p>
            <h3 className="text-2xl font-black text-gray-900 leading-tight">{formatCurrency(data.earningsThisMonth)}</h3>
          </div>
          <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-100 flex flex-col justify-between relative group hover:border-[#1e293b]/35 transition-all">
            <div>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{t.walletBalance}</p>
              <h3 className="text-2xl font-black text-slate-800 leading-tight">{formatCurrency(data.walletBalance)}</h3>
            </div>
            <Link to="/guide/wallet" className="text-[10px] font-bold text-[#1e293b] hover:underline mt-2 inline-flex items-center gap-0.5">
              <span>{language === 'ar' ? 'سحب الرصيد المتاح' : 'Request Payout'}</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="bg-slate-50 p-4.5 rounded-2xl border border-slate-100">
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1">{t.pendingBalance}</p>
            <h3 className="text-2xl font-black text-gray-500 leading-tight">{formatCurrency(data.pendingBalance)}</h3>
          </div>
        </div>
      </div>

      {/* Grid: Trips Needing Confirmation & Upcoming Trips */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Bookings Needing Approval */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden flex flex-col justify-between">
          <div className="p-6 border-b border-gray-50 flex items-center gap-2 shrink-0">
            <Clock className="w-5 h-5 text-amber-500" />
            <h2 className="font-bold text-gray-950 text-lg leading-none">{t.confirmTripsTitle}</h2>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-right border-collapse">
              <thead className="bg-slate-50 border-b border-slate-100">
                <tr>
                  <th className="px-5 py-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t.bookingNo}</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t.tourist}</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{language === 'ar' ? 'العرض' : 'Offer'}</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-400 uppercase tracking-wider">{t.dates}</th>
                  <th className="px-5 py-3 text-xs font-bold text-gray-400 uppercase tracking-wider text-center">{language === 'ar' ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.tripsNeedingConfirmationList && data.tripsNeedingConfirmationList.length > 0 ? (
                  data.tripsNeedingConfirmationList.map((booking, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/40 transition-colors">
                      <td className="px-5 py-3 font-bold text-gray-900 text-xs">#{booking.bookingNumber}</td>
                      <td className="px-5 py-3 text-gray-700 text-xs font-medium">{booking.touristName}</td>
                      <td className="px-5 py-3 text-gray-500 text-xs font-bold truncate max-w-[120px]" title={language === 'ar' ? booking.titleAr : booking.titleEn}>
                        {language === 'ar' ? booking.titleAr : booking.titleEn}
                      </td>
                      <td className="px-5 py-3 text-gray-400 text-[10px] font-bold">{formatDate(booking.startDate)}</td>
                      <td className="px-5 py-3 text-center">
                        <Link to="/guide/bookings" className="inline-block bg-[#1e293b] hover:bg-slate-900 text-white font-bold px-3 py-1.5 rounded-xl text-[10px] shadow-sm hover:scale-105 active:scale-95 transition-transform">
                          {t.confirmBtn}
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-400">
                      <div className="flex flex-col items-center justify-center">
                        <Inbox className="w-8 h-8 mb-2" />
                        <p className="text-xs font-bold">{t.noTripsNeedingConfirm}</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Upcoming Excursions Card Grid */}
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
          <div className="border-b border-gray-50 pb-4 mb-4 flex justify-between items-center shrink-0">
            <h2 className="font-bold text-gray-950 text-lg leading-none">{t.upcomingTripsTitle}</h2>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto max-h-[300px] pr-1">
            {data.upcomingTripsList && data.upcomingTripsList.length > 0 ? (
              data.upcomingTripsList.map((trip, idx) => (
                <div key={idx} className="flex items-center gap-3.5 p-3 hover:bg-slate-50 rounded-2xl border border-transparent hover:border-slate-100 transition-colors">
                  <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0 shadow-sm border border-gray-50">
                    {trip.mainPhoto ? (
                      <img 
                        src={getFullImageUrl(trip.mainPhoto)} 
                        alt="" 
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-50 text-slate-800">
                        <Compass className="w-5 h-5" />
                      </div>
                    )}
                  </div>

                  <div className="flex-grow min-w-0 text-xs">
                    <h4 className="font-bold text-gray-900 truncate">
                      {language === 'ar' ? (trip.titleAr || trip.titleEn) : (trip.titleEn || trip.titleAr)}
                    </h4>
                    <p className="text-gray-400 mt-0.5">
                      {t.tourist} <span className="text-gray-600 font-medium">{trip.touristName}</span>
                    </p>
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      📅 {formatDate(trip.startDate)} - {formatDate(trip.endDate)}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadgeClass(trip.status)}`}>
                      {getStatusLabel(trip.status)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-gray-400">
                <Inbox className="w-8 h-8 mb-2" />
                <p className="text-xs font-bold">{t.noUpcomingTrips}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recent Reviews (Lower Section) */}
      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex flex-col justify-between">
        <div className="border-b border-gray-50 pb-4 mb-4 flex justify-between items-center shrink-0">
          <h2 className="font-bold text-gray-950 text-lg leading-none">{t.recentReviews}</h2>
          <Link
            to="/guide/reviews"
            className="flex items-center gap-1 text-xs font-bold text-[#1e293b] hover:underline"
          >
            <span>{language === 'ar' ? 'عرض جميع التقييمات' : 'View All Reviews'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 flex-1">
          {data.recentReviews && data.recentReviews.length > 0 ? (
            data.recentReviews.map((rev, idx) => (
              <div key={idx} className="bg-slate-50/70 p-4 rounded-2xl border border-slate-100 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex justify-between items-start gap-2">
                    <p className="text-xs font-black text-gray-900 leading-tight">{rev.touristName}</p>
                    {/* Destination rate */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-bold text-gray-800">{rev.rate.toFixed(1)}</span>
                    </div>
                  </div>

                  {/* Guide-specific star row */}
                  {rev.guideRate !== undefined && rev.guideRate > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wide">
                        {language === 'ar' ? 'تقييم المرشد:' : 'Guide:'}
                      </span>
                      <div className="flex gap-0.5">
                        {[1,2,3,4,5].map(s => (
                          <Star
                            key={s}
                            className="w-3 h-3"
                            fill={s <= (rev.guideRate ?? 0) ? '#FFD700' : 'none'}
                            stroke={s <= (rev.guideRate ?? 0) ? '#FFD700' : '#CBD5E1'}
                            strokeWidth={1.5}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-gray-600 italic leading-relaxed">
                    "{rev.reviewText}"
                  </p>
                </div>
                <p className="text-[10px] text-gray-400 text-right mt-3 font-medium">{formatDate(rev.createdAt)}</p>
              </div>
            ))
          ) : (
            <div className="md:col-span-3 flex flex-col items-center justify-center py-10 text-gray-400">
              <Inbox className="w-8 h-8 mb-2" />
              <p className="text-xs font-bold">{t.noReviews}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
