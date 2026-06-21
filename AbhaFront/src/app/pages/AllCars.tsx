import { useState, useEffect } from 'react';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { BadgeCheck, UserCheck, UserX, Filter, X, Users, Briefcase, MapPin, MessageSquare, Loader2, Search } from 'lucide-react';
import { QattDivider } from '../components/HeritagePattern';
import { useLanguage } from '../context/LanguageContext';
import {
  getAllTransportations,
  TransportationResponseDto
} from '../services/transportationService';
import { getFullImageUrl } from '../services/api';

// ─── Static fallback data (used when backend is offline) ──────────────────────

const STATIC_CARS: TransportationResponseDto[] = [
  {
    id: 1,
    titleEn: 'Abha, Asir Region',
    titleAr: 'أبها، منطقة عسير',
    capacity: 7,
    mainImage: 'https://images.unsplash.com/photo-1753030148206-4f6cd95e7512?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBTVVYlMjBibGFjayUyMDR4NHxlbnwxfHx8fDE3NzUzNzg2NjB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    isWithDriver: true,
    vehcleTypeEn: 'Luxury SUV',
    vehcleTypeAr: 'سيارة دفع رباعي فاخرة',
    isAvailable: true,
    isDeleted: false
  },
  {
    id: 2,
    titleEn: 'Khamis Mushait',
    titleAr: 'خميس مشيط',
    capacity: 8,
    mainImage: 'https://images.unsplash.com/photo-1759177628407-ce741877ef10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMGx1eHVyeSUyMFNVViUyMGRlc2VydHxlbnwxfHx8fDE3NzUzNzg2NjB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    isWithDriver: true,
    vehcleTypeEn: 'SUV',
    vehcleTypeAr: 'سيارة عائلية',
    isAvailable: true,
    isDeleted: false
  },
  {
    id: 3,
    titleEn: 'Rijal Almaa',
    titleAr: 'رجال ألمع',
    capacity: 8,
    mainImage: 'https://images.unsplash.com/photo-1758218921385-375f487730bd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxDaGV2cm9sZXQlMjBUYWhvZSUyMGx1eHVyeSUyMFNVVnxlbnwxfHx8fDE3NzUzNzg2NzZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
    isWithDriver: true,
    vehcleTypeEn: 'SUV',
    vehcleTypeAr: 'سيارة عائلية',
    isAvailable: true,
    isDeleted: false
  },
  {
    id: 4,
    titleEn: 'Abha Airport',
    titleAr: 'مطار أبها الدولي',
    capacity: 5,
    mainImage: 'https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMHRveW90YSUyMGNhbXJ5JTIwc2VkYW58ZW58MXx8fHwxNzc1NDcwMjEwfDA&ixlib=rb-4.1.0&q=80&w=1080',
    isWithDriver: false,
    vehcleTypeEn: 'Sedan',
    vehcleTypeAr: 'سيدان',
    isAvailable: true,
    isDeleted: false
  },
  {
    id: 5,
    titleEn: 'Abha Downtown',
    titleAr: 'وسط مدينة أبها',
    capacity: 5,
    mainImage: 'https://images.unsplash.com/photo-1753030148206-4f6cd95e7512?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxsdXh1cnklMjBTVVYlMjBibGFjayUyMDR4NHxlbnwxfHx8fDE3NzUzNzg2NjB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    isWithDriver: false,
    vehcleTypeEn: 'Sedan',
    vehcleTypeAr: 'سيدان',
    isAvailable: true,
    isDeleted: false
  },
  {
    id: 6,
    titleEn: 'Al-Soudah',
    titleAr: 'السودة',
    capacity: 7,
    mainImage: 'https://images.unsplash.com/photo-1759177628407-ce741877ef10?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHx3aGl0ZSUyMGx1eHVyeSUyMFNVViUyMGRlc2VydHxlbnwxfHx8fDE3NzUzNzg2NjB8MA&ixlib=rb-4.1.0&q=80&w=1080',
    isWithDriver: true,
    vehcleTypeEn: 'SUV',
    vehcleTypeAr: 'سيارة عائلية',
    isAvailable: false,
    isDeleted: false
  },
];

