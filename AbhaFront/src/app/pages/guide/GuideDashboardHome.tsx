import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import api, { getFullImageUrl } from '../../services/api';
import {
  TrendingUp, CalendarCheck, AlertOctagon,
  MapPin, BookOpen, Tag, Loader2, AlertCircle,
  ArrowLeft, User
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface GuideStats {
  totalTrips: number;
  upcomingTrips: number;
  completedTrips: number;
  tripsNeedingConfirmation: number;
}

interface FamousDestination {
  id: number;
  titleAr: string;
  titleEn: string;
  mainPhoto: string;
  bookingsCount: number;
}

interface GuideListings {
  totalOffers: number;
  totalBookings: number;
  completedTrips: number;
  famousDestinations: FamousDestination[];
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

const Skeleton = ({ cls = '' }: { cls?: string }) => (
  <div className={`animate-pulse bg-gray-200 rounded-xl ${cls}`} />
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function GuideDashboardHome() {
  const [stats, setStats]               = useState<GuideStats | null>(null);
  const [listingsData, setListingsData] = useState<GuideListings | null>(null);
  const [statsLoading, setStatsLoading]       = useState(true);
  const [listingsLoading, setListingsLoading] = useState(true);
  const [error, setError]               = useState<string | null>(null);

  const fetchAll = () => {
    setStatsLoading(true);
    setListingsLoading(true);
    setError(null);

    // 1️⃣  Core counters
    api.get<GuideStats>('/Dashboard/tourguide/stats')
      .then(res => setStats(res.data))
      .catch(() => setError('فشل تحميل إحصائيات لوحة التحكم'))
      .finally(() => setStatsLoading(false));

    // 2️⃣  Listings analytics + famous destinations
    api.get<GuideListings>('/Dashboard/tourguide/listings')
      .then(res => setListingsData(res.data))
      .catch(console.error)
      .finally(() => setListingsLoading(false));
  };

  useEffect(() => { fetchAll(); }, []);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 gap-3" dir="rtl">
        <AlertCircle className="w-10 h-10 text-red-400" />
        <p className="text-sm font-medium">{error}</p>
        <button
          onClick={fetchAll}
          className="px-4 py-2 text-xs font-bold bg-[var(--nature-green)] text-white rounded-xl hover:opacity-90 transition-opacity"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  // ── Top-3 stat cards (completedTrips removed per spec) ──────────────────────
  const statCards = [
    {
      label: 'إجمالي الرحلات',
      val: stats?.totalTrips,
      icon: TrendingUp,
      bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200',
      iconBg: 'bg-emerald-100',
    },
    {
      label: 'الرحلات القادمة',
      val: stats?.upcomingTrips,
      icon: CalendarCheck,
      bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200',
      iconBg: 'bg-blue-100',
    },
    {
      label: 'تحتاج تأكيد',
      val: stats?.tripsNeedingConfirmation,
      icon: AlertOctagon,
      bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200',
      iconBg: 'bg-amber-100',
      pulse: (stats?.tripsNeedingConfirmation ?? 0) > 0,
    },
  ] as const;

  // ── Lower metrics (from listings) ───────────────────────────────────────────
  const listingCards = [
    {
      label: 'عدد الحجوزات التي تمت',
      val: listingsData?.totalBookings,
      icon: BookOpen,
      color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-100',
    },
    {
      label: 'عدد الرحلات المكتملة / المنتهية',
      val: listingsData?.completedTrips,
      icon: CalendarCheck,
      color: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-100',
    },
    {
      label: 'عدد العروض في المعروضات',
      val: listingsData?.totalOffers,
      icon: Tag,
      color: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-100',
    },
  ] as const;

  // Top 3 famous destinations only
  const top3 = listingsData?.famousDestinations?.slice(0, 3) ?? [];

  return (
    <div dir="rtl" className="space-y-8">

      {/* ── Header ───────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900">لوحة التحكم</h1>
          <p className="text-sm text-gray-400 mt-0.5">نظرة سريعة على رحلاتك ومقصداتك الأكثر حجزاً</p>
        </div>
        <Link
          to="/guide/profile"
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm font-bold text-gray-700 hover:bg-gray-50 shadow-sm transition-all"
        >
          <User className="w-4 h-4" />
          الملف الشخصي
        </Link>
      </div>

      {/* ── Section 1: Top 3 Stat Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {statCards.map((card, i) => (
          <div
            key={i}
            className={`rounded-2xl border ${card.border} ${card.bg} p-6 flex items-center gap-4 ${
              'pulse' in card && card.pulse ? 'ring-2 ring-amber-300 ring-offset-1' : ''
            }`}
          >
            {statsLoading ? (
              <>
                <Skeleton cls="w-12 h-12 rounded-xl shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton cls="h-7 w-14" />
                  <Skeleton cls="h-3 w-24" />
                </div>
              </>
            ) : (
              <>
                <div className={`p-3 rounded-xl ${card.iconBg} shrink-0`}>
                  <card.icon className={`w-6 h-6 ${card.text}`} />
                </div>
                <div>
                  <p className={`text-3xl font-black ${card.text}`}>{card.val ?? 0}</p>
                  <p className="text-xs font-bold text-gray-500 mt-0.5">{card.label}</p>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* ── Section 2: Listings Metrics ──────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {listingCards.map((card, i) => (
          <div key={i} className={`rounded-2xl border ${card.border} ${card.bg} px-5 py-4 flex justify-between items-center`}>
            {listingsLoading ? (
              <div className="w-full space-y-2">
                <Skeleton cls="h-3 w-28" />
                <Skeleton cls="h-7 w-12" />
              </div>
            ) : (
              <>
                <div>
                  <p className="text-[11px] font-bold text-gray-500 leading-tight">{card.label}</p>
                  <p className={`text-2xl font-black mt-1 ${card.color}`}>{card.val ?? 0}</p>
                </div>
                <div className={`p-2.5 rounded-xl ${card.bg}`}>
                  <card.icon className={`w-5 h-5 ${card.color}`} />
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      {/* ── Section 3: Top 3 Popular Destinations ────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-sm font-black text-gray-800 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-[var(--nature-green)]" />
            الوجهات الأكثر حجزاً
          </h2>
          <Link
            to="/guide/destinations"
            className="flex items-center gap-1 text-xs font-bold text-[var(--nature-green)] hover:underline"
          >
            عرض كل العروض
            <ArrowLeft className="w-3.5 h-3.5" />
          </Link>
        </div>

        {listingsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => <Skeleton key={i} cls="h-44 w-full" />)}
          </div>
        ) : top3.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-10">لا توجد بيانات بعد</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {top3.map((dest, i) => (
              <div key={dest.id} className="relative group rounded-2xl overflow-hidden border border-gray-100 shadow-sm bg-gray-900 h-44">
                {dest.mainPhoto ? (
                  <img
                    src={getFullImageUrl(dest.mainPhoto)}
                    alt={dest.titleAr}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-green-900 to-emerald-700 flex items-center justify-center">
                    <MapPin className="w-12 h-12 text-white/30" />
                  </div>
                )}

                {/* Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />

                {/* Rank badge */}
                <span className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white text-xs font-black">
                  {i + 1}
                </span>

                {/* Bookings badge */}
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-xl bg-[var(--nature-green)] text-white text-[11px] font-black">
                  {dest.bookingsCount} حجز
                </span>

                {/* Title */}
                <div className="absolute bottom-0 inset-x-0 p-3">
                  <p className="text-white text-sm font-bold truncate">{dest.titleAr}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Quick Actions ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'حجوزاتي',           to: '/guide/bookings',     color: 'bg-emerald-600' },
          { label: 'عروضي السياحية',    to: '/guide/destinations', color: 'bg-blue-600' },
          { label: 'محفظتي الرقمية',   to: '/guide/wallet',       color: 'bg-amber-600' },
          { label: 'رسائل السياح',      to: '/guide/messages',     color: 'bg-indigo-600' },
        ].map(action => (
          <Link
            key={action.to}
            to={action.to}
            className={`${action.color} text-white text-center py-3 rounded-xl font-bold text-sm hover:opacity-90 hover:scale-[1.02] active:scale-95 transition-all shadow-sm`}
          >
            {action.label}
          </Link>
        ))}
      </div>

    </div>
  );
}
