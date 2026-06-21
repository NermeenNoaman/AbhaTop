import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router';
import { Map, LogOut, User, MessageCircle, Wallet, Images, KeyRound, Menu, X, CalendarDays, Star, LayoutDashboard } from 'lucide-react';
import { clearAuthFromStorage } from '../services/authService';
import api from '../services/api';
import { useChat } from '../context/ChatContext';
import signalrService from '../services/signalrService';

const GUIDE_ALLOWED_ROLES = ['tourguide', 'approvedguide'];
const GUIDE_STEP_ROUTES: Record<string, string> = {
  pending:              '/guide/complete-profile',
  pendingpayment:       '/guide/payment',
  pendingadminapproval: '/guide/waiting',
};

export default function GuideLayout() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const [open, setOpen] = useState(false);
  const { totalUnread } = useChat();
  const [newBookingsCount, setNewBookingsCount] = useState(0);

  // Close sidebar on route change (mobile UX)
  useEffect(() => { setOpen(false); }, [location.pathname]);

  // Bookings notification logic
  useEffect(() => {
    if (location.pathname.includes('/guide/bookings')) {
      localStorage.setItem('guideLastCheckedBookingsTime', new Date().toISOString());
      setNewBookingsCount(0);
    }
  }, [location.pathname]);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const response = await api.get('/Bookings?pageSize=100');
        const raw = response.data;
        const allBookings = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.bookings) ? raw.bookings : [];
        const lastCheckedStr = localStorage.getItem('guideLastCheckedBookingsTime');
        const lastChecked = lastCheckedStr ? new Date(lastCheckedStr) : new Date(0);
        
        const newCount = allBookings.filter((b: any) => {
          const bDateStr = b.bookingDate || b.BookingDate || b.createdAt || b.CreatedAt || b.startDate || b.StartDate || '';
          const bDate = new Date(bDateStr);
          return bDate > lastChecked;
        }).length;
        
        if (!window.location.pathname.includes('/guide/bookings')) {
           setNewBookingsCount(newCount);
        }
      } catch (e) {
        console.error("Failed to fetch bookings for notifications", e);
      }
    };

    fetchBookings();
    const interval = setInterval(fetchBookings, 15000); // Check every 15 seconds

    // Add Real-time Listener for bookings
    const handleNewBooking = () => {
      fetchBookings();
    };
    signalrService.on("ReceiveNewBooking", handleNewBooking);

    return () => {
      clearInterval(interval);
      signalrService.off("ReceiveNewBooking", handleNewBooking);
    };
  }, []);

  // ── Route Guard ─────────────────────────────────────────────────────────
  useEffect(() => {
    const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!isLoggedIn) { navigate('/login', { replace: true }); return; }

    const roleLower = (localStorage.getItem('userRole') || '').trim().toLowerCase();
    if (GUIDE_ALLOWED_ROLES.includes(roleLower)) return;

    const stepRoute = GUIDE_STEP_ROUTES[roleLower];
    if (stepRoute) { navigate(stepRoute, { replace: true }); return; }

    navigate('/', { replace: true });
  }, [navigate]);

  const handleLogout = () => {
    clearAuthFromStorage();
    navigate('/login');
    window.location.reload();
  };

  const navItems = [
    { name: 'لوحة التحكم',         path: '/guide/dashboard',        icon: <LayoutDashboard className="w-5 h-5" /> },
    { name: 'الملف الشخصي',        path: '/guide/profile',          icon: <User          className="w-5 h-5" /> },
    { name: 'رسائل السياح',        path: '/guide/messages',         icon: <MessageCircle className="w-5 h-5" /> },
    { name: 'عروضي السياحية',      path: '/guide/destinations',     icon: <Map           className="w-5 h-5" /> },
    { name: 'معرض جولاتي',         path: '/guide/gallery',          icon: <Images        className="w-5 h-5" /> },
    { name: 'حجوزاتي',             path: '/guide/bookings',         icon: <CalendarDays  className="w-5 h-5" /> },
    { name: 'محفظتي الرقمية',      path: '/guide/wallet',           icon: <Wallet        className="w-5 h-5" /> },
    { name: 'تغيير كلمة المرور',   path: '/guide/change-password',  icon: <KeyRound      className="w-5 h-5" /> },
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
          <div className="flex items-center gap-2">
            <Map className="w-6 h-6 text-[#1e293b] shrink-0" />
            <h1 className="text-lg font-bold text-[var(--luxury-gold)] tracking-wide">
              بوابة المرشد
            </h1>
          </div>
          {/* Close button (mobile only) */}
          <button
            onClick={() => setOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
            
            // Determine badge count
            let unreadCount = 0;
            if (item.path === '/guide/messages') unreadCount = totalUnread;
            if (item.path === '/guide/bookings') unreadCount = newBookingsCount;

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
                {unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full mr-auto animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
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

        {/* Top bar with hamburger */}
        <header className="flex items-center gap-3 px-4 py-3 bg-white border-b border-gray-200 shadow-sm lg:hidden">
          <button
            onClick={() => setOpen(true)}
            className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition-colors"
            aria-label="فتح القائمة"
          >
            <Menu className="w-6 h-6" />
          </button>
          <span className="font-bold text-[var(--luxury-gold)] text-base">بوابة المرشد</span>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-5xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
