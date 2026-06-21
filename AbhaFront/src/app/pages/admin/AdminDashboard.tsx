import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import api, { getFullImageUrl } from '../../services/api';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  TrendingUp, TrendingDown, Users, CalendarCheck, UserCheck,
  ShoppingCart, LayoutGrid, MapPin, Star, AlertCircle, AlertTriangle, Info,
  Loader2, Home
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface MonthlyRevenue { month: string; revenue: number; }
interface TopDestination { id: number; titleEn: string; titleAr: string; mainPhoto: string; bookingsCount: number; totalRevenue: number; }
interface TopGuide { id: number; nameEn: string; nameAr: string; profilePhoto: string; averageRate: number; totalReviews: number; totalTrips: number; }
interface MostBookedStay { id: number; titleEn: string; titleAr: string; bookingsCount: number; }
interface SystemAlert { key: string; message: string; severity: 'error' | 'warning' | 'info'; }




interface DashboardStats {
  totalUsers: number; totalTourists: number; totalTourGuides: number; totalEmployees: number;
  pendingTourGuides: number; newUsersThisMonth: number; newUsersLastMonth: number;
  totalBookings: number; activeBookings: number; cancelledBookings: number; completedBookings: number; pendingBookings: number;
  totalOrders: number; pendingOrders: number; completedOrders: number; cancelledOrders: number; totalOrdersRevenue: number;
  totalRevenue: number; revenueThisMonth: number; revenueLastMonth: number;
  totalDestinations: number; totalFestivals: number; totalHeritageStays: number;
  totalSouvenirs: number; totalTransportations: number; totalEquipments: number;
  systemAlerts: SystemAlert[];
  walletBalance?: number;
}

