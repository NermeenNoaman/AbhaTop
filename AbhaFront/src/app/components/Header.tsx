import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router';
import { Globe, Menu, X, MessageCircle, User as UserIcon, LogOut, Calendar, LayoutDashboard, ShoppingCart, ChevronDown } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useChat } from '../context/ChatContext';
import { useCart } from '../context/CartContext';

import { ChatDropdown } from './ChatDropdown';
import { CartModal } from './CartModal';
// @ts-ignore
import logoImg from '../../imports/logo.webp';
import { logout, clearAuthFromStorage } from '../services/authService';

export function Header() {
  const { language, setLanguage, t, isRTL } = useLanguage();
  const { rooms, hasUnreadMessages, totalUnread } = useChat();
  // ── Cart from global context (single source of truth) ──────────────────────
  const { cart, setCart, refreshCart, cartItemCount } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [showChatDropdown, setShowChatDropdown] = useState(false);
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const langDropdownRef = useRef<HTMLDivElement>(null);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mobileDropdownOpen, setMobileDropdownOpen] = useState<string | null>(null);

  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const userName = localStorage.getItem('userName') || '';
  const userInitial = userName.charAt(0).toUpperCase() || 'U';
  const userRole = localStorage.getItem('userRole')?.toLowerCase() || '';
  const isAdmin = userRole === 'admin';
  const isEmployee = userRole === 'employee';
  // Cart is only for regular users (not admin/employee) on desktop
  const showCart = isLoggedIn && !isAdmin && !isEmployee;
  // On mobile, always show the cart icon (guests get redirected to login)
  const showMobileCart = !isAdmin && !isEmployee;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (langDropdownRef.current && !langDropdownRef.current.contains(e.target as Node)) {
        setShowLangDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Real-time unread tracking is now handled entirely by ChatContext.
  // Header only needs to read `hasUnreadMessages` from useChat().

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


  const navLinkClass = "relative px-2.5 xl:px-2 py-2 rounded-lg transition-all hover:text-[var(--luxury-gold)] whitespace-nowrap group";
  const navLinkStyle = (isActive: boolean) => ({
    color: isActive ? 'var(--luxury-gold)' : '#9ca3af',
    fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)',
  });
  const underline = (isActive: boolean) =>
    `absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-[var(--luxury-gold)] transition-all duration-300 rounded-full ${isActive ? 'w-4/5' : 'w-0 group-hover:w-1/2'}`;

  const navLinks = [
    { to: '/',              label: t('nav.home') },
    { label: t('nav.destinations'), hasDropdown: true, children: [
      { to: '/destinations', label: isRTL ? 'واجهات محلية' : 'Local Destinations' },
      { to: '/abroad-destinations', label: isRTL ? 'واجهات عالمية' : 'Abroad Destinations' }
    ] },
    { to: '/festivals',     label: t('nav.festivals') },
    { to: '/guides',        label: t('nav.guides') },
    { to: '/heritage-stays',label: t('nav.stays') },
    { to: '/cars',          label: t('nav.cars') },
    { to: '/gear',          label: t('nav.camping') },
    { to: '/store',         label: t('nav.store') },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 shadow-md p-0" style={{ backgroundColor: '#111827' }}>
        <div className="max-w-full mx-auto px-2 md:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 xl:gap-4">

            {/* Logo */}
            <Link to="/" className="flex items-start shrink-0 self-start">
              <img src={logoImg} alt="Abha Top Logo" className="w-20 h-16 md:w-32 md:h-24 object-contain -mt-1" />
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden xl:flex items-center gap-2 xl:gap-4">
              {navLinks.map((item) => {
                if (item.hasDropdown) {
                  return (
                    <div key={item.label} className="relative group">
                      <button
                        className={navLinkClass}
                        style={{ color: '#9ca3af', fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}
                      >
                        {item.label}
                        <span className="absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 bg-[var(--luxury-gold)] transition-all duration-300 rounded-full w-0 group-hover:w-1/2" />
                      </button>
                      <div className={`absolute top-full mt-2 w-48 bg-[#1f2937] border border-white/10 rounded-xl shadow-2xl py-2 z-[60] opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all ${isRTL ? 'right-0' : 'left-0'}`}>
                        {item.children?.map(child => (
                          <Link
                            key={child.to}
                            to={child.to}
                            className={`block px-4 py-2.5 text-sm transition-colors hover:bg-white/5 hover:text-[var(--luxury-gold)] ${location.pathname === child.to ? 'text-[var(--luxury-gold)]' : 'text-gray-300'}`}
                            style={{ fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}
                          >
                            {child.label}
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.to}
                    to={item.to!}
                    end={item.to === '/'}
                    className={navLinkClass}
                    style={({ isActive }) => navLinkStyle(isActive)}
                  >
                    {({ isActive }) => (
                      <>
                        {item.label}
                        <span className={underline(isActive)} />
                      </>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Right side actions */}
            <div className="flex items-center gap-2 shrink-0">

              {/* ── Language Globe (icon-only dropdown) ── */}
              <div ref={langDropdownRef} className="relative hidden xl:block">
                <button
                  id="lang-toggle-btn"
                  onClick={() => setShowLangDropdown(prev => !prev)}
                  className="flex items-center justify-center w-9 h-9 border border-gray-600 rounded-lg transition-all hover:border-[var(--luxury-gold)] hover:text-[var(--luxury-gold)]"
                  style={{ color: '#9ca3af' }}
                  title={isRTL ? 'تغيير اللغة' : 'Change Language'}
                >
                  <Globe className="w-4 h-4" />
                </button>
                {showLangDropdown && (
                  <div
                    className={`absolute top-full mt-2 w-36 bg-[#1f2937] border border-white/10 rounded-xl shadow-2xl py-2 z-[60] ${isRTL ? 'right-0' : 'right-0'}`}
                  >
                    <button
                      onClick={() => { setLanguage('ar'); setShowLangDropdown(false); }}
                      className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ${language === 'ar' ? 'text-[var(--luxury-gold)] bg-white/5' : 'text-gray-300 hover:bg-white/5'}`}
                      style={{ fontFamily: 'var(--font-sans)' }}
                    >
                      <span className="text-base">🇸🇦</span>
                      العربية
                    </button>
                    <button
                      onClick={() => { setLanguage('en'); setShowLangDropdown(false); }}
                      className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm transition-colors ${language === 'en' ? 'text-[var(--luxury-gold)] bg-white/5' : 'text-gray-300 hover:bg-white/5'}`}
                      style={{ fontFamily: 'var(--font-serif)' }}
                    >
                      <span className="text-base">🇬🇧</span>
                      English
                    </button>
                  </div>
                )}
              </div>

              {/* ── Messages Icon ── */}
              {isLoggedIn && (
                <div className="relative">
                  <button
                    className="flex items-center justify-center w-9 h-9 border border-gray-600 rounded-lg transition-all hover:border-[var(--luxury-gold)] hover:text-[var(--luxury-gold)] relative"
                    style={{ color: '#9ca3af' }}
                    title={isRTL ? 'الرسائل' : 'Messages'}
                    onClick={() => {
                      localStorage.setItem('lastChatVisit', Date.now().toString());
                      setShowChatDropdown(prev => !prev);
                    }}
                  >
                    <MessageCircle className="w-5 h-5" />
                    {totalUnread > 0 && (
                      <span
                        className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-black rounded-full flex items-center justify-center px-1 border border-[#111827] shadow-lg animate-bounce"
                        aria-label="Unread messages"
                      >
                        {totalUnread > 99 ? '99+' : totalUnread}
                      </span>
                    )}
                  </button>
                  {showChatDropdown && (
                    <ChatDropdown onClose={() => setShowChatDropdown(false)} />
                  )}
                </div>
              )}

              {/* ── Cart Icon (global, non-admin logged-in users) ── */}
              {showCart && (
                <button
                  id="header-cart-btn"
                  onClick={() => setIsCartOpen(true)}
                  className="relative flex items-center justify-center w-9 h-9 border border-gray-600 rounded-lg transition-all hover:border-[var(--luxury-gold)] hover:text-[var(--luxury-gold)]"
                  style={{ color: '#9ca3af' }}
                  title={isRTL ? 'سلة المشتريات' : 'Shopping Cart'}
                >
                  <ShoppingCart className="w-5 h-5" />
                  {cartItemCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] bg-[var(--luxury-gold)] text-black text-[10px] font-black rounded-full flex items-center justify-center px-0.5 border border-[#111827]">
                      {cartItemCount}
                    </span>
                  )}
                </button>
              )}

              {/* ── My Bookings ── */}
              {isLoggedIn && (
                <button
                  onClick={() => navigate('/bookings')}
                  className="hidden xl:flex items-center gap-2 px-4 py-2 border-2 border-[var(--luxury-gold)] text-[var(--luxury-gold)] rounded-lg transition-all hover:bg-[var(--luxury-gold)]/10 hover:shadow-lg active:scale-95 whitespace-nowrap"
                  style={{ fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}
                >
                  <Calendar className="w-4 h-4" />
                  <span className="text-sm font-bold">{isRTL ? 'حجوزاتي' : 'My Bookings'}</span>
                </button>
              )}

              {/* ── User Avatar / Login ── */}
              {isLoggedIn ? (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="w-10 h-10 rounded-full flex items-center justify-center text-black font-bold shadow-lg border-2 border-white/20 select-none transition-transform hover:scale-105 active:scale-95"
                    style={{ backgroundColor: '#d4af37' }}
                  >
                    {userInitial}
                  </button>

                  {userMenuOpen && (
                    <div className={`absolute top-full mt-2 w-48 bg-[#1f2937] border border-white/10 rounded-xl shadow-2xl py-2 z-[60] ${isRTL ? 'left-0' : 'right-0'}`}>
                      <button
                        onClick={() => { setUserMenuOpen(false); navigate('/profile', { state: { activeTab: 'info' } }); }}
                        className={`w-full px-4 py-2.5 text-sm text-gray-300 hover:bg-white/5 flex items-center gap-3 transition-colors ${isRTL ? 'text-right flex-row-reverse' : 'text-left'}`}
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        <UserIcon className="w-4 h-4" />
                        <span>{t('auth.settings')}</span>
                      </button>
                      {isAdmin && (
                        <>
                          <div className="h-px bg-white/5 my-1" />
                          <button
                            onClick={() => { setUserMenuOpen(false); navigate('/admin'); }}
                            className={`w-full px-4 py-2.5 text-sm text-[var(--luxury-gold)] hover:bg-white/5 flex items-center gap-3 transition-colors ${isRTL ? 'text-right flex-row-reverse' : 'text-left'}`}
                            style={{ fontFamily: 'var(--font-sans)' }}
                          >
                            <LayoutDashboard className="w-4 h-4" />
                            <span>{isRTL ? 'لوحة التحكم' : 'Dashboard'}</span>
                          </button>
                        </>
                      )}
                      <div className="h-px bg-white/5 my-1" />
                      <button
                        onClick={handleLogout}
                        className={`w-full px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 flex items-center gap-3 transition-colors ${isRTL ? 'text-right flex-row-reverse' : 'text-left'}`}
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        <LogOut className="w-4 h-4" />
                        <span>{t('auth.logout')}</span>
                      </button>
                    </div>
                  )}

                  {userMenuOpen && (
                    <div className="fixed inset-0 z-50" onClick={() => setUserMenuOpen(false)} />
                  )}
                </div>
              ) : (
                <Link
                  to="/login"
                  className="px-6 py-2.5 rounded-lg text-black font-bold transition-all hover:opacity-90 shadow-md whitespace-nowrap shrink-0"
                  style={{ backgroundColor: '#d4af37', fontFamily: isRTL ? 'var(--font-sans)' : 'var(--font-serif)' }}
                >
                  {t('nav.bookNow')}
                </Link>
              )}

              {/* ── Mobile Hamburger ── */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="xl:hidden p-2 flex items-center justify-center"
                style={{ color: '#9ca3af' }}
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>

          {/* ── Mobile Menu ── */}
          {mobileMenuOpen && (
            <nav className="xl:hidden pb-4 flex flex-col gap-2 border-t border-gray-800">
              {navLinks.map((item) => {
                if (item.hasDropdown) {
                  const isOpen = mobileDropdownOpen === item.label;
                  return (
                    <div key={item.label} className="flex flex-col border-b border-gray-800/50 pb-2 mb-1">
                      <button 
                        onClick={() => setMobileDropdownOpen(isOpen ? null : item.label)}
                        className="px-4 py-2 font-bold text-gray-500 w-full flex justify-between items-center" 
                        style={{ fontFamily: 'var(--font-sans)' }}
                      >
                        {item.label}
                        <ChevronDown className={`w-4 h-4 text-white transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      
                      {isOpen && (
                        <div className="flex flex-col pl-6 pr-6 gap-1 border-l-2 border-gray-800 ml-4 animate-fade-in">
                          {item.children?.map(child => (
                            <NavLink
                              key={child.to}
                              to={child.to}
                              className="px-4 py-2 hover:text-[var(--luxury-gold)] rounded-lg transition-all text-sm"
                              style={({ isActive }) => ({ color: isActive ? 'var(--luxury-gold)' : '#9ca3af', fontFamily: 'var(--font-sans)' })}
                              onClick={() => { setMobileMenuOpen(false); setMobileDropdownOpen(null); }}
                            >
                              {child.label}
                            </NavLink>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={item.to}
                    to={item.to!}
                    end={item.to === '/'}
                    className="px-4 py-3 hover:text-[var(--luxury-gold)] rounded-lg transition-all"
                    style={({ isActive }) => ({ color: isActive ? 'var(--luxury-gold)' : '#9ca3af', fontFamily: 'var(--font-sans)' })}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    {item.label}
                  </NavLink>
                );
              })}

              {isLoggedIn && (
                <button
                  onClick={() => { setMobileMenuOpen(false); navigate('/bookings'); }}
                  className="mx-4 mt-2 px-4 py-3 border-2 border-[var(--luxury-gold)] text-[var(--luxury-gold)] rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95 xl:hidden"
                  style={{ fontFamily: 'var(--font-sans)' }}
                >
                  <Calendar className="w-5 h-5" />
                  <span>{isRTL ? 'حجوزاتي' : 'My Bookings'}</span>
                </button>
              )}


              {/* Mobile Lang Toggle (icon + text) */}
              <button
                onClick={() => { setLanguage(language === 'en' ? 'ar' : 'en'); setMobileMenuOpen(false); }}
                className="px-4 py-3 flex items-center gap-2 hover:text-[var(--luxury-gold)] mt-2 rounded-lg xl:hidden"
                style={{ color: '#9ca3af', fontFamily: 'var(--font-sans)' }}
              >
                <Globe className="w-5 h-5" />
                <span>{t('nav.langSwitcher')}</span>
              </button>
            </nav>
          )}
        </div>
      </header>

      {/* ── Global Cart Modal ── */}
      {(showCart || isLoggedIn) && (
        <CartModal
          isOpen={isCartOpen}
          onClose={() => setIsCartOpen(false)}
          cart={cart}
          setCart={setCart}
          refreshCart={refreshCart}
        />
      )}
    </>
  );
}