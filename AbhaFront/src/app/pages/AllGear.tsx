import { useState, useEffect, useCallback } from 'react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { QattDivider } from '../components/HeritagePattern';
import { ShieldCheck, Info, Loader2, Search } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getAllEquipments, EquipmentResponseDto } from '../services/equipmentService';
import { getFullImageUrl } from '../services/api';

// ─── Using-type options (match backend enum values) ───────────────────────────
const USING_TYPE_OPTIONS = [
  { value: 'all',          labelAr: 'الكل',     labelEn: 'All'         },
  { value: 'تخييم',        labelAr: 'تخييم',    labelEn: 'Camping'     },
  { value: 'هايكنج',       labelAr: 'هايكنج',   labelEn: 'Hiking'      },
  { value: 'تصوير',        labelAr: 'تصوير',    labelEn: 'Photography' },
  { value: 'سلامة',        labelAr: 'سلامة',    labelEn: 'Safety'      },
  { value: 'تنزه',         labelAr: 'تنزه',     labelEn: 'Picnic'      },
];

export default function AllGear() {
  const { t, isRTL } = useLanguage();

  // ── Data state ──────────────────────────────────────────────────────────────
  const [equipments, setEquipments]     = useState<EquipmentResponseDto[]>([]);
  const [loading, setLoading]           = useState(true);

  // ── Filter state (only 2 visible filters — clean hero bar) ─────────────────
  const [searchTerm, setSearchTerm]         = useState('');
  const [usingTypeFilter, setUsingTypeFilter] = useState('all');

  // ── Fetch with 300 ms debounce ──────────────────────────────────────────────
  const fetchEquipments = useCallback(async (
    opts: { search?: string; useType?: string } = {}
  ) => {
    const search  = opts.search  !== undefined ? opts.search  : searchTerm;
    const useType = opts.useType !== undefined ? opts.useType : usingTypeFilter;
    try {
      setLoading(true);
      const params: any = {
        pageSize: 100,
        isActive: true,                      // tourists only see active items
        lang: isRTL ? 'ar' : 'en',
      };
      if (search.trim())     params.searchTerm = search.trim();
      if (useType !== 'all') params.usingType  = useType;

      const result = await getAllEquipments(params);
      setEquipments(result.data);
    } catch {
      // API error — show empty state, no fallback data
      setEquipments([]);
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, usingTypeFilter, isRTL]);

  // Debounced live search on filter change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEquipments({ search: searchTerm, useType: usingTypeFilter });
    }, 300);
    return () => clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchTerm, usingTypeFilter]);

  // Client-side strict filtering to handle deeply nested category structures
  // in case the backend query string bypasses the relational equipmentDetails
  const displayItems = equipments.filter(item => {
    // 1. Search text filter
    const matchSearch = !searchTerm
      || item.titleAr.includes(searchTerm)
      || item.titleEn.toLowerCase().includes(searchTerm.toLowerCase());
      
    // 2. Deep nested Category / Type filter
    let matchType = true;
    if (usingTypeFilter !== 'all') {
      const anyItem = item as any;
      const typeAr = anyItem.equipmentDetails?.equipmentTypeAr 
                  || anyItem.details?.equipmentTypeAr 
                  || anyItem.equipmentTypeAr 
                  || item.usingTypeAr 
                  || '';
      const catAr = anyItem.categoryAr || '';
      const usage = anyItem.usageType || '';
      const catName = anyItem.category?.nameAr || '';

      matchType = (
        typeAr === usingTypeFilter || 
        catAr === usingTypeFilter || 
        usage === usingTypeFilter ||
        catName === usingTypeFilter
      );
    }

    return matchSearch && matchType && item.isActive;
  });

  return (
    <div className="min-h-screen bg-[#faf8f3]" dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      {/* === 1. GREEN HERO BANNER WITH EMBEDDED COMPACT FILTERS === */}
      <div className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 px-4 rounded-b-[2rem]">
        <h1 className="text-3xl font-bold mb-3">{t('gear.title')}</h1>
        <p className="text-emerald-200 text-sm mb-6">{t('gear.subtitle')}</p>
        
        {/* Embedded Filter Bar */}
        <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex flex-col md:flex-row gap-4 justify-center items-center" dir={isRTL ? 'rtl' : 'ltr'}>
          
          {/* Search input */}
          <div className={`w-full md:w-1/2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'بحث بالاسم' : 'Search by Name'}</label>
            <div className="relative">
              <input
                id="gear-search-input"
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder={isRTL ? 'اسم المعدات...' : 'Gear name...'}
                className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${isRTL ? 'text-right pr-10' : 'text-left pl-10'}`}
              />
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-2.5 w-4 h-4 text-gray-400 pointer-events-none`} />
            </div>
          </div>

          {/* Using-type dropdown */}
          <div className={`w-full md:w-1/2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'نوع الاستخدام' : 'Usage Type'}</label>
            <div className="relative">
              <select
                id="gear-type-filter"
                value={usingTypeFilter}
                onChange={e => setUsingTypeFilter(e.target.value)}
                className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-4' : 'text-left pl-4'}`}
              >
                {USING_TYPE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {isRTL ? opt.labelAr : opt.labelEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

        </div>
      </div>

      <QattDivider />

      {/* Results count */}
      {!loading && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2 text-right">
          <p className="text-[#2d5016] font-bold text-sm" style={{ fontFamily: 'var(--font-sans)' }}>
            {isRTL ? `عرض ${displayItems.length} معدات` : `Showing ${displayItems.length} items`}
          </p>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          LOADING SPINNER
      ══════════════════════════════════════════════════════════════════════ */}
      {loading && (
        <div className="flex justify-center items-center py-28">
          <Loader2 className="w-12 h-12 animate-spin" style={{ color: '#2d5016' }} />
        </div>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          EQUIPMENT GRID
      ══════════════════════════════════════════════════════════════════════ */}
      {!loading && (
        <section className="pb-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {displayItems.length === 0 ? (
              <div className="text-center py-24 bg-white rounded-3xl border-2 border-dashed border-gray-200 shadow-sm">
                <Info className="w-14 h-14 mx-auto mb-4 text-gray-300" />
                <p className="text-xl text-gray-400 font-bold mb-6" style={{ fontFamily: 'var(--font-serif)' }}>
                  {t('gear.noResults')}
                </p>
                <button
                  onClick={() => { setSearchTerm(''); setUsingTypeFilter('all'); }}
                  className="px-8 py-3 rounded-xl text-white font-bold transition-all shadow-lg hover:shadow-xl active:scale-95"
                  style={{ backgroundColor: '#2d5016' }}
                >
                  {t('gear.resetFilters')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {displayItems.map(item => (
                  <EquipmentCard key={item.id} item={item} isRTL={isRTL} t={t} />
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
}

// ─── Tourist Equipment Card ───────────────────────────────────────────────────
// Clean, right-aligned, badge-free, admin-inspired pricing layout
interface CardProps {
  item: EquipmentResponseDto;
  isRTL: boolean;
  t: (key: string) => string;
}

function EquipmentCard({ item, isRTL, t }: CardProps) {
  const title       = isRTL ? item.titleAr       : item.titleEn;
  const description = isRTL ? item.shortDescriptionAr : item.shortDescriptionEn;
  const usingLabel  = isRTL ? item.usingTypeAr   : item.usingTypeEn;

  const whatsappMsg = isRTL
    ? `السلام عليكم، أريد الاستفسار عن تأجير ${item.titleAr} (${item.usingTypeAr})`
    : `Hello, I would like to inquire about renting ${item.titleEn} (${item.usingTypeEn})`;

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-xl hover:-translate-y-1 transition-all duration-300">

      {/* ── Image ── */}
      <div className="relative h-52 w-full bg-gray-100 overflow-hidden flex-shrink-0">
        <img
          src={item.mainImage ? getFullImageUrl(item.mainImage) : ''}
          alt={title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
        />

      </div>

      {/* ── Details ── */}
      <div className="p-5 flex flex-col flex-grow text-right" dir="rtl">
        
        {/* Title */}
        <h3
          className="text-base font-semibold text-gray-800 mb-1 line-clamp-1 leading-snug"
          style={{ fontFamily: 'var(--font-serif)', color: '#1a3a0f' }}
        >
          {title}
        </h3>

        {/* Description */}
        {description && (
          <p
            className="text-xs text-gray-500 line-clamp-2 mb-4 leading-relaxed"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {description}
          </p>
        )}

        {/* ── Pricing rows ── */}
        <div className="flex items-center gap-4 flex-wrap border-t border-gray-100 pt-3 mb-3">
          {(item.hourlyRate ?? 0) > 0 && (
            <div className="text-sm flex items-baseline gap-1">
              <span className="font-black text-[#2d5016]">{item.hourlyRate}</span>
              <span className="text-xs font-medium text-gray-400">SAR / {isRTL ? 'ساعة' : 'hour'}</span>
            </div>
          )}
          {(item.dailyRate ?? 0) > 0 && (
            <div className="text-sm flex items-baseline gap-1">
              <span className="font-black text-[#d4af37]">{item.dailyRate}</span>
              <span className="text-xs font-medium text-gray-400">SAR / {isRTL ? 'يوم' : 'day'}</span>
            </div>
          )}
        </div>

        {/* Insurance badge */}
        {(item.insuranceAmount ?? 0) > 0 && (
          <div
            className="flex items-center gap-1.5 text-amber-700 bg-amber-50 border border-amber-100 px-3 py-1.5 rounded-lg text-xs font-semibold self-end w-full mb-4"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-amber-500" />
            <span>{isRTL ? 'يوجد تأمين على المعدة:' : 'Equipment Insurance:'} {item.insuranceAmount} SAR</span>
          </div>
        )}

        {/* CTA */}
        <button
          onClick={() => window.open(`https://wa.me/966537537213?text=${encodeURIComponent(whatsappMsg)}`, '_blank')}
          className="mt-auto w-full py-2.5 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 bg-emerald-800 hover:bg-emerald-900"
          style={{
            fontFamily: 'var(--font-sans)',
          }}
        >
          {t('gear.rentNow')}
        </button>
      </div>
    </div>
  );
}