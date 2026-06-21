import { Link } from 'react-router';
import { Mail, MapPin, Award, FileText, Instagram, Facebook } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
// @ts-ignore
import logoImg from '../../imports/logo.webp';

/* ─── Payment method cards (3×2 grid inside brand column) ──────────────── */
const paymentMethods = [
  {
    name: 'mastercard',
    label: 'Mastercard',
    bg: '#252525',
    content: (
      <svg viewBox="0 0 36 24" className="w-full h-full p-0.5">
        <circle cx="13" cy="12" r="8" fill="#EB001B" opacity="0.95" />
        <circle cx="23" cy="12" r="8" fill="#F79E1B" opacity="0.95" />
        <path d="M18 5.7a8 8 0 0 1 0 12.6A8 8 0 0 1 18 5.7z" fill="#FF5F00" opacity="0.9" />
      </svg>
    ),
  },
  {
    name: 'visa',
    label: 'Visa',
    bg: '#1A1F71',
    content: (
      <span className="text-white font-black italic text-[13px] tracking-tighter leading-none">VISA</span>
    ),
  },
  {
    name: 'mada',
    label: 'مدى',
    bg: '#FFFFFF',
    content: (
      // Official mada logo: two colored bars left + text right
      <svg viewBox="0 0 60 36" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <rect width="60" height="36" rx="4" fill="#FFFFFF" />
        {/* Teal bar (top) */}
        <rect x="5" y="8" width="16" height="8" rx="1" fill="#00A9CE" />
        {/* Green bar (bottom) */}
        <rect x="5" y="18" width="16" height="8" rx="1" fill="#6CC04A" />
        {/* Arabic مدى */}
        <text x="38" y="16" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1A1A2E" fontFamily="Arial">مدى</text>
        {/* English mada */}
        <text x="38" y="28" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1A1A2E" fontFamily="Arial">mada</text>
      </svg>
    ),
  },
  {
    name: 'applepay',
    label: 'Apple Pay',
    bg: '#000000',
    content: (
      <span className="flex items-center gap-0.5 leading-none">
        {/* Apple  logo */}
        <svg viewBox="0 0 14 17" className="w-2.5 h-3 fill-white flex-shrink-0">
          <path d="M13.17 5.9c-.08.06-1.52.88-1.52 2.69 0 2.1 1.84 2.84 1.9 2.86-.03.1-.29 1.01-.97 1.94-.6.82-1.23 1.64-2.14 1.64-.9 0-1.14-.52-2.18-.52-1.01 0-1.37.54-2.2.54-.84 0-1.45-.78-2.15-1.74C3.12 12.14 2.5 10.41 2.5 8.76c0-2.62 1.7-4.01 3.38-4.01.89 0 1.63.59 2.19.59.53 0 1.36-.62 2.4-.62.39 0 1.7.03 2.7 1.18zM9.38 2.56C9.81 2.02 10.1 1.27 10.1.5c0-.1-.01-.21-.03-.3-.69.03-1.51.46-2.01 1.07-.43.52-.79 1.28-.79 2.05 0 .12.02.24.03.28.04.01.11.02.18.02.62 0 1.46-.41 1.9-.96z" />
        </svg>
        <span className="text-white font-semibold text-[10px] tracking-tight whitespace-nowrap">Pay</span>
      </span>
    ),
  },
  {
    name: 'stcpay',
    label: 'STC Pay',
    bg: '#6A1F7A',
    content: (
      <svg viewBox="0 0 60 36" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <rect width="60" height="36" rx="4" fill="#6A1F7A" />
        {/* STC text */}
        <text x="30" y="15" textAnchor="middle" fontSize="10" fontWeight="900" fill="#FFFFFF" fontFamily="Arial" letterSpacing="1">STC</text>
        {/* Pay text */}
        <text x="30" y="27" textAnchor="middle" fontSize="8" fontWeight="600" fill="#E0B0F0" fontFamily="Arial">Pay</text>
      </svg>
    ),
  },
];

