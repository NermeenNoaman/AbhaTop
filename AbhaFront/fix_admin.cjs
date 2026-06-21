const fs = require('fs');
let content = fs.readFileSync('src/app/pages/admin/AdminDashboard.tsx', 'utf8');

// 1. Interfaces
content = content.replace(
  /interface DashboardData \{[\s\S]*?\}/,
  `interface DashboardStats {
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
}`
);

// 2. States and useEffect
content = content.replace(
  /const \[data, setData\] = useState<DashboardData \| null>\(null\);[\s\S]*?const chartData = \(data\?\.monthlyRevenue \?\? \[\]\)\.slice\(-6\);/,
  `const [statsData, setStatsData] = useState<DashboardStats | null>(null);
  const [chartData, setChartData] = useState<MonthlyRevenue[]>([]);
  const [topListings, setTopListings] = useState<TopListings | null>(null);

  const [statsLoading, setStatsLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(true);
  const [listingsLoading, setListingsLoading] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = () => {
    setStatsLoading(true); setChartLoading(true); setListingsLoading(true); setError(null);
    api.get<DashboardStats>('/api/Dashboard/admin/stats')
      .then(res => setStatsData(res.data))
      .catch(() => setError(ar ? 'فشل تحميل الإحصائيات' : 'Failed to load stats'))
      .finally(() => setStatsLoading(false));

    api.get<{monthlyRevenue: MonthlyRevenue[]}>('/api/Dashboard/admin/charts')
      .then(res => setChartData(res.data?.monthlyRevenue || []))
      .catch(console.error)
      .finally(() => setChartLoading(false));

    api.get<TopListings>('/api/Dashboard/admin/top-listings')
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
          className="px-4 py-2 text-xs font-bold bg-[var(--nature-green)] text-white rounded-xl hover:opacity-90 transition-opacity"
        >
          {ar ? 'إعادة المحاولة' : 'Retry'}
        </button>
      </div>
    );
  }

  const processedChartData = chartData.slice(-6);`
);

// 3. Update loading and data references
content = content.replace(/!loading && data\?\.systemAlerts/g, '!statsLoading && statsData?.systemAlerts');
content = content.replace(/data\.systemAlerts/g, 'statsData.systemAlerts');
content = content.replace(/\{loading \? <KpiSkeleton \/> : \(/g, '{statsLoading ? <KpiSkeleton /> : statsData && (');
content = content.replace(/data!/g, 'statsData');

// 4. Update the Total Bookings badges (تنتظر تأكيد السائح)
content = content.replace(
  /{ label: ar \? 'معلقة' : 'Pending',  val: statsData\.pendingBookings,   c: 'bg-amber-50 text-amber-700 border-amber-100' }/,
  `{ label: ar ? 'تنتظر تأكيد السائح' : 'Pending Confirmation',  val: statsData.pendingBookings,   c: 'bg-amber-50 text-amber-700 border-amber-100' }`
);

// 5. Update Total Orders title to (طلبات شراء المتجر)
content = content.replace(
  /{ar \? 'الطلبات' : 'Orders'}/,
  `{ar ? 'طلبات شراء المتجر' : 'Store Orders'}`
);

// 6. Update Content grids
content = content.replace(
  /\{ label: ar \? 'النزل الريفية' : 'Stays',      val: statsData\.totalHeritageStays \},/,
  `{ label: ar ? 'عدد النزل الريفية' : 'Heritage Stays',      val: statsData.totalHeritageStays },`
);
content = content.replace(
  /\{ label: ar \? 'الهدايا' : 'Souvenirs',        val: statsData\.totalSouvenirs \},/,
  `{ label: ar ? 'عدد منتجات المتجر' : 'Store Souvenirs',        val: statsData.totalSouvenirs },`
);
content = content.replace(
  /\{ label: ar \? 'المركبات' : 'Transport',       val: statsData\.totalTransportations \},/,
  `{ label: ar ? 'عدد السيارات الموجودة' : 'Transportations',       val: statsData.totalTransportations },`
);
content = content.replace(
  /\{ label: ar \? 'المعدات' : 'Equipment',        val: statsData\.totalEquipments \},/,
  `{ label: ar ? 'عدد أدوات الحجز' : 'Equipments',        val: statsData.totalEquipments },`
);

// 7. Charts section
content = content.replace(/\{loading \?/g, '{chartLoading ?');
content = content.replace(/chartData\.length === 0/g, 'processedChartData.length === 0');
content = content.replace(/<BarChart data=\{chartData\}/g, '<BarChart data={processedChartData}');

// 8. Top Destinations
content = content.replace(/\{chartLoading \?/g, '{loading ?'); // Revert the accidental chartLoading replacement for the rest
content = content.replace(/\{loading \? \(/, '{listingsLoading ? (');
content = content.replace(/data\?\.topDestinations/g, 'topListings?.topDestinations');
content = content.replace(/data\.topDestinations/g, 'topListings.topDestinations');

// 9. Most Booked Heritage Stays
content = content.replace(
  /<div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col h-full">[\s\S]*?<\/h2>[\s\S]*?<\/div>\s*<\/div>/,
  `<div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col h-full">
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
        </div>`
);

// 10. Top Tour Guides
content = content.replace(/\{loading \? \(/g, '{listingsLoading ? ('); // update remaining loading check
content = content.replace(/data\?\.topTourGuides/g, 'topListings?.topTourGuides');
content = content.replace(/data\.topTourGuides/g, 'topListings.topTourGuides');

fs.writeFileSync('src/app/pages/admin/AdminDashboard.tsx', content);
console.log('AdminDashboard updated successfully.');