interface TopListings {
  topDestinations: TopDestination[];
  topTourGuides: TopGuide[];
  topHeritageStays: MostBookedStay[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const fmtSAR = (n: number) =>
  `SAR ${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;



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

const Photo = ({ src, alt, cls }: { src: string; alt: string; cls: string }) =>
  src ? (
    <img src={getFullImageUrl(src)} alt={alt} className={`${cls} object-cover`} />
  ) : (
    <div className={`${cls} bg-gray-100 flex items-center justify-center text-gray-300`}>
      <MapPin className="w-4 h-4" />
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
    <Skeleton cls="h-3 w-full" />
    <Skeleton cls="h-3 w-2/3" />
  </div>
);



// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminDashboard() {
  const { language, isRTL } = useLanguage();
  const ar = language === 'ar';

  const [statsData, setStatsData] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<MonthlyRevenue[]>([]);
  const [topListings, setTopListings] = useState<TopListings | null>(null);

  const [statsLoading, setStatsLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [listingsLoading, setListingsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = () => {
    setStatsLoading(true); setChartLoading(true); setListingsLoading(true); setError(null);
    api.get<DashboardStats>('/Dashboard/admin/stats')
      .then(res => setStatsData(res.data))
      .catch(() => setError(ar ? 'فشل تحميل الإحصائيات' : 'Failed to load stats'))
      .finally(() => setStatsLoading(false));

    api.get<{monthlyRevenue: MonthlyRevenue[]}>('/Dashboard/admin/charts')
      .then(res => setChartData(res.data?.monthlyRevenue || []))
      .catch(console.error)
      .finally(() => setChartLoading(false));

    api.get<TopListings>('/Dashboard/admin/top-listings')
      .then(res => setTopListings(res.data))
      .catch(console.error)
      .finally(() => setListingsLoading(false));
  };

  useEffect(() => {
    fetchDashboard();
  }, [ar]);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-24 text-gray-500 gap-3" dir={isRTL ? 'rtl' : 'ltr'}>
        <AlertCircle className="w-10 h-10 text-red-400" />
        <p className="text-sm font-medium">{error}</p>
        <button
          onClick={fetchDashboard}
          className="px-4 py-2 text-xs font-bold bg-[#1e293b] text-white rounded-xl hover:opacity-90 transition-opacity"
        >
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  const processedChartData = chartData.slice(-6);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-8">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          {ar ? 'الرئيسية' : 'Dashboard'}
        </h1>
        <p className="text-sm text-gray-400 mt-0.5">
          {ar ? 'نظرة عامة على أداء المنصة' : 'Platform performance overview'}
        </p>
      </div>


      {/* ── Section 4: System Alerts (top, so admins see them immediately) ── */}
      {!statsLoading && statsData?.systemAlerts && statsData.systemAlerts.length > 0 && (
        <div className="space-y-2">
          {statsData.systemAlerts.map((alert, i) => {
            const cfg = {
              error:   { bg: 'bg-red-50 border-red-200',    text: 'text-red-800',    icon: <AlertCircle   className="w-4 h-4 text-red-500 shrink-0 mt-0.5" /> },
              warning: { bg: 'bg-amber-50 border-amber-200', text: 'text-amber-800',  icon: <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" /> },
              info:    { bg: 'bg-blue-50 border-blue-200',   text: 'text-blue-800',   icon: <Info          className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" /> },
            }[alert.severity] ?? { bg: 'bg-gray-50 border-gray-200', text: 'text-gray-700', icon: <Info className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" /> };

            return (
              <div key={i} className={`flex gap-2.5 p-3.5 rounded-xl border ${cfg.bg}`}>
                {cfg.icon}
                <div>
                  <p className={`text-sm font-medium leading-relaxed ${cfg.text}`}>{alert.message}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Section 1: KPI Cards ───────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-5">

        {/* Total Users */}
        {statsLoading ? <KpiSkeleton /> : statsData && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-blue-50 rounded-xl"><Users className="w-4 h-4 text-blue-600" /></div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{ar ? 'المستخدمون' : 'Total Users'}</p>
            </div>
            <p className="text-2xl font-black text-gray-900">{statsData.totalUsers.toLocaleString()}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded-lg text-[11px] font-bold border border-blue-100">
                {ar ? 'سياح:' : 'Tourists:'} {statsData.totalTourists}
              </span>
              <span className="px-2 py-0.5 bg-green-50 text-slate-800 rounded-lg text-[11px] font-bold border border-green-100">
                {ar ? 'مرشدون:' : 'Guides:'} {statsData.totalTourGuides}
              </span>
              <span className="px-2 py-0.5 bg-purple-50 text-purple-700 rounded-lg text-[11px] font-bold border border-purple-100">
                {ar ? 'موظفون:' : 'Staff:'} {statsData.totalEmployees}
              </span>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">
              {ar ? `+${statsData.newUsersThisMonth} هذا الشهر` : `+${statsData.newUsersThisMonth} this month`}
            </p>
          </div>
        )}

        {/* Total Bookings */}
        {statsLoading ? <KpiSkeleton /> : statsData && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-green-50 rounded-xl"><CalendarCheck className="w-4 h-4 text-green-600" /></div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{ar ? 'الحجوزات' : 'Bookings'}</p>
            </div>
            <p className="text-2xl font-black text-gray-900">{statsData.totalBookings.toLocaleString()}</p>
            <div className="mt-3 grid grid-cols-2 gap-1.5">
              {[
                { label: ar ? 'نشطة' : 'Active',    val: statsData.activeBookings,    c: 'bg-green-50 text-slate-800 border-green-100' },
                { label: ar ? 'مكتملة' : 'Done',    val: statsData.completedBookings,  c: 'bg-blue-50 text-blue-700 border-blue-100' },
                { label: ar ? 'تنتظر تأكيد السائح' : 'Pending Confirmation',  val: statsData.pendingBookings,   c: 'bg-amber-50 text-amber-700 border-amber-100' },
                { label: ar ? 'ملغية' : 'Cancelled', val: statsData.cancelledBookings, c: 'bg-red-50 text-red-700 border-red-100' },
              ].map(x => (
                <span key={x.label} className={`px-2 py-0.5 rounded-lg text-[11px] font-bold border ${x.c}`}>
                  {x.label}: {x.val}
                </span>
              ))}
            </div>
          </div>
        )}


        {/* Total Orders */}
        {statsLoading ? <KpiSkeleton /> : statsData && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-indigo-50 rounded-xl"><ShoppingCart className="w-4 h-4 text-indigo-600" /></div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{ar ? 'طلبات شراء المتجر' : 'Store Orders'}</p>
            </div>
            <p className="text-2xl font-black text-gray-900">{statsData.totalOrders.toLocaleString()}</p>
            <p className="text-sm font-bold text-indigo-600 mt-1">{fmtSAR(statsData.totalOrdersRevenue)}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 bg-amber-50 text-amber-700 rounded-lg text-[11px] font-bold border border-amber-100">
                {ar ? 'معلقة:' : 'Pending:'} {statsData.pendingOrders}
              </span>
              <span className="px-2 py-0.5 bg-green-50 text-slate-800 rounded-lg text-[11px] font-bold border border-green-100">
                {ar ? 'مكتملة:' : 'Done:'} {statsData.completedOrders}
              </span>
              <span className="px-2 py-0.5 bg-red-50 text-red-700 rounded-lg text-[11px] font-bold border border-red-100">
                {ar ? 'ملغية:' : 'Cancelled:'} {statsData.cancelledOrders}
              </span>
            </div>
          </div>
        )}

        {/* Content Counts */}
        {statsLoading ? <KpiSkeleton /> : statsData && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-teal-50 rounded-xl"><LayoutGrid className="w-4 h-4 text-teal-600" /></div>
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wide">{ar ? 'المحتوى' : 'Content'}</p>
            </div>
            <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[11px]">
              {[
                { label: ar ? 'الوجهات' : 'Destinations',    val: statsData.totalDestinations },
                { label: ar ? 'المهرجانات' : 'Festivals',    val: statsData.totalFestivals },
                { label: ar ? 'عدد النزل الريفية' : 'Heritage Stays',      val: statsData.totalHeritageStays },
                { label: ar ? 'عدد منتجات المتجر' : 'Store Souvenirs',        val: statsData.totalSouvenirs },
                { label: ar ? 'عدد السيارات الموجودة' : 'Transportations',       val: statsData.totalTransportations },
                { label: ar ? 'عدد أدوات الحجز' : 'Equipments',        val: statsData.totalEquipments },
              ].map(x => (
                <div key={x.label} className="flex justify-between bg-gray-50 px-2 py-1.5 rounded-lg border border-gray-100">
                  <span className="text-gray-500">{x.label}</span>
                  <span className="font-black text-gray-900">{x.val}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* ── Section 2: Revenue Chart ─────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="text-sm font-bold text-gray-700 mb-5">
          {ar ? 'الإيرادات الشهرية (آخر 6 أشهر)' : 'Monthly Revenue (last 6 months)'}
        </h2>

        {listingsLoading ? (
          <Skeleton cls="h-56 w-full" />
        ) : processedChartData.length === 0 ? (
          <div className="h-56 flex items-center justify-center text-gray-400 text-sm">
            {ar ? 'لا توجد بيانات' : 'No data yet'}
          </div>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={processedChartData} margin={{ top: 0, right: 0, left: isRTL ? 0 : -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={v => `${(v / 1000).toFixed(0)}k`}
                  width={36}
                />
                <Tooltip
                  formatter={(v: number) => [fmtSAR(v), ar ? 'الإيرادات' : 'Revenue']}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                    fontSize: 12,
                  }}
                  cursor={{ fill: 'rgba(26,77,46,0.05)' }}
                />
                <Bar dataKey="revenue" fill="#1e293b" radius={[6, 6, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── Section 3: Top Destinations, Stays & Top Guides ─────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">

        {/* Top Destinations */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-700 mb-4">
            {ar ? 'الوجهات الأكثر حجزاً' : 'Top Destinations'}
          </h2>

          {listingsLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <Skeleton key={i} cls="h-14 w-full" />)}
            </div>
          ) : !topListings?.topDestinations?.length ? (
            <p className="text-sm text-gray-400 py-8 text-center">{ar ? 'لا توجد بيانات بعد' : 'No data yet'}</p>
          ) : (
            <div className="space-y-2">
              {topListings.topDestinations.slice(0, 5).map((d, i) => (
                <div key={d.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  <span className="text-xs font-black text-gray-300 w-4 shrink-0">{i + 1}</span>
                  <Photo
                    src={d.mainPhoto}
                    alt={ar ? d.titleAr : d.titleEn}
                    cls="w-10 h-10 rounded-xl shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">
                      {ar ? (d.titleAr || d.titleEn) : (d.titleEn || d.titleAr)}
                    </p>
                    <p className="text-xs text-gray-400">
                      {d.bookingsCount} {ar ? 'حجز' : 'bookings'}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#1e293b] shrink-0">
                    {fmtSAR(d.totalRevenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Most Booked Heritage Stay */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col h-full">
          <h2 className="text-sm font-bold text-gray-700 mb-4 shrink-0">
            {ar ? 'النزل الريفية الأكثر حجزاً' : 'Most Booked Stays'}
          </h2>

          {listingsLoading ? (
            <div className="flex-1 flex flex-col space-y-3">
              <Skeleton cls="flex-1 w-full rounded-xl" />
            </div>
          ) : !topListings?.topHeritageStays?.length ? (
            <div className="flex-1 flex items-center justify-center text-sm text-gray-400 py-8">
              {ar ? 'لا توجد بيانات' : 'No data yet'}
            </div>
          ) : (
            <div className="space-y-2 flex-1 overflow-y-auto pr-1">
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
                    <p className="text-xs text-gray-500 font-medium">
                      {stay.bookingsCount} {ar ? 'حجز' : 'bookings'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Tour Guides */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
          <h2 className="text-sm font-bold text-gray-700 mb-4">
            {ar ? 'المرشدون الأعلى تقييماً' : 'Top Tour Guides'}
          </h2>

          {listingsLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => <Skeleton key={i} cls="h-14 w-full" />)}
            </div>
          ) : !topListings?.topTourGuides?.length ? (
            <p className="text-sm text-gray-400 py-8 text-center">{ar ? 'لا توجد بيانات بعد' : 'No data yet'}</p>
          ) : (
            <div className="space-y-2">
              {topListings.topTourGuides.slice(0, 5).map((g, i) => (
                <div key={g.id} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-gray-50 transition-colors">
                  <span className="text-xs font-black text-gray-300 w-4 shrink-0">{i + 1}</span>
                  <Photo
                    src={g.profilePhoto}
                    alt={ar ? g.nameAr : g.nameEn}
                    cls="w-10 h-10 rounded-full shrink-0"
                  />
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
