import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import SEO from '../components/SEO';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { LocationSection } from '../components/LocationSection';
import { MapPin, Calendar, ArrowLeft, X, Users, Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getFestivalById, getFestivalGallery, FestivalResponseDto, FestivalMediaDto } from '../services/festivalService';
import { useAlert } from '../context/AlertContext';
import { getFullImageUrl } from '../services/api';
import MediaGalleryGrid, { MediaGalleryItem } from '../components/MediaGalleryGrid';


function formatDateRange(startDate: string, endDate: string, locale: 'ar' | 'en'): string {
  const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
  const lang = locale === 'ar' ? 'ar-SA' : 'en-US';
  const start = new Date(startDate).toLocaleDateString(lang, opts);
  const end   = new Date(endDate).toLocaleDateString(lang, opts);
  return `${start} – ${end}`;
}

export default function FestivalDetail() {
  const { id } = useParams();
  const { language, t } = useLanguage();
  const isRTL = language === 'ar';
  const { showAlert } = useAlert();
  const navigate = useNavigate();

  const [festival, setFestival] = useState<FestivalResponseDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [galleryItems, setGalleryItems] = useState<FestivalMediaDto[]>([]);
  // Legacy inline gallery state (kept for lightbox backward compat)
  const [selectedImage, setSelectedImage] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  useEffect(() => {
    const fetchDetail = async () => {
      if (!id) return;
      try {
        setLoading(true);
        const data = await getFestivalById(Number(id));
        setFestival(data);
        // Fetch the gallery separately from the dedicated photos endpoint
        try {
          const gallery = await getFestivalGallery(Number(id));
          setGalleryItems(gallery);
        } catch {
          setGalleryItems([]);
        }
      } catch {
        setFestival(null);
        setGalleryItems([]);
      } finally {
        setLoading(false);
      }
    };
    fetchDetail();
  }, [id]);


  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf8f3] flex justify-center items-center">
        <Loader2 className="w-12 h-12 animate-spin text-[#2d5016]" />
      </div>
    );
  }

  if (!festival) {
    return (
      <div className="min-h-screen bg-[#faf8f3] flex flex-col justify-center items-center">
        <h2 className="text-3xl font-bold text-gray-700 mb-4">{isRTL ? 'المهرجان غير موجود' : 'Festival Not Found'}</h2>
        <Link to="/festivals" className="px-6 py-2 bg-[#2d5016] text-white rounded-xl">
          {isRTL ? 'العودة' : 'Go Back'}
        </Link>
      </div>
    );
  }

  const dateStr = formatDateRange(festival.startDate, festival.endDate, isRTL ? 'ar' : 'en');
  // Map fetched gallery items (images + videos) to MediaGalleryItem shape
  const mediaGallery: MediaGalleryItem[] = galleryItems.length
    ? galleryItems.map(item => ({
        id: item.id,
        photoUrl: item.photoUrl,
        title: item.title,
        description: item.description,
        mediaType: item.mediaType as 0 | 1,
      }))
    : [festival.image].filter(Boolean).map((url, i) => ({ id: i, photoUrl: url as string }));



  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <SEO 
        title={isRTL ? festival.nameAr : festival.name} 
        description={isRTL ? festival.descriptionAr?.substring(0, 160) : festival.description?.substring(0, 160)} 
        image={festival.image} 
      />
      <Header />

      {/* Hero Section */}
      <section className="relative w-full h-[320px] md:h-[400px] overflow-hidden overflow-x-hidden">
        {festival.image && (festival.image.includes('/video/') || /\.(mp4|mov|webm)$/i.test(festival.image)) ? (
          <video
            src={getFullImageUrl(festival.image)}
            controls
            autoPlay
            muted
            loop
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              backgroundImage: `url(${getFullImageUrl(festival.image)})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 to-black/50"></div>
        
        <div className={`relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex flex-col justify-end pb-12 ${isRTL ? 'items-end' : ''}`}>
          <Link
            to="/festivals"
            className="inline-flex items-center gap-2 text-white mb-6 hover:opacity-80 transition-opacity"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {!isRTL && <ArrowLeft className="w-5 h-5" />}
            <span>{t('festivalDetail.backToHome')}</span>
            {isRTL && <ArrowLeft className="w-5 h-5 rotate-180" />}
          </Link>
          <h1
            className={`text-white mb-4 text-4xl md:text-5xl ${isRTL ? 'text-right' : ''}`}
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {isRTL ? festival.titleAr : festival.titleEn}
          </h1>
          <div className={`flex items-center gap-4 text-white ${isRTL ? 'flex-row-reverse' : ''}`}>
            <div className="flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              <span style={{ fontFamily: 'var(--font-sans)' }}>{dateStr}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              <span style={{ fontFamily: 'var(--font-sans)' }}>{isRTL ? festival.locationAr : festival.locationEn}</span>
            </div>
          </div>
        </div>
      </section>

      <QattDivider />

      {/* Main Details Section */}
      <section className="py-12 md:py-16 bg-white overflow-x-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-12">
          
          {/* Left Column: About This Festival */}
          <div className="lg:col-span-2">
            <div 
              className={`p-8 md:p-10 rounded-2xl ${isRTL ? 'border-r-4 border-l-0 text-right' : 'border-l-4 border-r-0 text-left'}`} 
              style={{
                backgroundColor: 'transparent',
                borderColor: '#d4af37',
                borderRadius: '8px'
              }}
            >
              <h2 className="text-3xl md:text-4xl mb-6 font-bold" style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}>
                {t('festivalDetail.aboutTitle')}
              </h2>
              <p className="text-lg text-gray-700 leading-relaxed whitespace-pre-wrap" style={{ fontFamily: 'var(--font-sans)', textAlign: isRTL ? 'right' : 'justify' }}>
                {isRTL ? festival.descriptionAr : festival.descriptionEn}
              </p>
            </div>
          </div>

          {/* Right Column: Information Sidebar */}
          <div className="lg:col-span-1" dir={isRTL ? 'rtl' : 'ltr'}>
            <div className="bg-white rounded-xl shadow-lg border p-8" style={{ backgroundColor: '#fafdfa' }}>
              <h3 className="text-2xl font-bold mb-8" style={{ fontFamily: 'var(--font-sans)' }}>
                {t('festivalDetail.infoTitle')}
              </h3>
              
              <div className="flex flex-col gap-8 mb-8">
                {/* Location Property */}
                <div className="flex justify-between items-center text-lg">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-6 h-6" style={{ color: '#444' }} />
                    <span className="font-bold" style={{ fontFamily: 'var(--font-sans)', color: '#444' }}>{t('festivalDetail.locationLabel')}</span>
                  </div>
                  <span className="font-bold text-gray-600" style={{ fontFamily: 'var(--font-sans)' }}>{isRTL ? festival.locationAr : festival.locationEn}</span>
                </div>

                {/* Age Property */}
                <div className="flex justify-between items-center text-lg">
                  <div className="flex items-center gap-3">
                    <Users className="w-6 h-6" style={{ color: '#444' }} />
                    <span className="font-bold" style={{ fontFamily: 'var(--font-sans)', color: '#444' }}>{t('festivalDetail.ageLabel')}</span>
                  </div>
                  <span className="font-bold text-gray-600" style={{ fontFamily: 'var(--font-sans)' }}>
                    {festival.ageRange && festival.ageRange.trim() !== '' 
                      ? festival.ageRange 
                      : (isRTL ? 'الجميع' : 'All')}
                  </span>
                </div>

                {/* Ticket Price Property */}
                <div className="flex justify-between items-center text-lg">
                  <div className="flex items-center gap-3">
                    <span className="text-xl" style={{ color: '#444' }}>🎟️</span>
                    <span className="font-bold" style={{ fontFamily: 'var(--font-sans)', color: '#444' }}>{isRTL ? 'سعر التذكرة' : 'Ticket Price'}</span>
                  </div>
                  <span className="font-bold" style={{ fontFamily: 'var(--font-sans)', color: '#d4af37' }}>
                    {festival.ticketPrice && Number(festival.ticketPrice) > 0 
                      ? `${festival.ticketPrice} ${isRTL ? 'ر.س' : 'SAR'}` 
                      : '-'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
        </div>
      </section>

      {/* ── Media Gallery (shared component) ── */}
      <MediaGalleryGrid
        items={mediaGallery}
        isRTL={isRTL}
        headingAr="معرض المهرجان"
        headingEn="Festival Gallery"
      />

      <LocationSection />
      <Footer />
    </div>
  );
}