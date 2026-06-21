import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import api, { getFullImageUrl } from '../../services/api';
import {
  Users, Star, AlertTriangle,
  MapPin, Wrench, Car, Store, ShoppingBag,
  CalendarDays, Home, UserCheck, CalendarCheck,
  Package, Globe
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

// GET /Dashboard/employee/stats
interface EmployeeStats {
  // Users
  totalUsers: number;
  totalTourists: number;
  totalTourGuides: number;
  pendingTourGuides: number;
  newUsersThisMonth: number;

  // Bookings
  totalBookings: number;
  activeBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  pendingBookings: number;

  // Orders
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  cancelledOrders: number;

  // Content assets
  totalDestinations: number;
  totalFestivals: number;
  totalHeritageStays: number;
  totalSouvenirs: number;
  totalTransportations: number;
  totalEquipments: number;
}

// GET /Dashboard/employee/top-listings  (no revenue fields)
interface TopDestination { id: number; titleEn: string; titleAr: string; mainPhoto: string; bookingsCount: number; }
interface TopHeritageStay { id: number; titleEn: string; titleAr: string; bookingsCount: number; }
interface TopTourGuide   { id: number; nameEn: string;  nameAr: string;  averageRate: number; totalReviews: number; totalTrips: number; }

interface EmployeeTopListings {
  topDestinations:  TopDestination[];
  topHeritageStays: TopHeritageStay[];
  topTourGuides:    TopTourGuide[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const StarRow = ({ rate }: { rate: number }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map(i => (
      <Star
        key={i}
        className={`w-3.5 h-3.5 ${i <= Math.round(rate) ? 'fill-amber-400 text-amber-400' : 'text-gray-200 fill-gray-200'}`}
      />
    ))}
  </div>
);

// ─── Skeleton ─────────────────────────────────────────────────────────────────

const Skeleton = ({ cls = '' }: { cls?: string }) => (
  <div className={`animate-pulse bg-gray-200 rounded-xl ${cls}`} />
);

const KpiSkeleton = () => (
  <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-3">
    <Skeleton cls="h-4 w-24" />
    <Skeleton cls="h-8 w-32" />
  </div>
);

// ─── Main Component ───────────────────────────────────────────────────────────

export default function EmployeeDashboard() {
  const { language, isRTL } = useLanguage();
  const ar = language === 'ar';

  const [stats,       setStats]       = useState<EmployeeStats | null>(null);
  const [topListings, setTopListings] = useState<EmployeeTopListings | null>(null);

  const [statsLoading,    setStatsLoading]    = useState(true);
  const [listingsLoading, setListingsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchAll = () => {
    setStatsLoading(true); setListingsLoading(true); setError(null);

    // 1️⃣  Core counters
    api.get<EmployeeStats>('/Dashboard/employee/stats')
      .then(res => setStats(res.data))
      .catch(() => setError(ar ? 'فشل تحميل الإحصائيات' : 'Failed to load stats'))
      .finally(() => setStatsLoading(false));

    // 2️⃣  Top ranking lists (no revenue)
    api.get<EmployeeTopListings>('/Dashboard/employee/top-listings')
      .then(res => setTopListings(res.data))
      .catch(console.error)
      .finally(() => setListingsLoading(false));
  };

  useEffect(() => { fetchAll(); }, [ar]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 gap-3" dir={isRTL ? 'rtl' : 'ltr'}>
        <AlertTriangle className="w-10 h-10 text-red-400" />
        <p className="text-sm font-medium">{error}</p>
        <button
          onClick={fetchAll}
          className="px-4 py-2 text-xs font-bold bg-[#1e293b] text-white rounded-xl hover:opacity-90 transition-opacity"
        >
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-8">

      {/* ── Header ───────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {ar ? 'لوحة تحكم الموظف' : 'Employee Dashboard'}
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {ar ? 'متابعة العمليات والحجوزات اليومية' : 'Monitor daily operations and bookings'}
        </p>
      </div>

      {/* ── Section 1: Content Asset KPI Cards ──────────────────────────────── */}
      <div>
        <h2 className="text-sm font-bold text-gray-700 mb-4">{ar ? 'المحتوى' : 'Content'}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: ar ? 'وجهات'               : 'Destinations',  val: stats?.totalDestinations,    icon: <MapPin       className="w-5 h-5 text-teal-600"    />, bg: 'bg-teal-50'    },
            { label: ar ? 'مهرجانات'             : 'Festivals',     val: stats?.totalFestivals,       icon: <CalendarDays className="w-5 h-5 text-fuchsia-600" />, bg: 'bg-fuchsia-50' },
            { label: ar ? 'عدد النُزل الريفية'   : 'Stays',         val: stats?.totalHeritageStays,   icon: <Store        className="w-5 h-5 text-rose-600"    />, bg: 'bg-rose-50'    },
            { label: ar ? 'عدد منتجات المتجر'    : 'Souvenirs',     val: stats?.totalSouvenirs,       icon: <ShoppingBag  className="w-5 h-5 text-amber-600"   />, bg: 'bg-amber-50'   },
            { label: ar ? 'عدد العربيات الموجودة': 'Transports',    val: stats?.totalTransportations, icon: <Car          className="w-5 h-5 text-blue-600"    />, bg: 'bg-blue-50'    },
            { label: ar ? 'عدد أدوات الحجز'      : 'Equipments',   val: stats?.totalEquipments,      icon: <Wrench       className="w-5 h-5 text-gray-600"    />, bg: 'bg-gray-50'    },
          ].map((item, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-col items-center justify-center text-center">
              {statsLoading ? (
                <>
                  <Skeleton cls="w-10 h-10 rounded-full mb-3" />
                  <Skeleton cls="h-6 w-12 mb-1" />
                  <Skeleton cls="h-3 w-16" />
                </>
              ) : (
                <>
                  <div className={`p-2.5 rounded-xl ${item.bg} mb-3`}>{item.icon}</div>
                  <p className="text-xl font-black text-gray-900 mb-1">{item.val ?? 0}</p>
                  <p className="text-[11px] font-bold text-gray-400">{item.label}</p>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* ── Section 2: Bookings + Orders Summary ────────────────────────────── */}
      {statsLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <KpiSkeleton key={i} />)}
        </div>
      ) : stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: ar ? 'إجمالي الحجوزات' : 'Total Bookings', val: stats.totalBookings,  c: 'bg-gray-50   text-gray-700   border-gray-200'   },
            { label: ar ? 'معلقة'           : 'Pending',         val: stats.pendingBookings, c: 'bg-amber-50  text-amber-700  border-amber-200'  },
            { label: ar ? 'نشطة'            : 'Active',          val: stats.activeBookings,  c: 'bg-green-50  text-slate-800  border-green-200'  },
            { label: ar ? 'الطلبات'         : 'Orders',          val: stats.totalOrders,     c: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
          ].map(x => (
            <div key={x.label} className={`rounded-2xl border p-5 flex flex-col gap-1 ${x.c}`}>
              <p className="text-[11px] font-bold uppercase tracking-wide opacity-70">{x.label}</p>
              <p className="text-2xl font-black">{x.val.toLocaleString()}</p>
            </div>
          ))}
        </div>
      )}

      {/* ── Section 3: Users Row ─────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        {/* Tourists */}
        {statsLoading ? <KpiSkeleton /> : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-gray-400 mb-2">{ar ? 'السياح' : 'Tourists'}</p>
              <p className="text-3xl font-black text-gray-900">{stats?.totalTourists ?? 0}</p>
              <p className="text-[11px] text-gray-400 mt-1">+{stats?.newUsersThisMonth ?? 0} {ar ? 'هذا الشهر' : 'this month'}</p>
            </div>
            <div className="p-4 bg-blue-50 rounded-2xl"><Users className="w-8 h-8 text-blue-600" /></div>
          </div>
        )}

        {/* Tour Guides */}
        {statsLoading ? <KpiSkeleton /> : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center justify-between relative overflow-hidden">
            <div>
              <p className="text-xs font-bold text-gray-400 mb-2 flex items-center gap-2">
                {ar ? 'المرشدون' : 'Tour Guides'}
                {(stats?.pendingTourGuides ?? 0) > 0 && (
                  <span className="bg-orange-500 text-white text-[10px] px-2 py-0.5 rounded-full animate-pulse">
                    {stats!.pendingTourGuides} {ar ? 'بانتظار الموافقة' : 'pending'}
                  </span>
                )}
              </p>
              <p className="text-3xl font-black text-gray-900">{stats?.totalTourGuides ?? 0}</p>
            </div>
            <div className="p-4 bg-green-50 rounded-2xl"><UserCheck className="w-8 h-8 text-green-600" /></div>
          </div>
        )}

        {/* Orders Summary */}
        {statsLoading ? <KpiSkeleton /> : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-gray-400 mb-2">{ar ? 'طلبات المتجر' : 'Store Orders'}</p>
              <p className="text-3xl font-black text-gray-900">{stats?.totalOrders ?? 0}</p>
              <div className="flex gap-1.5 mt-2 flex-wrap">
                <span className="px-2 py-0.5 bg-amber-50 text-amber-700 text-[10px] font-bold rounded-lg border border-amber-100">
                  {ar ? 'معلقة:' : 'Pending:'} {stats?.pendingOrders ?? 0}
                </span>
                <span className="px-2 py-0.5 bg-green-50 text-slate-800 text-[10px] font-bold rounded-lg border border-green-100">
                  {ar ? 'مكتملة:' : 'Done:'} {stats?.completedOrders ?? 0}
                </span>
              </div>
            </div>
            <div className="p-4 bg-indigo-50 rounded-2xl"><Package className="w-8 h-8 text-indigo-600" /></div>
          </div>
        )}
      </div>

      {/* ── Section 4: Top Listings Grid ────────────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        {/* Top Destinations */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-teal-600" />
            {ar ? 'الوجهات الأكثر حجزاً' : 'Top Destinations'}
          </h2>
          {listingsLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} cls="h-14 w-full" />)}</div>
          ) : !topListings?.topDestinations?.length ? (
            <p className="text-sm text-gray-400 py-8 text-center">{ar ? 'لا توجد بيانات بعد' : 'No data yet'}</p>
          ) : (
            <div className="space-y-2">
              {topListings.topDestinations.slice(0, 5).map((d, i) => (
                <div key={d.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  <span className="text-xs font-black text-gray-300 w-4 shrink-0">{i + 1}</span>
                  {d.mainPhoto ? (
                    <img src={getFullImageUrl(d.mainPhoto)} alt="" className="w-10 h-10 rounded-xl object-cover shrink-0 border border-gray-100" />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <MapPin className="w-4 h-4 text-teal-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {ar ? (d.titleAr || d.titleEn) : (d.titleEn || d.titleAr)}
                    </p>
                    <p className="text-xs text-gray-400">{d.bookingsCount} {ar ? 'حجز' : 'bookings'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Heritage Stays */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Home className="w-4 h-4 text-rose-600" />
            {ar ? 'النزل الريفية الأكثر حجزاً' : 'Most Booked Stays'}
          </h2>
          {listingsLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} cls="h-14 w-full" />)}</div>
          ) : !topListings?.topHeritageStays?.length ? (
            <p className="text-sm text-gray-400 py-8 text-center">{ar ? 'لا توجد بيانات بعد' : 'No data yet'}</p>
          ) : (
            <div className="space-y-2">
              {topListings.topHeritageStays.slice(0, 5).map((stay, i) => (
                <div key={stay.id} className="flex items-center gap-3 p-2.5 bg-gray-50 rounded-xl border border-gray-100 hover:bg-rose-50/30 transition-colors">
                  <span className="text-xs font-black text-gray-300 w-4 shrink-0">{i + 1}</span>
                  <div className="p-2.5 bg-rose-100 text-rose-600 rounded-xl shrink-0">
                    <Home className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 truncate">
                      {ar ? (stay.titleAr || stay.titleEn) : (stay.titleEn || stay.titleAr)}
                    </p>
                    <p className="text-xs text-gray-500 font-medium">{stay.bookingsCount} {ar ? 'حجز' : 'bookings'}</p>
                  </div>
                  <span className="text-xs font-black text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded-lg shrink-0">#{i + 1}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Tour Guides */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2">
            <Globe className="w-4 h-4 text-indigo-600" />
            {ar ? 'المرشدون الأعلى تقييماً' : 'Top Tour Guides'}
          </h2>
          {listingsLoading ? (
            <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} cls="h-14 w-full" />)}</div>
          ) : !topListings?.topTourGuides?.length ? (
            <p className="text-sm text-gray-400 py-8 text-center">{ar ? 'لا توجد بيانات بعد' : 'No data yet'}</p>
          ) : (
            <div className="space-y-2">
              {topListings.topTourGuides.slice(0, 5).map((g, i) => (
                <div key={g.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  <span className="text-xs font-black text-gray-300 w-4 shrink-0">{i + 1}</span>
                  <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center shrink-0 border border-indigo-100">
                    <UserCheck className="w-4 h-4 text-indigo-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {ar ? (g.nameAr || g.nameEn) : (g.nameEn || g.nameAr)}
                    </p>
                    <StarRow rate={g.averageRate} />
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-gray-700">{g.totalTrips} {ar ? 'رحلة' : 'trips'}</p>
                    <p className="text-[11px] text-gray-400">{g.totalReviews} {ar ? 'تقييم' : 'reviews'}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
