import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { X, Calendar, Loader2, Filter, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import {
  getAllFestivals,
  deleteFestival,
  restoreFestival,
  FestivalResponseDto,
} from '../services/festivalService';
import { getFullImageUrl } from '../services/api';
import { slugify } from '../utils/slugify';



function formatDateRange(startDate: string, endDate: string, locale: 'ar' | 'en'): string {
  const opts: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' };
  const lang = locale === 'ar' ? 'ar-SA' : 'en-US';
  const start = new Date(startDate).toLocaleDateString(lang, opts);
  const end   = new Date(endDate).toLocaleDateString(lang, opts);
  return `${start} – ${end}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AllFestivals() {
  const { t, isRTL } = useLanguage();
  const navigate = useNavigate();

  // ── Data state ──
  const [festivals,  setFestivals]  = useState<FestivalResponseDto[]>([]);
  const [loading,    setLoading]    = useState(true);

  // ── Filter UI state ──
  const [searchQuery,      setSearchQuery]      = useState<string>('');
  const [selectedRegion,   setSelectedRegion]   = useState<string>('all');
  const [filteredFestivals, setFilteredFestivals] = useState<FestivalResponseDto[]>([]);

  // ── Other UI state ──
  const [deletedIds,       setDeletedIds]       = useState<Set<number>>(new Set());
  const [activeDropdown,   setActiveDropdown]   = useState<number | null>(null);
  const [lightboxOpen,     setLightboxOpen]     = useState(false);
  const [lightboxContent,  setLightboxContent]  = useState<string>('');
  const [actionLoading,    setActionLoading]    = useState<number | null>(null);

  // ── Fetch ──
  const fetchFestivals = async () => {
    try {
      setLoading(true);
      const result = await getAllFestivals({ pageSize: 100 });
      setFestivals(result.data);
    } catch {
      // API error — show empty state, no fallback data
      setFestivals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFestivals(); }, []);

  // === 2. UPDATE FILTER PREDICATE HOOK ===
  useEffect(() => {
    let result = festivals;

    // Filter by Title Search
    if (searchQuery.trim() !== '') {
      result = result.filter(item => 
        (item.titleAr && item.titleAr.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (item.titleEn && item.titleEn.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    // Filter by Region/Location selection
    if (selectedRegion !== 'all' && selectedRegion !== '') {
      result = result.filter(item => 
        item.locationAr === selectedRegion || item.locationEn === selectedRegion
      );
    }

    setFilteredFestivals(result);
  }, [searchQuery, selectedRegion, festivals]);

  // ── Actions ──
  const handleEdit = (festivalId: number) => {
    setActiveDropdown(null);
    navigate(`/festival/${festivalId}`);
  };

  const handleDelete = async (festivalId: number) => {
    setActiveDropdown(null);
    try {
      setActionLoading(festivalId);
      await deleteFestival(festivalId);
      setDeletedIds(prev => new Set(prev).add(festivalId));
    } catch {
      alert(isRTL ? 'فشل الحذف. تأكد من صلاحياتك.' : 'Delete failed. Check your permissions.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRestore = async (festivalId: number) => {
    setActiveDropdown(null);
    try {
      setActionLoading(festivalId);
      await restoreFestival(festivalId);
      setDeletedIds(prev => { const next = new Set(prev); next.delete(festivalId); return next; });
    } catch {
      alert(isRTL ? 'فشلت الاستعادة. تأكد من صلاحياتك.' : 'Restore failed. Check your permissions.');
    } finally {
      setActionLoading(null);
    }
  };



  // ── Render ──
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }}>
      <Header />

      {/* === 1. GREEN HERO BANNER WITH EMBEDDED COMPACT FILTERS === */}
      <div className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 px-4 rounded-b-[2rem]">
        <h1 className="text-3xl font-bold mb-3">{isRTL ? 'المهرجانات والفعاليات' : 'Festivals & Events'}</h1>
        <p className="text-emerald-200 text-sm mb-6">{isRTL ? 'اكتشف أحدث الفعاليات والأنشطة الترفيهية والمهرجانات الحية' : 'Discover the latest events, entertainment activities, and live festivals'}</p>
        
        {/* Embedded Filter Bar */}
        <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex flex-col md:flex-row gap-4 justify-center items-center" dir={isRTL ? 'rtl' : 'ltr'}>
          
          {/* Search Input */}
          <div className={`w-full md:w-1/2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'بحث بالاسم' : 'Search by Title'}</label>
            <div className="relative">
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isRTL ? 'ابحث عن مهرجان...' : 'Search for a festival...'}
                className={`w-full bg-white text-gray-800 ${isRTL ? 'pr-10 pl-4 text-right' : 'pl-10 pr-4 text-left'} py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500`}
              />
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-2.5 w-4 h-4 text-gray-400`} />
            </div>
          </div>
          
          {/* Region/Location Dropdown Selection */}
          <div className={`w-full md:w-1/2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'المنطقة / المدينة' : 'Region / City'}</label>
            <select 
              value={selectedRegion} 
              onChange={(e) => setSelectedRegion(e.target.value)}
              className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${isRTL ? 'text-right' : 'text-left'}`}
            >
              <option value="all">{isRTL ? 'كافة المناطق' : 'All Regions'}</option>
              <option value="جازان">{isRTL ? 'جازان' : 'Jazan'}</option>
              <option value="فرسان">{isRTL ? 'فرسان' : 'Farasan'}</option>
              <option value="رجال ألمع">{isRTL ? 'رجال ألمع' : 'Rijal Almaa'}</option>
              <option value="الباحة">{isRTL ? 'الباحة' : 'Al Baha'}</option>
              <option value="الطائف">{isRTL ? 'الطائف' : 'Taif'}</option>
              <option value="مكة المكرمة">{isRTL ? 'مكة المكرمة' : 'Makkah'}</option>
              <option value="المدينة المنورة">{isRTL ? 'المدينة المنورة' : 'Madinah'}</option>
              <option value="العلا">{isRTL ? 'العلا' : 'Al Ula'}</option>
              <option value="حائل">{isRTL ? 'حائل' : 'Hail'}</option>
              <option value="تبوك">{isRTL ? 'تبوك' : 'Tabuk'}</option>
              <option value="الأحساء">{isRTL ? 'الأحساء' : 'Al Ahsa'}</option>
              <option value="الدرعية">{isRTL ? 'الدرعية' : 'Diriyah'}</option>
              <option value="نجران">{isRTL ? 'نجران' : 'Najran'}</option>
            </select>
          </div>

        </div>
      </div>
      <QattDivider />

      {/* Grid Section */}
      <section className="py-12">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">

          {/* Loading state */}
          {loading && (
            <div className="flex justify-center items-center py-32">
              <Loader2 className="w-12 h-12 animate-spin" style={{ color: '#2d5016' }} />
            </div>
          )}

          {/* Festivals Grid */}
          {!loading && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                {filteredFestivals.map((festival) => {
                  const isDeleted   = deletedIds.has(festival.id);
                  const isActioning = actionLoading === festival.id;
                  const dateStr     = formatDateRange(
                    festival.startDate, festival.endDate,
                    isRTL ? 'ar' : 'en'
                  );

                  return (
                    <div key={festival.id} className="relative">
                      <Link
                        to={`/festival/${festival.id}/${slugify(festival.titleEn || '')}`}
                        className={`rounded-2xl shadow-sm overflow-hidden hover:shadow-md transition-all cursor-pointer bg-white group flex flex-col h-[280px] sm:h-[300px] ${isDeleted ? 'opacity-50 pointer-events-none' : ''}`}
                        style={{ border: `3px solid ${isDeleted ? '#ef4444' : '#94a3b8'}` }}
                      >
                        {/* Image */}
                        <div className="h-[72%] overflow-hidden relative">
                          {festival.image && (festival.image.includes('/video/') || /\.(mp4|mov|webm)$/i.test(festival.image)) ? (
                            <video
                              src={getFullImageUrl(festival.image)}
                              muted
                              autoPlay
                              loop
                              playsInline
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          ) : (
                            <img
                              src={getFullImageUrl(festival.image)}
                              alt={isRTL ? festival.titleAr : festival.titleEn}
                              loading="lazy"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                            />
                          )}

                          {/* Deleted overlay */}
                          {isDeleted && (
                            <div className="absolute inset-0 bg-red-900/40 flex items-center justify-center">
                              <span className="bg-red-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow-lg uppercase tracking-wider">
                                {isRTL ? 'محذوف' : 'Deleted'}
                              </span>
                            </div>
                          )}

                          {/* Loading spinner overlay */}
                          {isActioning && (
                            <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
                              <Loader2 className="w-8 h-8 animate-spin text-[#2d5016]" />
                            </div>
                          )}
                        </div>

                        {/* Card Info */}
                        <div className="flex-1 p-2 sm:p-3 flex flex-col justify-end">
                          <div className="mb-2">
                            <h3
                              className={`text-sm sm:text-base mb-1 font-bold line-clamp-1 text-slate-700 ${isRTL ? 'text-right' : ''}`}
                              style={{ fontFamily: 'var(--font-serif)' }}
                            >
                              {isRTL ? festival.titleAr : festival.titleEn}
                            </h3>

                            <div className={`flex items-center gap-2 ${isRTL ? 'flex-row-reverse' : ''}`}>
                              <Calendar className="w-3.5 h-3.5" style={{ color: '#64748b' }} />
                              <span className="text-[10px] sm:text-[11px] text-gray-500" style={{ fontFamily: 'var(--font-sans)' }}>
                                {dateStr}
                              </span>
                            </div>
                          </div>

                          <div className="flex justify-end mt-2">
                            <span className="text-[10px] sm:text-[11px] font-bold tracking-wider px-2 py-1 rounded bg-gray-50 text-gray-500 border border-gray-100">
                              {isRTL ? festival.locationAr : festival.locationEn}
                            </span>
                          </div>
                        </div>
                      </Link>


                    </div>
                  );
                })}
              </div>

              {filteredFestivals.length === 0 && (
                <div className="text-center py-20">
                  <p className="text-lg text-gray-500" style={{ fontFamily: 'var(--font-sans)' }}>
                    {isRTL ? 'لا توجد فعاليات تطابق عوامل التصفية' : 'No festivals match your filters'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />

      {/* Lightbox */}
      {lightboxOpen && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
          <div className="relative max-w-4xl max-h-4xl">
            <img
              src={getFullImageUrl(lightboxContent)}
              alt="Lightbox Image"
              className="w-full h-full object-contain"
            />
            <button
              className="absolute top-4 right-4 bg-white rounded-full p-2 shadow-lg"
              onClick={() => setLightboxOpen(false)}
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}