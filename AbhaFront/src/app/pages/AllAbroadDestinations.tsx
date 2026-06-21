import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { MapPin, X, Loader2, Zap, Search } from 'lucide-react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { useLanguage } from '../context/LanguageContext';
import { abroadDestinationService, AbroadDestination } from '../services/abroadDestinationService';
import { getFullImageUrl } from '../services/api';
import { slugify } from '../utils/slugify';

export default function AllAbroadDestinations() {
  const { t, isRTL } = useLanguage();

  const [destinations, setDestinations] = useState<AbroadDestination[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDestinations = async () => {
      try {
        setLoading(true);
        const result = await abroadDestinationService.getAll();
        const activeList = Array.isArray(result) ? result : (result as any)?.data ?? [];
        setDestinations(activeList);
        setTotalCount(activeList.length);
      } catch (err) {
        console.error('Failed to fetch destinations', err);
        setDestinations([]);
      } finally {
        setLoading(false);
      }
    };
    fetchDestinations();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [maxDuration, setMaxDuration] = useState('');

  const filteredDestinations = destinations.filter(dest => {
    const titleMatch = 
      (dest.titleAr?.toLowerCase() || '').includes(searchQuery.toLowerCase()) || 
      (dest.titleEn?.toLowerCase() || '').includes(searchQuery.toLowerCase());
    const priceMatch = !maxPrice || parseFloat(dest.price || '0') <= parseFloat(maxPrice);
    const durationMatch = !maxDuration || parseInt(dest.durationInDays || dest.durationDays || '0') <= parseInt(maxDuration);
    return titleMatch && priceMatch && durationMatch;
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-[#faf8f3]">
        <Header />
        <div className="flex flex-col items-center justify-center py-40">
          <Loader2 className="w-12 h-12 animate-spin text-[#2d5016] mb-4" />
          <p className="text-gray-400 font-bold">{isRTL ? 'جاري تحميل الوجهات العالمية...' : 'Loading abroad destinations...'}</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <Header />

      <section className="bg-gradient-to-b from-[#111827] to-[#1f2937] text-white text-center py-12 md:py-16 px-4 rounded-b-[2rem] relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1
            className="mb-3 text-3xl md:text-4xl lg:text-5xl font-bold text-[var(--luxury-gold)]"
            style={{ fontFamily: 'var(--font-serif)' }}
          >
            {isRTL ? 'الوجهات العالمية' : 'Abroad Destinations'}
          </h1>
          <p className="text-gray-300 text-sm md:text-base max-w-2xl mx-auto" style={{ fontFamily: 'var(--font-sans)' }}>
            {isRTL ? 'اكتشف العالم في رحلات سياحية متكاملة مصممة لتمنحك تجربة لا تُنسى.' : 'Discover the world in fully integrated trips designed to give you an unforgettable experience.'}
          </p>
        </div>
      </section>

      <QattDivider />

      <section className="py-12 md:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-2">
              {isRTL ? 'مغامرات حول العالم' : 'Adventures Around the World'}
            </h2>
            <p className="text-gray-500 font-medium">
              {isRTL ? `وجدنا ${filteredDestinations.length} رحلة رائعة بانتظارك` : `Found ${filteredDestinations.length} amazing trips waiting for you`}
            </p>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">{isRTL ? 'بحث بالاسم' : 'Search by Name'}</label>
                <div className="relative">
                  <Search className={`absolute ${isRTL ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5`} />
                  <input
                    type="text"
                    placeholder={isRTL ? 'أين تريد أن تذهب؟' : 'Where do you want to go?'}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className={`w-full border-2 border-gray-100 rounded-xl py-3 ${isRTL ? 'pr-12 pl-4' : 'pl-12 pr-4'} focus:border-[var(--nature-green)] outline-none transition-colors`}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">{isRTL ? 'السعر كحد أقصى (SAR)' : 'Max Price (SAR)'}</label>
                <input
                  type="number"
                  placeholder={isRTL ? 'أدخل أقصى سعر...' : 'Enter max price...'}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-full border-2 border-gray-100 rounded-xl py-3 px-4 focus:border-[var(--nature-green)] outline-none transition-colors"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-gray-700">{isRTL ? 'المدة كحد أقصى (أيام)' : 'Max Duration (Days)'}</label>
                <input
                  type="number"
                  placeholder={isRTL ? 'أدخل أقصى مدة...' : 'Enter max duration...'}
                  value={maxDuration}
                  onChange={(e) => setMaxDuration(e.target.value)}
                  className="w-full border-2 border-gray-100 rounded-xl py-3 px-4 focus:border-[var(--nature-green)] outline-none transition-colors"
                />
              </div>
            </div>
          </div>

          {filteredDestinations.length === 0 ? (
            <div className="bg-white rounded-3xl p-16 text-center border border-gray-100 shadow-sm">
              <div className="w-24 h-24 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <MapPin className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="text-2xl font-black text-gray-900 mb-3 font-serif">
                {isRTL ? 'لا توجد رحلات متاحة' : 'No trips available'}
              </h3>
              <p className="text-gray-500 max-w-sm mx-auto">
                {isRTL ? 'عذراً، لم نتمكن من العثور على أي رحلات. يرجى العودة لاحقاً.' : 'Sorry, we couldn\'t find any trips. Please check back later.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {filteredDestinations.map((destination) => {
                const title = isRTL ? destination.titleAr : destination.titleEn;
                const locationName = isRTL ? destination.locationAr : destination.locationEn;
                const slug = slugify(destination.titleEn || '');
                return (
                  <Link
                    key={destination.id}
                    to={`/abroad-destination/${destination.id}/${slug}`}
                   className="group flex flex-col bg-white rounded-[2rem] overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-500 hover:-translate-y-2 border border-gray-100 w-full"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden">
                      {(/\.(mp4|mov|webm)$/i.test(destination.mainPhoto || '') || (destination.mainPhoto || '').toLowerCase().includes('/video/')) ? (
                        <video
                          src={getFullImageUrl(destination.mainPhoto)}
                          autoPlay loop muted playsInline
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                        />
                      ) : (
                        <img
                          src={getFullImageUrl(destination.mainPhoto)}
                          alt={title}
                          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                          loading="lazy"
                        />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                      


                      <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-xs font-bold border border-white/10 flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-[var(--luxury-gold)]" />
                        {locationName || (isRTL ? 'غير محدد' : 'Not specified')}
                      </div>
                    </div>

                    <div className="flex-1 p-6 flex flex-col">
                      <h3 className="text-xl font-black text-gray-900 mb-1 line-clamp-1 group-hover:text-[var(--nature-green)] transition-colors">
                        {title}
                      </h3>

                      <p className="text-sm text-gray-500 line-clamp-2 mb-4 leading-relaxed font-medium flex-1">
                        {isRTL ? destination.descriptionAr : destination.descriptionEn}
                      </p>

                      <div className="h-px bg-gray-100 mb-4" />

                      <div className={`flex items-center mt-auto ${isRTL ? 'justify-start' : 'justify-start'}`}>
                        <div className={`flex items-baseline gap-1 ${isRTL ? 'flex-row-reverse' : ''}`}>
                          <span className="text-2xl font-black text-[var(--luxury-gold)]">{destination.price}</span>
                          <span className="text-xs font-bold text-gray-500 uppercase">{isRTL ? 'ريال' : 'SAR'}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