export default function AllCars() {
  const { t, isRTL } = useLanguage();

  // ── Data state ──
  const [cars, setCars] = useState<TransportationResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [usingFallback, setUsingFallback] = useState(false);

  // ── Filter UI state ──
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [minCapacity, setMinCapacity] = useState<string>('');
  const [withDriverFilter, setWithDriverFilter] = useState<string>('all'); // 'all' | 'yes' | 'no'
  const [isAvailableFilter, setIsAvailableFilter] = useState<string>('all'); // 'all' | 'yes' | 'no'
  const [vehicleType, setVehicleType] = useState<string>('');
  const [sortBy, setSortBy] = useState<string>('');
  const [isDescending, setIsDescending] = useState<boolean>(false);

  // ── Fetch (with static fallback) ──
  const fetchCars = async (reset = false) => {
    try {
      setLoading(true);
      const params: any = { pageSize: 100, lang: isRTL ? 'ar' : 'en' };
      
      if (!reset) {
        if (searchTerm) params.searchTerm = searchTerm;
        if (minCapacity) params.minCapacity = Number(minCapacity);
        if (vehicleType) params.vehicleType = vehicleType;
        
        if (withDriverFilter === 'yes') params.isWithDriver = true;
        if (withDriverFilter === 'no') params.isWithDriver = false;

        if (isAvailableFilter === 'yes') params.isAvailable = true;
        if (isAvailableFilter === 'no') params.isAvailable = false;

        if (sortBy) {
          params.sortBy = `${sortBy}_${isDescending ? 'desc' : 'asc'}`;
        }
      }

      const result = await getAllTransportations(params);
      setCars(result.data);
      setUsingFallback(false);
    } catch {
      // Backend offline — use static data silently
      setCars(STATIC_CARS);
      setUsingFallback(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchCars(); }, []);

  const handleReset = () => {
    setSearchTerm('');
    setMinCapacity('');
    setWithDriverFilter('all');
    setIsAvailableFilter('all');
    setVehicleType('');
    setSortBy('');
    setIsDescending(false);
    fetchCars(true);
  };

  // ── Client-side filtering (vehicle type + driver) ──────────────────────────
  const filteredCars = cars.filter(c => {
    const matchesVehicle = !vehicleType || c.vehcleTypeAr === vehicleType;
    let matchesDriver = true;
    if (withDriverFilter === 'yes') matchesDriver = c.isWithDriver === true;
    if (withDriverFilter === 'no')  matchesDriver = c.isWithDriver === false;
    return matchesVehicle && matchesDriver && !c.isDeleted;
  });

  // Only show available vehicles to tourists
  const displayCars = filteredCars.filter(c => c.isAvailable === true);

  return (
    <div className="min-h-screen" style={{ backgroundColor: '#faf8f3' }} dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      {/* === 1. GREEN HERO BANNER WITH EMBEDDED COMPACT FILTERS === */}
      <div className="bg-gradient-to-b from-emerald-800 to-emerald-950 text-white text-center py-12 px-4 rounded-b-[2rem]">
        <h1 className="text-3xl font-bold mb-3">{t('transport.title')}</h1>
        <p className="text-emerald-200 text-sm mb-6">{t('transport.subtitle')}</p>
        
        {/* Embedded Filter Bar */}
        <div className="max-w-4xl mx-auto bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/20 shadow-lg flex flex-col md:flex-row gap-4 justify-center items-center" dir={isRTL ? 'rtl' : 'ltr'}>
          
          {/* Vehicle Type */}
          <div className={`w-full md:w-1/2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'نوع المركبة' : 'Vehicle Type'}</label>
            <div className="relative">
              <select
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-4' : 'text-left pl-4'}`}
              >
                <option value="">{isRTL ? 'الكل' : 'All Types'}</option>
                <option value="سيدان">{isRTL ? 'سيدان (سيارة صغيرة)' : 'Sedan'}</option>
                <option value="SUV">{isRTL ? 'SUV (سيارة عائلية جبلية)' : 'SUV (4x4)'}</option>
                <option value="حافلة صغيرة">{isRTL ? 'حافلة صغيرة (فان)' : 'Van / Minivan'}</option>
                <option value="حافلة">{isRTL ? 'حافلة سياحية (باص)' : 'Bus / Coach'}</option>
              </select>
            </div>
          </div>

          {/* Driver Option */}
          <div className={`w-full md:w-1/2 ${isRTL ? 'text-right' : 'text-left'}`}>
            <label className="text-xs font-medium text-emerald-100 block mb-1">{isRTL ? 'خيارات السائق' : 'Driver Option'}</label>
            <div className="relative">
              <select
                value={withDriverFilter}
                onChange={(e) => setWithDriverFilter(e.target.value)}
                className={`w-full bg-white text-gray-800 px-4 py-2.5 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 appearance-none ${isRTL ? 'text-right pr-4' : 'text-left pl-4'}`}
              >
                <option value="all">{isRTL ? 'الكل' : 'All'}</option>
                <option value="yes">{isRTL ? 'بسائق' : 'With Driver'}</option>
                <option value="no">{isRTL ? 'بدون سائق' : 'Without Driver'}</option>
              </select>
            </div>
          </div>

        </div>
        
        {/* Results count indicator */}
        <p className="mt-6 text-sm text-emerald-200/80 font-medium" dir={isRTL ? 'rtl' : 'ltr'}>
          {isRTL ? `عرض ${displayCars.length} مركبة متاحة` : `Showing ${displayCars.length} available vehicles`}
        </p>
      </div>

      <QattDivider />

      {/* ══════════════════════════════════════════════════════════════════════
          VEHICLES GRID
      ══════════════════════════════════════════════════════════════════════ */}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center items-center py-24">
          <Loader2 className="w-12 h-12 animate-spin" style={{ color: '#2d5016' }} />
        </div>
      )}

      {!loading && (
        <section className="py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

            {displayCars.length === 0 ? (
              <div className="text-center py-24">
                <p className="text-xl mb-4 text-gray-400" style={{ fontFamily: 'var(--font-sans)' }}>
                  {t('transport.noResults')}
                </p>
                <button
                  onClick={handleReset}
                  className="px-6 py-2 rounded-lg border-2 border-[#2d5016] text-[#2d5016] font-bold"
                >
                  {t('transport.resetFilters')}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                {displayCars.map((car) => (
                  <div
                    key={car.id}
                    className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col hover:shadow-md transition-all"
                    dir="rtl"
                  >
                    {/* ── Image ── */}
                    <div className="relative h-48 bg-gray-50 flex-shrink-0 overflow-hidden">
                      <img
                        src={car.mainImage ? getFullImageUrl(car.mainImage) : ''}
                        alt={car.titleAr}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      {/* Driver badge */}
                      <span
                        className="absolute top-3 right-3 text-white text-xs px-3 py-1 rounded-lg font-bold flex items-center gap-1 shadow"
                        style={{ backgroundColor: car.isWithDriver ? '#2d5016' : '#d4af37' }}
                      >
                        {car.isWithDriver
                          ? <><UserCheck className="w-3.5 h-3.5" /> {isRTL ? 'بسائق' : 'With Driver'}</>
                          : <><UserX className="w-3.5 h-3.5" /> {isRTL ? 'بدون سائق' : 'Self Drive'}</>
                        }
                      </span>
                    </div>

                    {/* ── Details ── */}
                    <div className="p-5 flex flex-col flex-grow">
                      {/* Title — strictly dynamic alignment */}
                      <h3
                        className={`text-base font-bold w-full mb-4 leading-snug text-slate-700 ${isRTL ? 'text-right' : 'text-left'}`}
                        style={{ fontFamily: 'var(--font-serif)' }}
                      >
                        {isRTL ? car.titleAr : car.titleEn}
                      </h3>

                      {/* Info row */}
                      <div className="flex justify-between items-center text-xs text-gray-500 bg-gray-50 px-3 py-2 rounded-xl mb-5 mt-auto">
                        <div className="flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-[#2d5016]" />
                          <span>{car.capacity} {isRTL ? 'مقاعد' : 'Seats'}</span>
                        </div>
                        {(car.vehcleTypeAr || car.vehcleTypeEn) && (
                          <span className="bg-white border border-gray-100 px-2 py-0.5 rounded-lg text-gray-600 font-medium">
                            {isRTL ? car.vehcleTypeAr : car.vehcleTypeEn}
                          </span>
                        )}
                      </div>

                      {/* CTA */}
                      <button
                        onClick={() => {
                          const message = isRTL
                            ? `السلام عليكم، أريد الاستفسار عن ${car.titleAr}، سيارة ${car.capacity} مقاعد، ${car.isWithDriver ? 'بسائق' : 'بدون سائق'}`
                            : `Hello, I would like to inquire about ${car.titleEn}, ${car.capacity} seats, ${car.isWithDriver ? 'with driver' : 'without driver'}`;
                          window.open(`https://wa.me/966537537213?text=${encodeURIComponent(message)}`, '_blank');
                        }}
                        className="w-full py-2.5 rounded-xl text-white text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 bg-emerald-800 hover:bg-emerald-900"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span>{t('transport.contactForBooking')}</span>
                      </button>
                    </div>
                  </div>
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