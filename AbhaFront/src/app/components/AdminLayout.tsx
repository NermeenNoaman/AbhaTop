import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import {
  Store, LogOut, Settings, Users, LayoutDashboard, UserCheck,
  Map, Calendar, Wrench, Car, Eye, ShoppingCart, Wallet, KeyRound,
  Menu, X, BookMarked,
} from 'lucide-react';
import { clearAuthFromStorage } from '../services/authService';
import { getPendingOrders } from '../services/adminOrderService';
import { getAllBookings } from '../services/bookingService';
import { guideApi } from '../services/guideService';
import { getPendingWithdrawRequests } from '../services/walletService';

export default function AdminLayout() {
  const location = useLocation();
  const navigate  = useNavigate();
  const [open, setOpen] = useState(false);

  const [counts, setCounts] = useState({
    orders: 0,
    bookings: 0,
    guideRequests: 0,
    walletRequests: 0
  });

  // Close sidebar on route change (mobile UX)
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Fetch Notification Badges Data
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [oRes, bRes, gRes, wRes] = await Promise.allSettled([
          getPendingOrders(),
          getAllBookings(),
          guideApi.getPendingGuides(),
          getPendingWithdrawRequests()
        ]);
        
        let oCount = 0, bCount = 0, gCount = 0, wCount = 0;
        if (oRes.status === 'fulfilled') oCount = oRes.value.length;
        if (bRes.status === 'fulfilled') bCount = bRes.value.filter((b: any) => b.status === 'Pending').length;
        if (gRes.status === 'fulfilled') gCount = gRes.value.length;
        if (wRes.status === 'fulfilled') wCount = wRes.value.length;
        
        setCounts({ orders: oCount, bookings: bCount, guideRequests: gCount, walletRequests: wCount });
      } catch (e) {
        console.error('Failed to fetch pending counts', e);
      }
    };
    fetchCounts();
    const interval = setInterval(fetchCounts, 60000); // refresh every minute
    return () => clearInterval(interval);
  }, []);

  const handleLogout = () => {
    clearAuthFromStorage();
    navigate('/login');
    window.location.reload();
  };

  const userRole   = (localStorage.getItem('userRole') || '').toLowerCase().trim();
  const isEmployee = userRole === 'employee';
  const panelLabel = isEmployee ? 'أبها - الموظفين' : 'أبها - الإدارة';

  const navItems = isEmployee
    ? [
        { name: 'لوحة التحكم',        path: '/employee/dashboard',        icon: <LayoutDashboard className="w-5 h-5" /> },
        { name: 'إدارة الطلبات',       path: '/employee/orders',           icon: <ShoppingCart  className="w-5 h-5" />, badge: counts.orders },
        { name: 'إدارة الحجوزات',      path: '/employee/bookings',         icon: <BookMarked    className="w-5 h-5" />, badge: counts.bookings },
        { name: 'متجر الهدايا',        path: '/employee/souvenirs',        icon: <Store         className="w-5 h-5" /> },
        { name: 'المهرجانات',          path: '/employee/festivals',        icon: <Calendar      className="w-5 h-5" /> },
        { name: 'الرحلات الخارجية',    path: '/employee/abroad-destinations',icon: <Map           className="w-5 h-5" /> },
        { name: 'النزل الريفية',       path: '/employee/heritage-stays',   icon: <Store         className="w-5 h-5" /> },
        { name: 'المعدات',             path: '/employee/equipments',       icon: <Wrench        className="w-5 h-5" /> },
        { name: 'المواصلات',           path: '/employee/transportations',  icon: <Car           className="w-5 h-5" /> },
        { name: 'المرشدين',            path: '/employee/guides',           icon: <Map           className="w-5 h-5" /> },
        { name: 'مراقب المحادثات',    path: '/employee/chat-monitor',     icon: <Eye           className="w-5 h-5" /> },
        { name: 'تغيير كلمة المرور',  path: '/employee/change-password',  icon: <KeyRound      className="w-5 h-5" /> },
      ]
    : [
        { name: 'الرئيسية',            path: '/admin',                     icon: <LayoutDashboard className="w-5 h-5" /> },
        { name: 'إدارة الطلبات',       path: '/admin/orders',              icon: <ShoppingCart  className="w-5 h-5" />, badge: counts.orders },
        { name: 'إدارة الحجوزات',      path: '/admin/bookings',            icon: <BookMarked    className="w-5 h-5" />, badge: counts.bookings },
        { name: 'متجر الهدايا',        path: '/admin/souvenirs',           icon: <Store         className="w-5 h-5" /> },
        { name: 'المهرجانات',          path: '/admin/festivals',           icon: <Calendar      className="w-5 h-5" /> },
        { name: 'الرحلات الخارجية',    path: '/admin/abroad-destinations', icon: <Map           className="w-5 h-5" /> },
        { name: 'النزل الريفية',       path: '/admin/heritage-stays',      icon: <Store         className="w-5 h-5" /> },
        { name: 'المعدات',             path: '/admin/equipments',          icon: <Wrench        className="w-5 h-5" /> },
        { name: 'المواصلات',           path: '/admin/transportations',     icon: <Car           className="w-5 h-5" /> },
        { name: 'طلبات المرشدين',     path: '/admin/guide-requests',      icon: <UserCheck     className="w-5 h-5" />, badge: counts.guideRequests },
        { name: 'المرشدين',            path: '/admin/guides',              icon: <Map           className="w-5 h-5" /> },
        { name: 'طلبات السحب',        path: '/admin/wallet-requests',     icon: <Wallet        className="w-5 h-5" />, badge: counts.walletRequests },
        { name: 'مراقب المحادثات',    path: '/admin/chat-monitor',        icon: <Eye           className="w-5 h-5" /> },
        { name: 'إدارة الموظفين',     path: '/admin/employees',           icon: <Users         className="w-5 h-5" /> },
        { name: 'إعدادات النظام',      path: '/admin/settings',            icon: <Settings      className="w-5 h-5" /> },
        { name: 'تغيير كلمة المرور',  path: '/admin/change-password',     icon: <KeyRound      className="w-5 h-5" /> },
      ];

  return (
    <div className="flex h-screen bg-gray-50 text-gray-900" dir="rtl">

      {/* ── Mobile backdrop ── */}
      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-20 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* ── Sidebar ── */}
      <aside
        className={`
          fixed top-0 right-0 h-full z-30 flex flex-col bg-white border-l border-gray-200 shadow-lg
          transition-transform duration-300 ease-in-out
          ${open ? 'translate-x-0' : 'translate-x-full'}
          lg:static lg:translate-x-0 lg:w-64 lg:shadow-sm
          w-72
        `}
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold text-[var(--luxury-gold)] tracking-wide truncate">
            {panelLabel}
          </h1>
          {/* Close button (mobile only) */}
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/admin' && location.pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium ${
                  isActive
                    ? 'bg-[#1e293b] text-white shadow-md'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                {item.icon}
                <span>{item.name}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full mr-auto animate-pulse">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Logout only — language switcher removed */}
        <div className="p-4 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut className="w-5 h-5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* ── Main area ── */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">

        {/* Top bar with hamburger (mobile only) */}
        <header className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shadow-sm lg:hidden">
          <button
            onClick={() => setOpen(true)}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors"
            aria-label="فتح القائمة"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-bold text-[var(--luxury-gold)] text-base">{panelLabel}</span>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
