import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { X, MapPin, Users, Search, Loader2 } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getAllHeritageStays,
  HeritageStayResponseDto
} from '../services/heritageStayService';
import { getFullImageUrl } from '../services/api';
import { slugify } from '../utils/slugify';

export default function HeritageStays() {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();

  // ── Data state ──
  const [stays, setStays] = useState<HeritageStayResponseDto[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Filter UI state ──
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('all');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [minGuests, setMinGuests] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('');
  const [isDescending, setIsDescending] = useState<boolean>(false);

  // ── Fetch ──
  const fetchStays = async (reset = false) => {
    try {
      setLoading(true);

      const params: any = {
        pageSize: 100,
        lang: isRTL ? 'ar' : 'en',
        location: (!reset && selectedLocation && selectedLocation !== 'all') ? selectedLocation : undefined,
        minPrice: (!reset && minPrice) ? Number(minPrice) : undefined,
        maxPrice: (!reset && maxPrice) ? Number(maxPrice) : undefined,
      };

      const result = await getAllHeritageStays(params);
      setStays(result.data);
    } catch {
      // API error — show empty state, no fallback data
      setStays([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStays(); }, []);

  const handleReset = () => {
    setSearchTerm('');
    setSelectedLocation('all');
    setMinPrice('');
    setMaxPrice('');
    setMinGuests('');
    setSortBy('');
    setIsDescending(false);
    fetchStays(true);
  };

  const openDetails = (stay: HeritageStayResponseDto) => {
    navigate(`/heritage-stay/${stay.id}/${slugify(stay.titleEn || '')}`);
  };

  // ── Client-side filtering — always applied (both live API & fallback data) ──
  let filteredStays = stays.filter(stay => {
    // 1. Text search
    const matchesSearch = !searchTerm
      || stay.titleAr.includes(searchTerm)
      || stay.titleEn.toLowerCase().includes(searchTerm.toLowerCase());

    // 2. Location / Region
    const matchesLocation = selectedLocation === 'all'
      || (stay.locationAr && stay.locationAr.includes(selectedLocation))
      || (stay.locationEn && stay.locationEn.toLowerCase().includes(selectedLocation.toLowerCase()));

    // 3. 🎯 Price range — explicit Number casting to fix string comparison bug
    const price = Number(stay.pricePerNight ?? (stay as any).PricePerNight ?? 0);
    const matchesMinPrice = !minPrice || minPrice.trim() === '' || price >= parseFloat(minPrice);
    const matchesMaxPrice = !maxPrice || maxPrice.trim() === '' || price <= parseFloat(maxPrice);

    // 4. Min guests
    const guests = Number(stay.maxGuests ?? (stay as any).MaxGuests ?? 0);
    const matchesMinGuests = !minGuests || minGuests.trim() === '' || guests >= parseFloat(minGuests);

    return matchesSearch && matchesLocation && matchesMinPrice && matchesMaxPrice && matchesMinGuests;
  });

  // Sort (when explicitly requested)
  if (sortBy) {
    filteredStays = [...filteredStays].sort((a, b) => {
      let valA: any = a.titleEn;
      let valB: any = b.titleEn;

      if (sortBy === 'price') {
        valA = Number(a.pricePerNight ?? 0);
        valB = Number(b.pricePerNight ?? 0);
      } else if (sortBy === 'title') {
        valA = isRTL ? a.titleAr : a.titleEn;
        valB = isRTL ? b.titleAr : b.titleEn;
      }

      if (valA < valB) return isDescending ? 1 : -1;
      if (valA > valB) return isDescending ? -1 : 1;
      return 0;
    });
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }} dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      {/* === 1. GREEN HERO BANNER WITH EMBEDDED COMPACT FILTERS === */}
      <div className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 px-4 rounded-b-[2rem]">
        <h1 className="text-3xl font-bold mb-3">{t('heritageStays.title')}</h1>
        <p className="text-emerald-200 text-sm mb-6">{t('heritageStays.subtitle')}</p>
        
        {/* Embedded Filter Bar */}
        <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex flex-col md:flex-row gap-4 justify-center items-center" dir={isRTL ? 'rtl' : 'ltr'}>
          
          {/* Region/Location Dropdown Selection */}
          <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'المنطقة' : 'Region'}</label>
            <div className="relative">
              <select
                value={selectedLocation}
                onChange={(e) => { setSelectedLocation(e.target.value); fetchStays(); }}
                className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-10' : 'text-left pl-10'}`}
              >
                <option value="all">{isRTL ? 'كل المناطق' : 'All Regions'}</option>
                <option value="جازان">{isRTL ? 'جازان' : 'Jazan'}</option>
                <option value="فرسان">{isRTL ? 'فرسان' : 'Farasan'}</option>
                <option value="رجال ألمع">{isRTL ? 'رجال ألمع' : 'Rijal Almaa'}</option>
                <option value="الباحة">{isRTL ? 'الباحة' : 'Al-Baha'}</option>
                <option value="الطائف">{isRTL ? 'الطائف' : 'Taif'}</option>
                <option value="مكة المكرمة">{isRTL ? 'مكة المكرمة' : 'Makkah'}</option>
                <option value="المدينة المنورة">{isRTL ? 'المدينة المنورة' : 'Madinah'}</option>
                <option value="العلا">{isRTL ? 'العلا' : 'AlUla'}</option>
                <option value="حائل">{isRTL ? 'حائل' : 'Hail'}</option>
                <option value="تبوك">{isRTL ? 'تبوك' : 'Tabuk'}</option>
                <option value="الأحساء">{isRTL ? 'الأحساء' : 'Al-Ahsa'}</option>
                <option value="الدرعية">{isRTL ? 'الدرعية' : 'Diriyah'}</option>
                <option value="نجران">{isRTL ? 'نجران' : 'Najran'}</option>
              </select>
              <MapPin className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-2.5 w-4 h-4 text-gray-400 pointer-events-none`} />
            </div>
          </div>

          {/* Min Price */}
          <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'السعر من' : 'Min Price'}</label>
            <input
              type="number"
              min="0"
              placeholder={isRTL ? 'مثال: 100' : 'e.g. 100'}
              value={minPrice}
              onChange={(e) => { setMinPrice(e.target.value); fetchStays(); }}
              className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${isRTL ? 'text-right' : 'text-left'}`}
            />
          </div>

          {/* Max Price */}
          <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'السعر إلى' : 'Max Price'}</label>
            <input
              type="number"
              min="0"
              placeholder={isRTL ? 'مثال: 500' : 'e.g. 500'}
              value={maxPrice}
              onChange={(e) => { setMaxPrice(e.target.value); fetchStays(); }}
              className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${isRTL ? 'text-right' : 'text-left'}`}
            />
          </div>
          
        </div>
      </div>

      <QattDivider />

      {/* Loading state */}
      {loading && (
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-12 h-12 animate-spin" style={{ color: '#2d5016' }} />
        </div>
      )}

      {/* Results Count */}
      {!loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <p className={isRTL ? 'text-right' : ''} style={{ color: '#2d5016', fontFamily: 'var(--font-sans)', fontSize: '1rem' }}>
            {t('heritageStays.showingResults')
              .replace('{count}', filteredStays.length.toString())
              .replace('{total}', stays.length.toString())}
          </p>
        </div>
      )}

      {/* Main Content - Stays Grid */}
      {!loading && (
        <section className="pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {filteredStays.map((stay) => (
                <div 
                  key={stay.id}
                  className={`rounded-2xl shadow-sm border border-gray-100 overflow-hidden bg-white group transition-all hover:shadow-md flex flex-col h-full`}
                >
                  <div className="relative h-[110px] sm:h-[150px] w-full overflow-hidden flex-shrink-0">
                    <img 
                      src={stay.mainImage ? getFullImageUrl(stay.mainImage) : ''} 
                      alt={isRTL ? stay.titleAr : stay.titleEn}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>

                  <div className="p-2 sm:p-3 flex flex-col flex-1">
                    <div className="flex-1 mb-2 sm:mb-3">
                      <h3 
                        className={`text-sm sm:text-lg font-bold mb-3 text-slate-700 ${isRTL ? 'text-right' : 'text-left'}`} 
                        style={{ fontFamily: 'var(--font-serif)', lineHeight: '1.4' }}
                      >
                        {isRTL ? stay.titleAr : stay.titleEn}
                      </h3>
                      
                      <div className={`flex items-center gap-1 mb-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" style={{ color: '#f97316' }} />
                        <p className="text-[10px] sm:text-xs truncate" style={{ color: '#555', fontFamily: 'var(--font-sans)' }}>
                          {isRTL ? stay.locationAr : stay.locationEn}
                        </p>
                      </div>

                      <div className={`flex items-center justify-between gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                        <div className={`flex items-center gap-1 text-[#2d5016]`}>
                          <Users className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                          <span className="text-[10px] sm:text-xs font-semibold" style={{ fontFamily: 'var(--font-sans)' }}>
                            {stay.maxGuests ?? stay.MaxGuests ?? '—'} {isRTL ? 'ضيوف كحد أقصى' : 'Max Guests'}
                          </span>
                        </div>
                        <div className={`text-right ${isRTL ? 'text-left' : 'text-right'}`}>
                          <span className="text-sm sm:text-lg font-black text-slate-700" style={{ fontFamily: 'var(--font-sans)' }}>
                             {stay.pricePerNight ?? (stay as any).PricePerNight ?? '—'} <span className="text-[10px] sm:text-xs font-bold">{t('common.sar')}</span>
                             <span className={`text-[9px] sm:text-[11px] font-semibold text-gray-400 ${isRTL ? 'mr-1' : 'ml-1'}`}>
                               {isRTL ? '/ ليلة' : '/ night'}
                             </span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* View Details Button */}
                    <div className="mt-auto">
                      <button
                        onClick={() => openDetails(stay)}
                        className={`w-full py-1 sm:py-2 rounded-lg text-[10px] sm:text-sm font-bold text-white flex items-center justify-center gap-2 transition-all shadow-md ${(stay.isAvailable ?? stay.IsAvailable ?? true) ? 'hover:scale-[1.01] hover:shadow-lg active:scale-[0.99] cursor-pointer bg-emerald-800 hover:bg-emerald-900' : 'opacity-80 bg-gray-400'}`}
                        style={{ 
                          fontFamily: 'var(--font-sans)' 
                        }}
                      >
                        <span>{isRTL ? 'عرض التفاصيل' : 'View Details'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {filteredStays.length === 0 && (
              <div className="text-center py-20">
                <p className="text-xl mb-4 text-gray-400" style={{ fontFamily: 'var(--font-sans)' }}>
                  {t('heritageStays.noResults')}
                </p>
                <button
                  onClick={handleReset}
                  className="px-6 py-2 rounded-lg border-2 border-[#2d5016] text-[#2d5016] font-bold"
                >
                  {t('heritageStays.resetFilters')}
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}