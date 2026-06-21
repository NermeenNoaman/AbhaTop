import { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { Star, BadgeCheck, Loader2, User, Globe, Award, X, Crown } from 'lucide-react';

import { useLanguage } from '../context/LanguageContext';
import { guideApi, AdminGuideItem } from '../services/guideService';
import { getFullImageUrl } from '../services/api';
import { QattDivider } from '../components/HeritagePattern';
import { slugify } from '../utils/slugify';

export default function GuidesPage() {
  const { isRTL } = useLanguage();
  const [guides, setGuides] = useState<AdminGuideItem[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Business rule: platform owner always first ────────────────────────────
  const OWNER_GUIDE_ID = 31;

  const [filters, setFilters] = useState({
    language: '',
    specialization: '',
    onlyAvailable: false
  });

  const popularLanguages = [
    { ar: 'الإنجليزية', en: 'English' },
    { ar: 'الصينية', en: 'Chinese' },
    { ar: 'الإسبانية', en: 'Spanish' },
    { ar: 'العربية', en: 'Arabic' },
    { ar: 'الهندية', en: 'Hindi' },
    { ar: 'الفرنسية', en: 'French' },
    { ar: 'البنغالية', en: 'Bengali' },
    { ar: 'البرتغالية', en: 'Portuguese' },
    { ar: 'الروسية', en: 'Russian' },
    { ar: 'الأردية', en: 'Urdu' },
    { ar: 'الإندونيسية', en: 'Indonesian' },
    { ar: 'الألمانية', en: 'German' },
    { ar: 'اليابانية', en: 'Japanese' },
    { ar: 'السواحيلية', en: 'Swahili' },
    { ar: 'الماراثية', en: 'Marathi' },
    { ar: 'التيلجو', en: 'Telugu' },
    { ar: 'التركية', en: 'Turkish' },
    { ar: 'التاميلية', en: 'Tamil' },
    { ar: 'الكورية', en: 'Korean' },
    { ar: 'الفيتنامية', en: 'Vietnamese' },
  ];

  const popularSpecs = [
    { ar: 'تاريخ إسلامي', en: 'Islamic History' },
    { ar: 'آثار قديمة', en: 'Ancient Ruins' },
    { ar: 'غوص', en: 'Diving' },
    { ar: 'سفاري', en: 'Safari' },
    { ar: 'تخييم', en: 'Camping' },
    { ar: 'سياحة تاريخية', en: 'Historical Tourism' },
    { ar: 'مغامرات جبلية', en: 'Mountain Adventures' },
    { ar: 'تصوير', en: 'Photography' },
    { ar: 'طبيعة', en: 'Nature' },
  ];

  const fetchGuides = async () => {
    try {
      setLoading(true);
      // Always use filterGuides so we pass isAvailable correctly
      let data = await guideApi.filterGuides({
        language: filters.language || undefined,
        specialization: filters.specialization || undefined,
        onlyAvailable: filters.onlyAvailable,
      });
      
      let safeData = [];
      if (Array.isArray(data)) {
        safeData = data;
      } else if (data && Array.isArray((data as any).data)) {
        safeData = (data as any).data;
      }

      // Sort: owner always first, rest keep original order
      const sorted = [...safeData].sort((a, b) => {
        const aId = (a as any).GuideId || a.guideId;
        const bId = (b as any).GuideId || b.guideId;
        if (aId === OWNER_GUIDE_ID) return -1;
        if (bId === OWNER_GUIDE_ID) return  1;
        return 0;
      });
      setGuides(sorted);

    } catch (err) {
      console.error('Failed to fetch guides', err);
      setGuides([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGuides(); }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchGuides(), 400);
    return () => clearTimeout(t);
  }, [filters]);

  // ─── Client-side safety filter — in case the server doesn't support onlyAvailable ───
  const filteredGuides = filters.onlyAvailable
    ? guides.filter(g =>
        (g as any).isAvailable === true ||
        (g as any).IsAvailable === true ||
        g.status === true
      )
    : guides;

  return (
    <div className="min-h-screen bg-gray-50/50" dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />
      
      <main className="pb-20">
        {/* === 1. GREEN HERO BANNER WITH EMBEDDED COMPACT FILTERS === */}
        <div className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 px-4 rounded-b-[2rem]">
          <h1 className="text-3xl font-bold mb-3">{isRTL ? 'اكتشف مرشدينا المحليين' : 'Discover Our Local Guides'}</h1>
          <p className="text-emerald-200 text-sm mb-6">{isRTL ? 'اختر المرشد المثالي لتجربة سياحية لا تُنسى في أبها' : 'Choose the perfect guide for an unforgettable tourism experience in Abha'}</p>
          
          {/* Embedded Filter Bar */}
          <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex flex-col md:flex-row gap-4 justify-center items-center" dir={isRTL ? 'rtl' : 'ltr'}>
            
            {/* Availability Toggle */}
            <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
              <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'الحالة' : 'Status'}</label>
              <div className="relative flex items-center bg-white py-2.5 px-4 rounded-xl justify-between">
                <span className="text-gray-800 text-sm font-medium">{isRTL ? 'متاح الآن' : 'Available Now'}</span>
                <button 
                  onClick={() => setFilters(prev => ({ ...prev, onlyAvailable: !prev.onlyAvailable }))}
                  className={`w-10 h-5 rounded-full relative transition-colors duration-300 ${filters.onlyAvailable ? 'bg-[#2d5016]' : 'bg-gray-300'}`}
                >
                  <div className={`absolute top-0.5 w-4 h-4 rounded-full transition-all duration-300 shadow-sm bg-white ${filters.onlyAvailable ? (isRTL ? 'left-0.5' : 'right-0.5') : (isRTL ? 'right-0.5' : 'left-0.5')}`}></div>
                </button>
              </div>
            </div>

            {/* Specialization Dropdown */}
            <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
              <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'التخصص' : 'Specialization'}</label>
              <div className="relative">
                <select 
                  value={filters.specialization}
                  onChange={(e) => setFilters(prev => ({ ...prev, specialization: e.target.value }))}
                  className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-10' : 'text-left pl-10'}`}
                >
                  <option value="">{isRTL ? 'كل التخصصات' : 'All Specializations'}</option>
                  {popularSpecs.map(spec => (
                    <option key={spec.en} value={isRTL ? spec.ar : spec.en}>
                      {isRTL ? spec.ar : spec.en}
                    </option>
                  ))}
                </select>
                <Award className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-2.5 w-4 h-4 text-gray-400 pointer-events-none`} />
              </div>
            </div>

            {/* Language Dropdown */}
            <div className={`w-full md:w-1/3 ${isRTL ? 'text-right' : 'text-left'}`}>
              <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'اللغة' : 'Language'}</label>
              <div className="relative">
                <select 
                  value={filters.language}
                  onChange={(e) => setFilters(prev => ({ ...prev, language: e.target.value }))}
                  className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-10' : 'text-left pl-10'}`}
                >
                  <option value="">{isRTL ? 'كل اللغات' : 'All Languages'}</option>
                  {popularLanguages.map(lang => (
                    <option key={lang.en} value={isRTL ? lang.ar : lang.en}>
                      {isRTL ? lang.ar : lang.en}
                    </option>
                  ))}
                </select>
                <Globe className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-2.5 w-4 h-4 text-gray-400 pointer-events-none`} />
              </div>
            </div>

          </div>
        </div>
        <QattDivider />

        <div className="max-w-7xl mx-auto px-4 py-20">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-12 h-12 animate-spin text-[#2d5016] mb-4" />
              <p className="text-gray-400 font-bold">{isRTL ? 'جاري البحث عن المرشدين...' : 'Finding guides...'}</p>
            </div>
          ) : (
            <>
              {filteredGuides.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 sm:gap-6">
                  {filteredGuides.map((guide) => {
                    // Try PascalCase first (from your backend screenshot) then camelCase
                    const gId = (guide as any).GuideId || guide.guideId;
                    const gNameAr = (guide as any).NameAr || guide.nameAr;
                    const gNameEn = (guide as any).NameEn || guide.nameEn;
                    const gPhoto = (guide as any).ProfilePhoto || guide.profilePhoto;
                    const gStatus = (guide as any).Status || (guide as any).status;
                    
                    // status field from API is boolean (true = available)
                    const isAvailable =
                      guide.status === true ||
                      (guide as any).isAvailable === true ||
                      (guide as any).IsAvailable === true;
                    const displayName = isRTL ? (gNameAr || gNameEn || '—') : (gNameEn || gNameAr || '—');
                    const isOwner = gId === OWNER_GUIDE_ID;

                    return (
                      <Link 
                        key={gId}
                        to={`/guide/${gId}/${slugify(gNameEn || gNameAr || '')}`}
                        className={`group rounded-[2rem] shadow-sm hover:shadow-xl transition-all duration-500 flex flex-col items-center p-6 text-center relative overflow-hidden ${
                          isOwner
                            ? 'bg-gradient-to-b from-[#fffbeb] to-white border-2 border-[#d4af37]/60 shadow-[#d4af37]/10'
                            : 'bg-white border border-gray-100'
                        }`}
                      >
                        {/* Owner crown badge — top-right corner */}
                        {isOwner && (
                          <div className="absolute top-3 left-3 flex items-center gap-1 bg-[#d4af37] text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-md z-10">
                            <Crown className="w-3 h-3" />
                            <span>{isRTL ? 'المالك' : 'Owner'}</span>
                          </div>
                        )}

                        <div className="relative mb-4">
                          <div className={`w-24 h-24 sm:w-28 sm:h-28 rounded-full p-1 transition-colors ${
                            isOwner
                              ? 'border-2 border-[#d4af37] group-hover:border-[#b8960c]'
                              : 'border-2 border-[#d4af37]/20 group-hover:border-[#d4af37]/50'
                          }`}>
                            {gPhoto ? (
                              <img src={getFullImageUrl(gPhoto)} alt={displayName} className="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform duration-700" />
                            ) : (
                              <div className="w-full h-full rounded-full bg-gray-50 flex items-center justify-center">
                                <User className="w-10 h-10 text-gray-200" />
                              </div>
                            )}
                          </div>
                          <div 
                            className="absolute top-1 right-1 w-4 h-4 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: isAvailable ? '#22c55e' : '#9ca3af' }}
                          ></div>
                        </div>
                        <div>
                          <div className="flex items-center justify-center gap-1.5">
                            <h3 className={`text-sm sm:text-base font-black truncate ${
                              isOwner ? 'text-[#8a6200]' : 'text-gray-800'
                            }`} style={{ fontFamily: 'var(--font-serif)' }}>
                              {displayName}
                            </h3>
                            {((guide as any).IsApproved || guide.isApproved) && (
                              <BadgeCheck className="w-4 h-4 text-blue-500" />
                            )}
                          </div>
                        </div>

                      </Link>
                    );

                  })}
                </div>
              ) : (
                <div className="text-center py-24 bg-white rounded-[3rem] border-2 border-dashed border-gray-200">
                  <p className="text-2xl font-black text-gray-300">
                    {isRTL ? 'لا توجد نتائج مطابقة' : 'No results found'}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}