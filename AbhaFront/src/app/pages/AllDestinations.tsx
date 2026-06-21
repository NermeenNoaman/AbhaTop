import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import { MapPin, X, Loader2, Zap } from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { useLanguage } from '../context/LanguageContext';
import { destinationApi } from '../services/destinationService';
import { getFullImageUrl } from '../services/api';
import { slugify } from '../utils/slugify';

export default function AllDestinations() {
  const { t, isRTL } = useLanguage();
  const [searchParams] = useSearchParams();
  // ── Read URL search params — decode in case browser double-encoded ────────────
  const locationQuery = decodeURIComponent(searchParams.get('location') ?? '');
  const activityQuery = decodeURIComponent(searchParams.get('activity') ?? '');

  const [destinations, setDestinations] = useState<any[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxContent, setLightboxContent] = useState<string>('');

  useEffect(() => {
    const fetchDestinations = async () => {
      try {
        setLoading(true);
        // Build query params for GET /api/Destinations
        // The backend accepts LocationAr (or LocationEn) and a general SearchTerm
        const params: Record<string, any> = {
          PageNumber: 1,
          PageSize: 100,
        };
        if (locationQuery) params.LocationAr = locationQuery;   // city filter
        if (activityQuery) params.SearchTerm = activityQuery;  // activity/keyword filter

        const result = await destinationApi.getAll(params);
        let list = Array.isArray(result) ? result : (result.data ?? []);

        // Client-side filter for location if backend ignores it
        if (locationQuery) {
          const lq = locationQuery.toLowerCase();
          list = list.filter((item: any) => 
            (item.locationAr && item.locationAr.toLowerCase().includes(lq)) || 
            (item.locationEn && item.locationEn.toLowerCase().includes(lq))
          );
        }

        setDestinations(list);
        setTotalCount(list.length);
      } catch (err) {
        console.error('Failed to fetch destinations', err);
        setDestinations([]);
      } finally {
        setLoading(false);
      }
    };
    fetchDestinations();
  }, [locationQuery, activityQuery]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf8f3]">
        <Header />
        <div className="flex flex-col items-center justify-center py-40">
          <Loader2 className="w-12 h-12 animate-spin text-[#2d5016] mb-4" />
          <p className="text-gray-400 font-bold">{isRTL ? 'جاري تحميل الوجهات...' : 'Loading destinations...'}</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <Header />

      <section className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 md:py-16 px-4 rounded-b-[2rem] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1
            className="mb-3 text-3xl md:text-4xl lg:text-5xl font-bold"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {t('allDestinations.title')}
          </h1>
          <p className="text-emerald-200 text-sm md:text-base max-w-2xl mx-auto" style={{ fontFamily: 'var(--font-sans)' }}>
            {t('allDestinations.subtitle')}
          </p>
        </div>
      </section>

      <QattDivider />

      {/* Main Content - Full Width Grid */}
      <section className="py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-center mb-12">
            {/* Active filter tags */}
            {(locationQuery || activityQuery) ? (
              <div className={`flex flex-wrap items-center gap-2 justify-center mt-3`}>
                <span className="text-sm text-gray-500">{isRTL ? 'نتائج البحث عن:' : 'Search results for:'}</span>
                {locationQuery && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#2d5016]/10 text-[#2d5016] text-sm font-semibold">
                    <MapPin className="w-3.5 h-3.5" />
                    {locationQuery}
                  </span>
                )}
                {activityQuery && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#d4b26f]/15 text-[#c5a45e] text-sm font-semibold border border-[#d4b26f]/30">
                    <Zap className="w-3.5 h-3.5" />
                    {activityQuery}
                  </span>
                )}
                <span className="text-gray-400 text-sm">— ({destinations.length} {isRTL ? 'نتيجة' : 'results'})</span>
              </div>
            ) : (
              <p className="text-gray-700 text-lg mt-2" style={{ fontFamily: 'var(--font-sans)' }}>
                {t('allDestinations.exploreLabel').replace('{count}', totalCount.toString())}
              </p>
            )}
          </div>


          {/* Full-Width Destinations Grid */}
          {destinations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-24 gap-5 text-center">
              {/* Icon */}
              <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
                style={{ background: activityQuery ? 'rgba(212,178,111,0.1)' : 'rgba(45,80,22,0.08)' }}>
                {activityQuery
                  ? <Zap className="w-9 h-9 text-[#d4b26f]/60" />
                  : <MapPin className="w-9 h-9 text-[#2d5016]/40" />}
              </div>

              {/* Headline */}
              <h3 className="text-xl font-bold text-gray-700" style={{ fontFamily: 'var(--font-sans)' }}>
                {activityQuery && !locationQuery
                  ? (isRTL
                    ? `لا توجد واجهات تدعم هذا النشاط حالياً`
                    : `No destinations support "${activityQuery}" currently`)
                  : activityQuery && locationQuery
                  ? (isRTL
                    ? `لا توجد واجهات لـ «${activityQuery}» في «${locationQuery}»`
                    : `No "${activityQuery}" destinations in "${locationQuery}"`)
                  : locationQuery
                  ? (isRTL
                    ? `لا توجد عروض حالياً في ${locationQuery}`
                    : `No offers currently available in ${locationQuery}`)
                  : (isRTL ? 'لا توجد وجهات تطابق معايير بحثك' : 'No destinations matched your search criteria.')}
              </h3>

              {/* Sub-message */}
              <p className="text-gray-400 text-sm max-w-xs" style={{ fontFamily: 'var(--font-sans)' }}>
                {isRTL
                  ? 'جرب نشاطاً آخر أو تصفح جميع الوجهات المتاحة'
                  : 'Try a different activity or browse all available destinations.'}
              </p>

              {/* CTA */}
              <Link
                to="/destinations"
                className="mt-2 px-6 py-2.5 rounded-xl text-white text-sm font-semibold hover:opacity-90 transition-opacity"
                style={{ background: 'linear-gradient(135deg,#c5a45e,#d4b26f)' }}
              >
                {isRTL ? 'عرض جميع الوجهات' : 'View All Destinations'}
              </Link>
            </div>
          ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
            {destinations.map((destination) => (
              <Link
                key={destination.id}
                to={`/destination/${destination.id}/${slugify(destination.titleEn || '')}`}
                className="group relative overflow-hidden shadow-xl hover:shadow-2xl transition-all cursor-pointer bg-white"
                style={{
                  borderRadius: '20px',
                  border: '3px solid #94a3b8'
                }}
              >
                <div className="w-full h-48 relative overflow-hidden rounded-t-2xl bg-gray-100">
                  {/* 🎯 CRITICAL FIX: Dynamic Multimedia Assessment for Destination Covers */}
                  {destination.mainPhoto && (destination.mainPhoto.includes(".mp4") || destination.mainPhoto.includes("video/upload")) ? (
                    <video 
                      src={getFullImageUrl(destination.mainPhoto)} 
                      muted 
                      loop 
                      autoPlay 
                      playsInline
                      className="w-full h-full object-cover transition-transform duration-500"
                    />
                  ) : (
                    <img 
                      src={destination.mainPhoto ? getFullImageUrl(destination.mainPhoto) : ''} 
                      alt={isRTL ? destination.titleAr : destination.titleEn || "Destination"} 
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  )}
                </div>

                <div className="p-6">
                  <h3
                    className={`text-xl mb-2 font-bold text-slate-700 ${isRTL ? 'text-right' : ''}`}
                    style={{
                      fontFamily: 'var(--font-serif)'
                    }}
                  >
                    {isRTL ? destination.titleAr : destination.titleEn}
                  </h3>

                  <div className={`flex items-center gap-2 mb-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                    <MapPin className="w-4 h-4" style={{ color: '#f97316' }} />
                    <p className="text-sm" style={{ color: '#666', fontFamily: 'var(--font-sans)' }}>
                      {isRTL ? destination.locationAr : destination.locationEn}
                    </p>
                  </div>

                  <p
                    className={`text-lg text-slate-700 ${isRTL ? 'text-right' : ''}`}
                    style={{
                      fontFamily: 'var(--font-sans)',
                      fontWeight: 600
                    }}
                  >
                    {destination.price} {t('common.sar')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          )}
        </div>
      </section>

      <Footer />

      {/* Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="relative max-w-5xl max-h-[90vh] p-4">
            <img
              src={lightboxContent}
              alt="Lightbox Image"
              className="max-w-full max-h-full object-contain rounded-lg"
            />
            <button
              className="absolute top-6 right-6 bg-white rounded-full p-3 shadow-lg hover:bg-gray-100 transition-colors"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-6 h-6 text-gray-700" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}