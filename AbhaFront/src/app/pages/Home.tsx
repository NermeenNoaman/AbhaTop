import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import Slider from 'react-slick';
import 'slick-carousel/slick/slick.css';
import 'slick-carousel/slick/slick-theme.css';
import { 
  Mountain, 
  Search, 
  MapPin,
  Play,
  ArrowRight,
  Compass,
  X,
  BadgeCheck,
  Shield,
  Headphones,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Users,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { LocationSection } from '../components/LocationSection';
import { useLanguage } from '../context/LanguageContext';
import { systemSettingsService, SystemSettings } from '../services/systemSettingsService';
import { getFullImageUrl } from '../services/api';
import { getAllFestivals, FestivalResponseDto } from '../services/festivalService';
import { getAllHeritageStays, HeritageStayResponseDto } from '../services/heritageStayService';
import { destinationApi, Destination } from '../services/destinationService';
import { abroadDestinationService, AbroadDestination } from '../services/abroadDestinationService';
import HeritageStayCard from '../components/HeritageStayCard';
import { slugify } from '../utils/slugify';

export default function Home() {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxContent, setLightboxContent] = useState<string>('');
  const [selectedDestination, setSelectedDestination] = useState<string>('');
  const [selectedActivity, setSelectedActivity] = useState<string>('');
  const [destinationDropdownOpen, setDestinationDropdownOpen] = useState(false);
  const [activityDropdownOpen, setActivityDropdownOpen] = useState(false);
  const [showSplash, setShowSplash] = useState(false);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [dynamicFestivals, setDynamicFestivals] = useState<FestivalResponseDto[]>([]);
  const [dynamicStays, setDynamicStays] = useState<HeritageStayResponseDto[]>([]);
  const [dynamicDestinations, setDynamicDestinations] = useState<Destination[]>([]);
  const [dynamicAbroad, setDynamicAbroad] = useState<AbroadDestination[]>([]);
  const [isLoadingDynamic, setIsLoadingDynamic] = useState(true);

  useEffect(() => {
    // Check if splash has been shown in this session
    const hasShownSplash = sessionStorage.getItem('hasShownSplash');
    if (!hasShownSplash) {
      setShowSplash(true);
      sessionStorage.setItem('hasShownSplash', 'true');
    }

    const fetchDynamicData = async () => {
      try {
        setIsLoadingDynamic(true);
        const [festivalsData, staysData, settingsData, destinationsData, abroadData] = await Promise.all([
          getAllFestivals({ pageSize: 10 }),
          getAllHeritageStays({ pageSize: 10 }),
          systemSettingsService.getSettings(),
          destinationApi.getAll({ pageSize: 12 }).catch(() => []),
          abroadDestinationService.getAll().catch(() => []),
        ]);
        
        setDynamicFestivals(festivalsData.data);
        setDynamicStays(staysData.data);
        setSettings(settingsData);
        setDynamicDestinations(Array.isArray(destinationsData) ? destinationsData : (destinationsData?.data ?? []));
        setDynamicAbroad(Array.isArray(abroadData) ? abroadData : (abroadData?.data ?? []));
      } catch (error) {
        console.error('Failed to fetch dynamic data for home page', error);
      } finally {
        setIsLoadingDynamic(false);
      }
    };
    fetchDynamicData();
  }, []);

  const NextArrow = (props: any) => {
    const { onClick } = props;
    return (
      <button
        onClick={onClick}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full flex items-center justify-center shadow-xl hover:bg-opacity-90 transition-all cursor-pointer group"
        style={{ backgroundColor: '#94a3b8' }}
        aria-label="Next"
      >
        <ChevronRight className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
      </button>
    );
  };

  const PrevArrow = (props: any) => {
    const { onClick } = props;
    return (
      <button
        onClick={onClick}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12 rounded-full flex items-center justify-center shadow-xl hover:bg-opacity-90 transition-all cursor-pointer group"
        style={{ backgroundColor: '#94a3b8' }}
        aria-label="Previous"
      >
        <ChevronLeft className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
      </button>
    );
  };

  const destinationOptions = [
    { label: isRTL ? 'أبها'           : 'Abha',          value: isRTL ? 'أبها'           : 'Abha'          },
    { label: isRTL ? 'نجران'          : 'Najran',        value: isRTL ? 'نجران'          : 'Najran'        },
    { label: isRTL ? 'جازان'          : 'Jazan',         value: isRTL ? 'جازان'          : 'Jazan'         },
    { label: isRTL ? 'رجال ألمع'      : 'Rijal Almaa',   value: isRTL ? 'رجال ألمع'      : 'Rijal Almaa'   },
    { label: isRTL ? 'فرسان'          : 'Farasan',       value: isRTL ? 'فرسان'          : 'Farasan'       },
    { label: isRTL ? 'الباحة'         : 'Al-Baha',       value: isRTL ? 'الباحة'         : 'Al-Baha'       },
    { label: isRTL ? 'الطائف'         : 'Taif',          value: isRTL ? 'الطائف'         : 'Taif'          },
    { label: isRTL ? 'مكة المكرمة'    : 'Makkah',        value: isRTL ? 'مكة المكرمة'    : 'Makkah'        },
    { label: isRTL ? 'المدينة المنورة' : 'Madinah',       value: isRTL ? 'المدينة المنورة' : 'Madinah'       },
    { label: isRTL ? 'العلا'          : 'Al-Ula',        value: isRTL ? 'العلا'          : 'Al-Ula'        },
    { label: isRTL ? 'حائل'           : 'Hail',          value: isRTL ? 'حائل'           : 'Hail'          },
    { label: isRTL ? 'تبوك'           : 'Tabuk',         value: isRTL ? 'تبوك'           : 'Tabuk'         },
    { label: isRTL ? 'الأحساء'        : 'Al-Ahsa',       value: isRTL ? 'الأحساء'        : 'Al-Ahsa'       },
    { label: isRTL ? 'الدرعية'        : 'Diriyah',       value: isRTL ? 'الدرعية'        : 'Diriyah'       },
  ];

  // ── Activity options — exact DB strings, AR/EN ──────────────────────────
  const activityOptions = isRTL
    ? [
        { label: 'غوص',                     value: 'غوص' },
        { label: 'هايكنج وتنزه',             value: 'هايكنج وتنزه' },
        { label: 'تخييم',                    value: 'تخييم' },
        { label: 'تسلق الجبال',              value: 'تسلق الجبال' },
        { label: 'طيران شراعي',              value: 'طيران شراعي' },
        { label: 'جولات ثقافية وتراثية',     value: 'جولات ثقافية وتراثية' },
        { label: 'استرخاء واستجمام',         value: 'استرخاء واستجمام' },
      ]
    : [
        { label: 'Scuba Diving',    value: 'Scuba Diving' },
        { label: 'Hiking',          value: 'Hiking' },
        { label: 'Camping',         value: 'Camping' },
        { label: 'Mountain Climbing', value: 'Mountain Climbing' },
        { label: 'Paragliding',     value: 'Paragliding' },
        { label: 'Cultural Tours',  value: 'Cultural Tours' },
        { label: 'Relaxation',      value: 'Relaxation' },
      ];

  // ── Search handler: navigates to /destinations with encoded query params ────────
  const handleSearch = () => {
    const params = new URLSearchParams();
    // URLSearchParams.set() encodes values automatically — no need for encodeURIComponent
    if (selectedDestination.trim()) params.set('location', selectedDestination.trim());
    if (selectedActivity.trim())   params.set('activity', selectedActivity.trim());
    navigate(`/destinations?${params.toString()}`);
  };

  // Using dynamic data from API only — no static fallback
  const destinations = dynamicStays.map(stay => ({
    id: stay.id,
    name: stay.titleEn,
    nameAr: stay.titleAr,
    region: stay.locationEn,
    regionAr: stay.locationAr,
    price: stay.pricePerNight,
    image: getFullImageUrl(stay.mainImage || ''),
    hasVideo: (stay.mainImage?.includes('/video/') || /\.(mp4|mov|webm)$/i.test(stay.mainImage || ''))
  }));

  // Safe formatting function
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    return dateString.split("T")[0]; 
  };

  // Using dynamic data from API only — no static fallback
  const festivals = dynamicFestivals.map(fest => ({
    id: fest.id,
    name: fest.titleEn,
    nameAr: fest.titleAr,
    date: `${formatDate(fest.startDate)} - ${formatDate(fest.endDate)}`,
    dateAr: `${formatDate(fest.startDate)} - ${formatDate(fest.endDate)}`,
    location: fest.locationEn,
    locationAr: fest.locationAr,
    image: getFullImageUrl(fest.image || ''),
    description: '',
    hasVideo: (fest.image?.includes('/video/') || /\.(mp4|mov|webm)$/i.test(fest.image || '')),
    videoUrl: (fest.image?.includes('/video/') || /\.(mp4|mov|webm)$/i.test(fest.image || '')) ? getFullImageUrl(fest.image || '') : ''
  }));

  return (
    <div className="min-h-screen overflow-x-hidden" style={{ backgroundColor: '#faf8f3' }} dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      {/* Hero Section with Dynamic Background */}
      <section 
        className="relative h-[515px] md:h-[615px] flex items-center justify-center overflow-hidden"
      >
        {/* Background Media */}
        <div className="absolute inset-0 z-0">
          {settings?.startScreen ? (
            (settings.startScreen.includes('video') || settings.startScreen.endsWith('.mp4') || settings.startScreen.endsWith('.webm')) ? (
              <video 
                src={getFullImageUrl(settings.startScreen)} 
                autoPlay 
                muted 
                loop 
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <div 
                className="w-full h-full bg-cover bg-center"
                style={{ backgroundImage: `url(${getFullImageUrl(settings.startScreen)})` }}
              />
            )
          ) : (
            <div 
              className="w-full h-full"
              style={{ background: 'linear-gradient(135deg, #1a3a0f 0%, #2d5016 50%, #1a3a0f 100%)' }}
            />
          )}
          {/* Gradients for better readability */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/20 to-black/70" />
        </div>
        
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 max-w-[110px] md:max-w-[210px] opacity-70 transition-all duration-700 hover:rotate-3 hover:scale-110 drop-shadow-2xl">
          <img 
            src="/images/logo_hero.webp" 
            alt="Abha Top Logo" 
            className="w-full h-auto object-contain"
          />
        </div>
      </section>

      <div className="relative z-10 -mt-2">
        <QattDivider />
      </div>

      {/* Search Bar Below Hero - Slim & Sleek */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 py-8 md:py-12">
        {/* Search Bar Header */}
        <h2 
          className="mb-8 text-xl md:text-2xl text-gray-800 text-center tracking-tight"
          style={{ 
            fontFamily: 'var(--font-arabic)',
            fontWeight: 600,
          }}
        >
          {t('home.hero.searchTitle')}
        </h2>

        <div
          className="backdrop-blur-md rounded-full shadow-lg max-w-3xl mx-auto transition-all hover:shadow-xl"
          style={{
            background: 'rgba(15, 23, 42, 0.95)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '8px 16px'
          }}
        >

          <div className={`flex flex-row items-stretch gap-0 divide-x divide-white/20 ${isRTL ? 'flex-row-reverse divide-x-reverse' : ''}`}>
            {/* Destination */}
            <div className="flex-1 relative p-2 md:p-4 group">
              <label className={`block text-xs uppercase tracking-widest mb-2 transition-colors group-hover:text-[#d4af37] ${isRTL ? 'text-right' : 'text-left'}`} style={{ color: 'white', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                {isRTL ? 'الوجهة' : 'Destination'}
              </label>
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <MapPin className="w-5 h-5 flex-shrink-0 text-white/70" />
                <input
                  type="text"
                  placeholder={isRTL ? 'أدخل الوجهة' : 'Destination'}
                  className={`bg-transparent outline-none w-full text-white placeholder:text-transparent md:placeholder:text-white/50 transition-colors ${isRTL ? 'text-right' : 'text-left'}`}
                  value={selectedDestination}
                  onChange={(e) => setSelectedDestination(e.target.value)}
                  onFocus={() => setDestinationDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setDestinationDropdownOpen(false), 200)}
                />
                <ChevronDown className="w-5 h-5 text-white/50" />
              </div>
              {destinationDropdownOpen && (
                <div className="absolute z-20 left-0 right-0 mt-4 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl overflow-hidden border border-white/20">
                  {destinationOptions
                    .filter(option => option.label.toLowerCase().includes(selectedDestination.toLowerCase()))
                    .map(option => (
                      <div
                        key={option.value}
                        className="px-6 py-3 cursor-pointer hover:bg-[#d4af37] hover:text-white transition-all border-b border-gray-100 last:border-b-0 text-gray-800 text-right"
                        style={{ fontFamily: 'var(--font-sans)', direction: 'rtl' }}
                        onMouseDown={(e) => {
                          e.preventDefault(); // Prevent input onBlur from firing before this
                          setSelectedDestination(option.label);
                          setDestinationDropdownOpen(false);
                        }}
                      >
                        {option.label}
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Trip Type / Activity */}
            <div className="flex-1 relative p-2 md:p-4 group">
              <label className={`block text-xs uppercase tracking-widest mb-2 transition-colors group-hover:text-[#d4af37] ${isRTL ? 'text-right' : 'text-left'}`} style={{ color: 'white', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                {isRTL ? 'نوع النشاط' : 'Trip Type'}
              </label>
              <div className={`flex items-center gap-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                <Compass className="w-5 h-5 flex-shrink-0 text-white/70" />
                <input
                  type="text"
                  placeholder={isRTL ? 'أدخل النشاط' : 'Trip Type'}
                  className={`bg-transparent outline-none w-full text-white placeholder:text-transparent md:placeholder:text-white/50 transition-colors ${isRTL ? 'text-right' : 'text-left'}`}
                  value={selectedActivity}
                  onChange={(e) => setSelectedActivity(e.target.value)}
                  onFocus={() => setActivityDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setActivityDropdownOpen(false), 200)}
                />
                <ChevronDown className="w-5 h-5 text-white/50" />
              </div>
              {activityDropdownOpen && (
                <div className="absolute z-20 left-0 right-0 mt-4 bg-white/95 backdrop-blur-md rounded-xl shadow-2xl overflow-hidden border border-white/20">
                  {activityOptions
                    .filter(option => option.label.toLowerCase().includes(selectedActivity.toLowerCase()))
                    .map(option => (
                      <div
                        key={option.value}
                        className="px-6 py-3 cursor-pointer hover:bg-[#d4af37] hover:text-white transition-all border-b border-gray-100 last:border-b-0 text-gray-800 text-right"
                        style={{ fontFamily: 'var(--font-sans)', direction: 'rtl' }}
                        onMouseDown={(e) => {
                          e.preventDefault(); // Prevent input onBlur from firing before this
                          setSelectedActivity(option.label);
                          setActivityDropdownOpen(false);
                        }}
                      >
                        {option.label}
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Search Button */}
            <div className="p-1.5 md:p-2 flex items-center justify-center">
              <button
                onClick={handleSearch}
                className="w-auto px-4 md:px-8 py-2 md:py-2.5 rounded-full text-black font-extrabold flex items-center justify-center gap-1.5 md:gap-2 hover:scale-105 transition-all shadow-xl whitespace-nowrap"
                style={{ backgroundColor: '#d4af37', fontFamily: 'var(--font-sans)' }}
              >
                <Search className="w-3.5 h-3.5 md:w-4 h-4" />
                <span className="text-xs md:text-sm">{isRTL ? 'ابحث' : 'SEARCH'}</span>
              </button>
            </div>
        </div>
      </div>
    </div>

      {/* About Section - NEW */}
      <section className="py-10 md:py-12 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Image side with Heritage Pattern Background */}
            <div className="relative overflow-hidden md:overflow-visible">
              <div 
                className="absolute -top-10 -left-10 w-full h-full opacity-20 pointer-events-none"
                style={{ 
                  backgroundImage: 'url("/patterns/qatt-pattern.svg")', 
                  backgroundSize: '200px',
                  borderRadius: '20px'
                }}
              ></div>
              <div className="relative rounded-3xl overflow-hidden shadow-xl border-4" style={{ borderColor: '#94a3b8' }}>
                <img 
                  src="/images/about_abha.webp" 
                  alt="About Abha Top" 
                  loading="lazy"
                  className="w-full h-full object-cover aspect-video"
                />
              </div>
              <div 
                className="absolute -bottom-6 -right-6 p-6 rounded-2xl shadow-xl border-2" 
                style={{ backgroundColor: '#2d5016', borderColor: '#94a3b8' }}
              >
                <div className="flex items-center gap-4">
                  <Users className="w-10 h-10 text-white" />
                  <div>
                    <h4 className="text-white font-bold text-xl">{isRTL ? '١٠+ سنوات' : '10+ Years'}</h4>
                    <p className="text-white/80 text-sm">{isRTL ? 'من الخبرة التراثية' : 'of Heritage Experience'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Text side */}
            <div className={isRTL ? 'text-right' : 'text-left'}>
              <h4 
                className="text-lg font-bold uppercase tracking-widest mb-4 transition-colors"
                style={{ color: '#d4af37', fontFamily: 'var(--font-sans)' }}
              >
                {isRTL ? 'مرحباً بكم في أبها توب' : 'Welcome to Abha Top'}
              </h4>
              <h2
                className="mb-8 text-4xl md:text-5xl"
                style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
              >
                {isRTL ? 'من نحن؟' : 'About Us'}
              </h2>
              <div className="space-y-6 text-gray-700 text-lg leading-relaxed" style={{ fontFamily: 'var(--font-sans)' }}>
                <p>
                  {isRTL 
                    ? 'أبها توب هي المنصة السياحية الرائدة والمتكاملة في جنوب المملكة، نهتم بتقديم تجارب سياحية لا تُنسى تمزج بين جمال الطبيعة الساحر وتراث عسير العريق.' 
                    : 'Abha Top is the leading integrated tourism platform in Southern Saudi Arabia, dedicated to providing unforgettable experiences that blend breathtaking natural beauty with the ancient heritage of Asir.'}
                </p>
                <p>
                  {isRTL 
                    ? 'نحن نؤمن بأن السياحة ليست مجرد زيارة لأماكن جديدة، بل هي غوص في عبق التاريخ وتجربة حية للثقافة المحلية. لهذا السبب، نجمع لك أفضل الفنادق التراثية، المرشدين المعتمدين، والمغامرات الجبلية في مكان واحد.'
                    : 'We believe that tourism is not just about visiting new places, but about diving into history and living the local culture. That’s why we bring together the best heritage hotels, certified guides, and mountain adventures in one place.'}
                </p>
                <p>
                  {isRTL 
                    ? 'مع أبها توب، ستكتشف أسرار جبال السودة، وتتجول في أزقة رجال ألمع التاريخية، وتتذوق النكهات العسيرية الأصيلة، كل ذلك تحت إشراف طاقم محترف يضمن لك الراحة والأمان.'
                    : 'With Abha Top, you will discover the secrets of Al-Soudah mountains, wander through the historical alleys of Rijal Almaa, and taste authentic Asiri flavors, all under the supervision of a professional crew ensuring your comfort and safety.'}
                </p>
              </div>
              
              <div className={`mt-10 flex flex-wrap gap-4 ${isRTL ? 'justify-end' : 'justify-start'}`}>
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-[#2d5016]" />
                  <span className="font-bold">{isRTL ? 'مرخص رسمياً' : 'Officially Licensed'}</span>
                </div>
                <div className="flex items-center gap-2">
                  <BadgeCheck className="w-5 h-5 text-[#2d5016]" />
                  <span className="font-bold">{isRTL ? 'جولات مخصصة' : 'Customized Tours'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* Why Choose Abha Top? */}
      <section className="py-16 md:py-20" style={{ backgroundColor: '#faf8f3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2
              className="mb-4 text-4xl md:text-5xl"
              style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
            >
              {isRTL ? 'لماذا تختار أبها توب؟' : 'Why Choose Abha Top?'}
            </h2>
            <p className="text-gray-700 max-w-2xl mx-auto" style={{ fontFamily: 'var(--font-sans)' }}>
              {isRTL ? 'شريكك الموثوق لتجارب السياحة التراثية الأصيلة' : 'Your trusted partner for authentic heritage tourism experiences'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Verified Local Guides */}
            <div
              className="rounded-2xl shadow-lg p-8 text-center bg-white hover:shadow-2xl transition-all"
              style={{ border: '3px solid #94a3b8' }}
            >
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ backgroundColor: '#2d5016' }}
              >
                <BadgeCheck className="w-10 h-10 text-white" />
              </div>
              <h3
                className="text-2xl mb-4"
                style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
              >
                {isRTL ? 'مرشدون محليون معتمدون' : 'Verified Local Guides'}
              </h3>
              <p className="text-gray-700" style={{ fontFamily: 'var(--font-sans)' }}>
                {isRTL ? 'جميع مرشدينا محترفون معتمدون لديهم معرفة عميقة بتراث وثقافة المنطقة' : "All our guides are certified professionals with deep knowledge of the region's heritage and culture"}
              </p>
            </div>

            {/* 24/7 Support */}
            <div
              className="rounded-2xl shadow-lg p-8 text-center bg-white hover:shadow-2xl transition-all"
              style={{ border: '3px solid #94a3b8' }}
            >
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ backgroundColor: '#f97316' }}
              >
                <Headphones className="w-10 h-10 text-white" />
              </div>
              <h3
                className="text-2xl mb-4"
                style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
              >
                {isRTL ? 'دعم على مدار الساعة' : '24/7 Support'}
              </h3>
              <p className="text-gray-700" style={{ fontFamily: 'var(--font-sans)' }}>
                {isRTL ? 'فريقنا المتفاني متاح دائماً لمساعدتك طوال رحلتك' : 'Our dedicated team is always available to assist you throughout your journey'}
              </p>
            </div>

            {/* Secure Payment */}
            <div
              className="rounded-2xl shadow-lg p-8 text-center bg-white hover:shadow-2xl transition-all"
              style={{ border: '3px solid #94a3b8' }}
            >
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                style={{ backgroundColor: '#d4af37' }}
              >
                <Shield className="w-10 h-10 text-white" />
              </div>
              <h3
                className="text-2xl mb-4"
                style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
              >
                {isRTL ? 'دفع آمن' : 'Secure Payment'}
              </h3>
              <p className="text-gray-700" style={{ fontFamily: 'var(--font-sans)' }}>
                {isRTL ? 'معاملاتك محمية بأعلى معايير الأمان العالمية' : 'Your transactions are protected with industry-leading security standards'}
              </p>
            </div>
          </div>
        </div>
      </section>




      {/* Section: الرحلات الخارجية */}
      {dynamicAbroad.length > 0 && (
        <section className="py-16 md:py-20" style={{ backgroundColor: '#faf8f3' }}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2
                className="mb-4 text-4xl md:text-5xl"
                style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
              >
                {isRTL ? 'الواجهات العالمية والرحلات الخارجية' : 'Global Destinations'}
              </h2>
              <p className="text-gray-500 max-w-2xl mx-auto" style={{ fontFamily: 'var(--font-sans)' }}>
                {isRTL ? 'اكتشف العالم في رحلات سياحية متكاملة مصممة لتمنحك تجربة لا تُنسى.' : 'Discover the world in fully integrated trips designed to give you an unforgettable experience.'}
              </p>
            </div>

            <div className="relative max-w-5xl mx-auto">
              <style>{`
                .destinations-featured-slider .slick-slide { padding: 0 12px; }
                .destinations-featured-slider .slick-list { margin: 0 -12px; }
                .destinations-featured-slider .slick-track { display: flex !important; }
                .destinations-featured-slider .slick-slide { height: inherit !important; }
                .destinations-featured-slider .slick-slide > div { height: 100%; }
              `}</style>

              <Slider
                className="destinations-featured-slider"
                dots={false}
                infinite={dynamicAbroad.length > 1}
                speed={600}
                slidesToShow={1}
                slidesToScroll={1}
                autoplay={false}
                rtl={isRTL}
                nextArrow={<NextArrow />}
                prevArrow={<PrevArrow />}
              >
                {dynamicAbroad.map((dest) => (
                  <div key={dest.id} className="px-3 outline-none">
                    <Link
                      to={`/abroad-destination/${dest.id}/${slugify(dest.titleEn || '')}`}
                      className="block group relative overflow-hidden shadow-2xl hover:shadow-3xl transition-all"
                      style={{ borderRadius: '20px', border: '3px solid #94a3b8' }}
                    >
                      {/* Big Image */}
                      <div className="relative w-full h-[400px] md:h-[500px] overflow-hidden">
                        {(/\.(mp4|mov|webm)$/i.test(dest.mainPhoto || '') || (dest.mainPhoto || '').toLowerCase().includes('/video/')) ? (
                          <video
                            src={getFullImageUrl(dest.mainPhoto)}
                            autoPlay loop muted playsInline
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <img
                            src={getFullImageUrl(dest.mainPhoto)}
                            alt={isRTL ? dest.titleAr : dest.titleEn}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        )}

                        {/* Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                        {/* Info Overlay */}
                        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
                          {/* Location row */}
                          <div className="flex items-center gap-2 mb-3">
                            <MapPin className="w-5 h-5 text-orange-400 shrink-0" />
                            <span className="text-white/90 text-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                              {isRTL ? dest.locationAr : dest.locationEn}
                            </span>
                          </div>

                          {/* Title */}
                          <h3
                            className="text-white text-3xl md:text-5xl mb-4 leading-snug whitespace-normal break-words"
                            style={{ fontFamily: 'var(--font-serif)', fontWeight: '500' }}
                          >
                            {isRTL ? dest.titleAr : dest.titleEn}
                          </h3>

                          {/* Price */}
                          <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-semibold text-[#d4af37]">
                              {dest.price?.toLocaleString('en-US')}
                            </span>
                            <span className="text-white/70 text-base" style={{ fontFamily: 'var(--font-sans)' }}>
                              SAR
                            </span>
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>
                ))}
              </Slider>
            </div>

            {/* Explore All Abroad Button */}
            <div className="text-center mt-12">
              <Link
                to="/abroad-destinations"
                className="px-7 py-3 rounded-xl bg-[#d4af37] text-slate-900 font-bold hover:brightness-95 transition-all shadow-md inline-flex items-center gap-2 text-base"
                style={{ fontFamily: 'var(--font-sans)' }}
              >
                <span>{isRTL ? 'عرض كافة الواجهات العالمية' : 'Explore All Global Destinations'}</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
            
          </div>
        </section>
      )}

      {/* Section: الواجهات المميزة — Full-Width Slider */}
      <section className="py-16 md:py-20" style={{ backgroundColor: '#faf8f3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2
              className="mb-4 text-4xl md:text-5xl"
              style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
            >
              {isRTL ? 'الواجهات المحلية' : 'Local Destinations'}
            </h2>
          </div>

          <div className="relative max-w-5xl mx-auto">
            <style>{`
              .destinations-featured-slider .slick-slide { padding: 0 12px; }
              .destinations-featured-slider .slick-list { margin: 0 -12px; }
              .destinations-featured-slider .slick-track { display: flex !important; }
              .destinations-featured-slider .slick-slide { height: inherit !important; }
              .destinations-featured-slider .slick-slide > div { height: 100%; }
            `}</style>

            <Slider
              className="destinations-featured-slider"
              dots={false}
              infinite={true}
              speed={600}
              slidesToShow={1}
              slidesToScroll={1}
              autoplay={false}
              rtl={isRTL}
              nextArrow={<NextArrow />}
              prevArrow={<PrevArrow />}
            >
              {isLoadingDynamic ? (
                <div className="flex items-center justify-center h-[400px] md:h-[500px]">
                  <Loader2 className="w-12 h-12 animate-spin text-white/60" />
                </div>
              ) : dynamicDestinations.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[400px] md:h-[500px] gap-4">
                  <Mountain className="w-16 h-16 text-white/30" />
                  <p className="text-white/60 text-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                    {isRTL ? 'لا توجد وجهات متاحة حالياً' : 'No destinations available yet'}
                  </p>
                </div>
              ) : dynamicDestinations.map((dest) => (
                <div key={dest.id} className="px-3 outline-none">
                  <Link
                    to={`/destination/${dest.id}/${slugify(dest.titleEn || '')}`}
                    className="block group relative overflow-hidden shadow-2xl hover:shadow-3xl transition-all"
                    style={{ borderRadius: '20px', border: '3px solid #94a3b8' }}
                  >
                    {/* Big Image */}
                    <div className="relative w-full h-[400px] md:h-[500px] overflow-hidden">
                      {(dest.mainVideo || /\.(mp4|mov|webm)$/i.test(dest.mainPhoto || '') || (dest.mainPhoto || '').toLowerCase().includes('/video/')) ? (
                        <video
                          src={getFullImageUrl(dest.mainVideo || dest.mainPhoto)}
                          autoPlay loop muted playsInline
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      ) : (
                        <img
                          src={getFullImageUrl(dest.mainPhoto)}
                          alt={isRTL ? dest.titleAr : dest.titleEn}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                        />
                      )}

                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                      {/* Info Overlay */}
                      <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
                        {/* Location row */}
                        <div className="flex items-center gap-2 mb-3">
                          <MapPin className="w-5 h-5 text-orange-400 shrink-0" />
                          <span className="text-white/90 text-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                            {isRTL ? dest.locationAr : dest.locationEn}
                          </span>
                        </div>

                        {/* Title */}
                        <h3
                          className="text-white text-3xl md:text-5xl mb-4"
                          style={{ fontFamily: 'var(--font-serif)', fontWeight: '500' }}
                        >
                          {isRTL ? dest.titleAr : dest.titleEn}
                        </h3>

                        {/* Price */}
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl font-semibold text-[#d4af37]">
                            {dest.price?.toLocaleString('en-US')}
                          </span>
                          <span className="text-white/70 text-base" style={{ fontFamily: 'var(--font-sans)' }}>
                            SAR
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              ))}
            </Slider>
          </div>

          {/* Explore All Button */}
          <div className="text-center mt-12">
            <Link
              to="/destinations"
              className="px-7 py-3 rounded-xl bg-[#d4af37] text-slate-900 font-bold hover:brightness-95 transition-all shadow-md inline-flex items-center gap-2 text-base"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <span>{isRTL ? 'استكشف كافة الوجهات' : 'Explore All Destinations'}</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>


      {/* Section 2: Festivals & Celebrations */}
      <section className="py-16 md:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 
              className="mb-4 text-4xl md:text-5xl"
              style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
            >
              {t('nav.festivals')}
            </h2>
          </div>

          {/* Full-Width Slider */}
          <div className="relative max-w-5xl mx-auto">
            <style>{`
              .festivals-slider .slick-slide {
                padding: 0 12px;
              }
              .festivals-slider .slick-list {
                margin: 0 -12px;
              }
              .festivals-slider .slick-track {
                display: flex !important;
              }
              .festivals-slider .slick-slide {
                height: inherit !important;
              }
              .festivals-slider .slick-slide > div {
                height: 100%;
              }
              .slick-prev, .slick-next {
                display: none !important;
              }
            `}</style>
            
            <Slider
              className="festivals-slider"
              dots={false}
              infinite={true}
               speed={600}
              slidesToShow={1}
              slidesToScroll={1}
              autoplay={false}
              rtl={isRTL}
              nextArrow={<NextArrow />}
              prevArrow={<PrevArrow />}
            >
                {isLoadingDynamic ? (
                  <div className="flex items-center justify-center h-[400px] md:h-[500px]">
                    <Loader2 className="w-12 h-12 animate-spin text-[#2d5016]" />
                  </div>
                ) : festivals.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[400px] md:h-[500px] gap-4">
                    <Mountain className="w-16 h-16 text-gray-300" />
                    <p className="text-gray-400 text-lg" style={{ fontFamily: 'var(--font-sans)' }}>
                      {isRTL ? 'لا توجد مهرجانات متاحة حالياً' : 'No festivals available yet'}
                    </p>
                  </div>
                ) : festivals.map((festival) => (
                  <div key={festival.id} className="px-3 outline-none">
                    <Link
                      to={`/festival/${festival.id}/${slugify(festival.titleEn || '')}`}
                      className="block group relative overflow-hidden shadow-2xl hover:shadow-3xl transition-all"
                      style={{
                        borderRadius: '20px',
                        border: '3px solid #94a3b8'
                      }}
                    >
                      {/* Large Horizontal Rectangle Image/Video */}
                      <div className="relative w-full h-[400px] md:h-[500px] overflow-hidden">
                        {festival.hasVideo && festival.videoUrl ? (
                          <video
                            src={festival.videoUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        ) : (
                          <img
                            src={festival.image}
                            alt={isRTL ? festival.nameAr : festival.name}
                            loading="lazy"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                          />
                        )}

                        {/* Gradient Overlay */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />

                        {/* Info Overlay — Title, Date, Description only */}
                        <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12">
                          {/* Event Title */}
                          <h3
                            className="text-white text-3xl md:text-5xl mb-3"
                            style={{ fontFamily: 'var(--font-serif)', fontWeight: '500' }}
                          >
                            {isRTL ? festival.nameAr : festival.name}
                          </h3>

                          {/* Date */}
                          <p className="text-white/80 text-lg mb-2" style={{ fontFamily: 'var(--font-sans)' }}>
                            {isRTL ? festival.dateAr : festival.date}
                          </p>

                          {/* Description */}
                          {'description' in festival && festival.description ? (
                            <p className="text-white/70 text-base line-clamp-2" style={{ fontFamily: 'var(--font-sans)' }}>
                              {festival.description as string}
                            </p>
                          ) : null}
                        </div>
                      </div>
                    </Link>
                  </div>
              ))}
            </Slider>
          </div>

          {/* Explore All Festivals Button */}
          <div className="text-center mt-12">
            <Link 
              to="/festivals"
              className="px-7 py-3 rounded-xl bg-[#d4af37] text-slate-900 font-bold hover:brightness-95 transition-all shadow-md inline-flex items-center gap-2 text-base"
              style={{ fontFamily: 'var(--font-sans)' }}
            >
              <span>{isRTL ? 'استكشف كافة المهرجانات' : 'Explore All Festivals'}</span>
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </div>
      </section>




      <LocationSection />

      <Footer />
    </div>
  );
}