function PaymentGrid({ isRTL }: { isRTL: boolean }) {
  return (
    <div className="pt-4 border-t border-gray-700/60">
      <p className="text-sm font-semibold text-slate-300 mb-3" style={{ fontFamily: 'var(--font-sans)' }}>
        {isRTL ? 'وسائل الدفع المقبولة' : 'Accepted Payments'}
      </p>
      <div className="flex flex-nowrap gap-1.5">
        {paymentMethods.map(({ name, label, bg, content }) => (
          <div
            key={name}
            title={label}
            className="flex items-center justify-center w-11 h-7 rounded-md p-0.5 opacity-80 hover:opacity-100 hover:scale-105 transition-all duration-200 cursor-default overflow-hidden border border-white/10"
            style={{ backgroundColor: bg }}
          >
            {content}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Footer() {
  const { t, isRTL } = useLanguage();

  return (
    <footer
      className="text-white py-16"
      style={{ backgroundColor: '#111827' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 mb-12">

          {/* ── Brand Col ── */}
          <div className="flex flex-col gap-5">
            <Link to="/" className="flex items-start">
              <img src={logoImg} alt="Abha Top Logo" className="w-36 h-28 object-contain" />
            </Link>

            {/* Licenses */}
            <div className="space-y-4">
              <div className={`flex items-start gap-3 ${isRTL ? 'text-right' : ''}`}>
                <Award className="w-5 h-5 shrink-0 mt-1" style={{ color: '#d4af37' }} />
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t('footer.touristLicense')}</p>
                  <p className="text-sm font-bold text-white tracking-widest">40005004</p>
                </div>
              </div>
              <div className={`flex items-start gap-3 ${isRTL ? 'text-right' : ''}`}>
                <FileText className="w-5 h-5 shrink-0 mt-1" style={{ color: '#d4af37' }} />
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t('footer.freelanceCert')}</p>
                  <p className="text-sm font-bold text-white tracking-widest">FL-475740776</p>
                </div>
              </div>
            </div>

            {/* ── Payment Methods Grid ── */}
            <PaymentGrid isRTL={isRTL} />
          </div>

          {/* ── Quick Links ── */}
          <div>
            <p className="text-lg font-bold mb-6 text-white border-b border-gray-800 pb-2 inline-block">
              {t('footer.quickLinks')}
            </p>
            <ul className="space-y-3 text-gray-400" style={{ fontFamily: 'var(--font-sans)' }}>
              <li><a href="/#destinations" className="hover:text-[#d4af37] transition-colors">{t('nav.destinations')}</a></li>
              <li><Link to="/festivals" className="hover:text-[#d4af37] transition-colors">{t('nav.festivals')}</Link></li>
              <li><Link to="/guides" className="hover:text-[#d4af37] transition-colors">{t('nav.guides')}</Link></li>
              <li><Link to="/heritage-stays" className="hover:text-[#d4af37] transition-colors">{t('nav.stays')}</Link></li>
            </ul>
          </div>

          {/* ── Services ── */}
          <div>
            <p className="text-lg font-bold mb-6 text-white border-b border-gray-800 pb-2 inline-block">
              {isRTL ? 'الخدمات' : 'Services'}
            </p>
            <ul className="space-y-3 text-gray-400" style={{ fontFamily: 'var(--font-sans)' }}>
              <li><Link to="/cars" className="hover:text-[#d4af37] transition-colors">{t('nav.cars')}</Link></li>
              <li><Link to="/gear" className="hover:text-[#d4af37] transition-colors">{t('nav.camping')}</Link></li>
              <li><Link to="/store" className="hover:text-[#d4af37] transition-colors">{t('nav.store')}</Link></li>
              <li><a href="/#blog" className="hover:text-[#d4af37] transition-colors">{t('nav.blog')}</a></li>
            </ul>
          </div>

          {/* ── Connect ── */}
          <div className="space-y-6">
            <p className="text-lg font-bold mb-6 text-white border-b border-gray-800 pb-2 inline-block">
              {isRTL ? 'تواصل معنا' : 'Connect With Us'}
            </p>
            <div className="space-y-4">
              <div className={`flex items-start gap-3 ${isRTL ? 'text-right' : ''}`}>
                <Mail className="w-5 h-5 shrink-0 mt-1" style={{ color: '#d4af37' }} />
                <div>
                  <p className="text-xs text-gray-500 mb-1">{isRTL ? 'البريد الإلكتروني' : 'Email'}</p>
                  <p className="text-sm font-bold text-white">abhatop026@gmail.com</p>
                </div>
              </div>
              <div className={`flex items-start gap-3 ${isRTL ? 'text-right' : ''}`}>
                <MapPin className="w-5 h-5 shrink-0 mt-1" style={{ color: '#d4af37' }} />
                <div>
                  <p className="text-xs text-gray-500 mb-1">{isRTL ? 'الموقع' : 'Location'}</p>
                  <p className="text-sm font-bold text-white">
                    {isRTL ? 'أبها، المملكة العربية السعودية' : 'Abha, Saudi Arabia'}
                  </p>
                </div>
              </div>

              {/* Social Media */}
              <div className="pt-4 border-t border-gray-800 flex flex-wrap items-center gap-3">
                <a
                  href="https://www.instagram.com/abhatoptour?igsh=MWFtNmFmOXl5eTdpYw=="
                  target="_blank" rel="noopener noreferrer"
                  className="p-2 bg-gray-800 rounded-lg hover:bg-[#E1306C] hover:text-white transition-all text-gray-400"
                  title="Instagram"
                >
                  <Instagram className="w-5 h-5" />
                </a>
                <a
                  href="https://www.facebook.com/profile.php?id=61589145695210&locale=ar_AR"
                  target="_blank" rel="noopener noreferrer"
                  className="p-2 bg-gray-800 rounded-lg hover:bg-[#1877F2] hover:text-white transition-all text-gray-400"
                  title="Facebook"
                >
                  <Facebook className="w-5 h-5" />
                </a>
                {/* TikTok */}
                <a
                  href="https://www.tiktok.com/@abhatop"
                  target="_blank" rel="noopener noreferrer"
                  className="p-2 bg-gray-800 rounded-lg hover:bg-black hover:text-white transition-all text-gray-400"
                  title="TikTok"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.76a4.85 4.85 0 0 1-1.01-.07z" />
                  </svg>
                </a>
                {/* WhatsApp */}
                <a
                  href="https://wa.me/966537537213"
                  target="_blank" rel="noopener noreferrer"
                  className="p-2 bg-gray-800 rounded-lg hover:bg-[#25D366] hover:text-white transition-all text-gray-400"
                >
                  <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* ── Bottom Bar (copyright + legal only) ── */}
        <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-gray-500 text-sm">
          <p style={{ fontFamily: 'var(--font-sans)' }}>{t('footer.copyright')}</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition-colors">
              {isRTL ? 'سياسة الخصوصية' : 'Privacy Policy'}
            </a>
            <a href="#" className="hover:text-white transition-colors">
              {isRTL ? 'الشروط والأحكام' : 'Terms of Service'}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
