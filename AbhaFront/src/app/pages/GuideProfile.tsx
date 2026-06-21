import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { Star, BadgeCheck, MessageCircle, MapPin, Loader2, User, ChevronRight, Play, X, Images, Inbox } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useChat } from '../context/ChatContext';
import { guideApi, AdminGuideItem } from '../services/guideService';
import api, { getFullImageUrl } from '../services/api';
import { destinationApi, Destination } from '../services/destinationService';
import { getGuideMedia, TourMediaItem } from '../services/tourMediaService';
import { slugify } from '../utils/slugify';

// ── API contract types ─────────────────────────────────────────────────────
interface RatingStats {
  guideId?: number;
  averageRate: number;
  totalReviews: number;
}

interface TouristReview {
  userName: string;
  rate: number;
  reviewText: string;
}

export default function GuideProfile() {
  const { id } = useParams();
  const { isRTL } = useLanguage();
  const { startChatWithGuide } = useChat();
  const [guide, setGuide] = useState<AdminGuideItem | null>(null);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [tourMedia, setTourMedia] = useState<TourMediaItem[]>([]);
  const [stats, setStats] = useState<RatingStats>({ averageRate: 0, totalReviews: 0 });
  const [comments, setComments] = useState<TouristReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'profile' | 'reviews' | 'gallery' | 'offers'>('profile');
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  useEffect(() => {
    const fetchGuideData = async () => {
      if (!id || id === 'undefined') return;
      setLoading(true);

      // ── TIER 1: Critical — core profile only. Failure → "not found" screen. ──
      try {
        const guideData = await guideApi.getPublicProfile(id);
        setGuide(guideData);
      } catch (err) {
        console.error('❌ Failed to load guide profile:', err);
        setLoading(false);
        return; // guide stays null → renders "المرشد غير موجود"
      }

      setLoading(false); // Page renders with core data immediately

      // ── TIER 2: Non-critical — each fetched independently, errors are silent ──

      // Destinations: 404 means guide has no tours yet — NOT a crash
      try {
        const destsData = await destinationApi.getByGuideId(Number(id));
        setDestinations(destsData);
      } catch (err: any) {
        if (err?.response?.status === 404) {
          setDestinations([]); // Guide exists but has 0 active tours
        } else {
          console.warn('⚠️ Could not load destinations:', err);
          setDestinations([]);
        }
      }

      // Media
      try {
        const mediaData = await getGuideMedia(Number(id));
        setTourMedia(mediaData);
      } catch (err) {
        console.warn('⚠️ Could not load media:', err);
      }

      // Rating stats
      try {
        const statsRes = await api.get<RatingStats>(`/Guide/rating-stats/${id}`);
        setStats(statsRes.data ?? { averageRate: 0, totalReviews: 0 });
      } catch (err) {
        console.warn('⚠️ Could not load rating stats:', err);
        setStats({ averageRate: 0, totalReviews: 0 });
      }

      // Reviews
      try {
        const reviewsRes = await api.get<TouristReview[]>(`/Guide/reviews/${id}`);
        setComments(Array.isArray(reviewsRes.data) ? reviewsRes.data : []);
      } catch (err) {
        console.warn('⚠️ Could not load reviews:', err);
        setComments([]);
      }
    };

    fetchGuideData();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="flex flex-col items-center justify-center py-40">
          <Loader2 className="w-12 h-12 animate-spin text-[#2d5016] mb-4" />
          <p className="text-gray-400 font-bold">{isRTL ? 'جاري تحميل ملف المرشد...' : 'Loading profile...'}</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!guide) {
    return (
      <div className="min-h-screen bg-white">
        <Header />
        <div className="max-w-7xl mx-auto px-4 py-40 text-center">
          <h1 className="text-3xl font-black text-[#2d5016] mb-4">{isRTL ? 'المرشد غير موجود' : 'Guide Not Found'}</h1>
          <Link to="/guides" className="text-[#d4af37] font-bold hover:underline">
            {isRTL ? 'العودة لقائمة المرشدين' : 'Return to Guides'}
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const ensureArray = (val: any) => {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === 'string') {
      return val.split(/[,,،]/).map((s: string) => s.trim()).filter((s: string) => s !== '');
    }
    return [];
  };

  const gName = isRTL ? (guide.nameAr || guide.nameEn) : (guide.nameEn || guide.nameAr);
  const gBio  = isRTL ? (guide.bioAr  || guide.bioEn)  : (guide.bioEn  || guide.bioAr);
  const gLangs = ensureArray(isRTL ? guide.languagesAr : guide.languagesEn);
  const gSpecs = ensureArray(isRTL ? guide.specializationsAr : guide.specializationsEn);
  const isAvailable = (guide as any).isAvailable === true || (guide as any).IsAvailable === true || (guide as any).status === true;

  // Shared review card renderer
  const ReviewCard = ({ rev, i }: { rev: TouristReview; i: number }) => (
    <div
      className="bg-white p-7 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col gap-4"
      style={{ animation: `fadeInUp .35s ease ${i * 55}ms both` }}
    >
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-full bg-[#2d5016]/10 border border-[#2d5016]/10 flex items-center justify-center shrink-0">
          <User className="w-4 h-4 text-[#2d5016]" />
        </div>
        <p className="font-black text-gray-800 text-sm leading-tight">{rev.userName}</p>
      </div>
      <div className="flex items-center gap-1.5">
        {[1,2,3,4,5].map(s => (
          <Star
            key={s}
            className="w-4 h-4"
            fill={s <= rev.rate ? '#d4af37' : 'none'}
            stroke={s <= rev.rate ? '#d4af37' : '#CBD5E1'}
            strokeWidth={1.5}
          />
        ))}
        <span className="text-xs font-black text-amber-600 ml-1">{rev.rate}/5</span>
      </div>
      <p className="text-gray-500 italic text-sm font-medium leading-relaxed flex-1">
        {rev.reviewText
          ? `"${rev.reviewText}"`
          : <span className="text-gray-300 not-italic">{isRTL ? 'بدون تعليق' : 'No written comment'}</span>
        }
      </p>
    </div>
  );

  return (
    <div className="min-h-screen bg-white relative" dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      <main className="pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

          {/* ── Hero Header ──────────────────────────────────────────────── */}
          <div className="flex flex-col items-center text-center pt-16 mb-12">
            {/* Avatar */}
            <div className="relative mb-6">
              <div className="w-28 h-28 md:w-36 md:h-36 rounded-full p-1 border-2 border-gray-100 shadow-sm bg-white overflow-hidden ring-4 ring-gray-50">
                {guide.profilePhoto ? (
                  <img src={getFullImageUrl(guide.profilePhoto)} alt={gName} className="w-full h-full object-cover rounded-full" />
                ) : (
                  <div className="w-full h-full rounded-full bg-gray-50 flex items-center justify-center">
                    <User className="w-14 h-14 text-gray-200" />
                  </div>
                )}
              </div>
              <div
                className="absolute top-2 right-2 w-5 h-5 rounded-full border-4 border-white shadow-sm"
                style={{ backgroundColor: isAvailable ? '#22c55e' : '#9ca3af' }}
              />
              <div className="absolute bottom-1 left-1 bg-white rounded-full p-1 shadow-md border border-blue-100">
                <BadgeCheck className="w-5 h-5 text-blue-500" />
              </div>
            </div>

            {/* Name */}
            <h1 className="text-2xl md:text-3xl font-black mb-2 text-gray-800" style={{ fontFamily: 'var(--font-serif)' }}>
              {gName}
            </h1>

            {/* Live rating stars — half-star capable, #FFC107 gold, directly under name */}
            {stats.averageRate > 0 && (
              <div className="flex items-center justify-center gap-2 mt-1 mb-1">
                <div className="flex items-center gap-0.5">
                  {[1,2,3,4,5].map(s => {
                    const filled = stats.averageRate >= s;
                    const half   = !filled && stats.averageRate >= s - 0.5;
                    return (
                      <span key={s} className="relative w-4 h-4">
                        <Star className="absolute inset-0 w-4 h-4" fill="#e5e7eb" stroke="#e5e7eb" strokeWidth={1} />
                        {(filled || half) && (
                          <span
                            className="absolute inset-0 overflow-hidden"
                            style={{ width: half ? '50%' : '100%' }}
                          >
                            <Star className="w-4 h-4" fill="#FFC107" stroke="#FFC107" strokeWidth={1} />
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
                <span className="text-sm font-black text-gray-700">{stats.averageRate.toFixed(1)}</span>
                <span className="text-xs text-gray-400 font-bold">
                  ({stats.totalReviews} {isRTL ? 'تقييم' : 'reviews'})
                </span>
              </div>
            )}
          </div>

          {/* ── Tab Bar + Contact Button ──────────────────────────────────── */}
          <div className={`flex flex-col lg:flex-row items-center border-b border-gray-100 mb-12 gap-6 lg:gap-8 w-full ${isRTL ? 'lg:flex-row' : 'lg:flex-row-reverse'}`}>

            {/* Tabs */}
            <div
              className={`flex items-center overflow-x-auto overflow-y-hidden w-full lg:flex-1 no-scrollbar max-w-[100vw] sm:max-w-full ${isRTL ? 'justify-start' : 'justify-end'}`}
              style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
            >
              <style>{`.no-scrollbar::-webkit-scrollbar { display: none; }`}</style>
              {[
                { id: 'profile', label: isRTL ? 'الملف الشخصي' : 'Profile' },
                { id: 'reviews', label: isRTL ? 'التقييمات'    : 'Reviews' },
                { id: 'gallery', label: isRTL ? 'معرض الجولات السابقة' : 'Past Tours' },
                { id: 'offers',  label: isRTL ? 'العروض'       : 'Offers' },
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-6 md:px-8 py-5 text-sm md:text-lg font-black transition-all border-b-4 relative -bottom-[2px] whitespace-nowrap ${
                    activeTab === tab.id
                      ? 'border-[#2d5016] text-[#2d5016]'
                      : 'border-transparent text-gray-400 hover:text-gray-500'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Contact button */}
            <div className="flex items-center gap-4 pb-4">
              <button
                className="px-8 py-3.5 rounded-xl border-2 border-[#d4af37] text-[#d4af37] font-black shadow-md hover:bg-gray-50 transition-all flex items-center gap-2 active:scale-95 text-sm md:text-base whitespace-nowrap"
                onClick={() => startChatWithGuide(guide.guideId.toString())}
              >
                <MessageCircle className="w-4 h-4 md:w-5 md:h-5" />
                {isRTL ? 'تواصل مع المرشد' : 'Contact Guide'}
              </button>
            </div>

          </div>

          {/* ── Tab Content ───────────────────────────────────────────────── */}
          <div className="w-full">

            {/* ① PROFILE TAB — Bio / License / Languages / Specialties ONLY */}
            {activeTab === 'profile' && (
              <div className="animate-in fade-in duration-500">
                <div className="flex flex-col lg:flex-row gap-12">

                  {/* Left: Bio */}
                  <div className="flex-1 order-1 lg:order-1 space-y-10">
                    <div className="space-y-6">
                      <h3 className="text-2xl font-black text-gray-800">{isRTL ? 'نبذة عني' : 'About Me'}</h3>
                      <p className="text-gray-500 leading-relaxed text-lg font-medium whitespace-pre-wrap max-w-3xl" style={{ fontFamily: 'var(--font-sans)' }}>
                        {gBio || (isRTL
                          ? 'مع أكثر من 15 عاماً من الخبرة في إرشاد السياح عبر جبال أبها الرائعة، كونت معرفة عميقة بكل مسار وقدة وجوهرة خفية في هذه المنطقة الساحرة.'
                          : 'With over 15 years of experience guiding tourists through the magnificent mountains of Abha, I have built deep knowledge of every trail, peak, and hidden gem in this enchanting region.')}
                      </p>
                    </div>
                  </div>

                  {/* Right: Info card */}
                  <div className="w-full lg:w-[380px] order-2 lg:order-2">
                    <div className="bg-white border border-gray-100 rounded-[2.5rem] p-10 shadow-sm space-y-12">
                      <div>
                        <h4 className="text-[13px] font-black text-gray-500 uppercase tracking-widest mb-3">{isRTL ? 'الترخيص السياحي' : 'TOURISM LICENSE'}</h4>
                        <p className="text-2xl font-black text-gray-800 tracking-wide">
                          {guide.tourismlicense ? guide.tourismlicense.trim() : '-'}
                        </p>
                      </div>
                      <div>
                        <h4 className="text-[13px] font-black text-gray-500 uppercase tracking-widest mb-4">{isRTL ? 'اللغات' : 'LANGUAGES'}</h4>
                        <div className="flex flex-wrap gap-2">
                          {gLangs.length > 0 ? gLangs.map((lang: string, i: number) => (
                            <span key={i} className="px-5 py-2.5 rounded-xl text-xs font-black bg-gray-50 text-gray-600 border border-gray-100">{lang}</span>
                          )) : (
                            ['العربية', 'الإنجليزية'].map((l, i) => (
                              <span key={i} className="px-5 py-2.5 rounded-xl text-xs font-black bg-gray-50 text-gray-600 border border-gray-100">{l}</span>
                            ))
                          )}
                        </div>
                      </div>
                      <div>
                        <h4 className="text-[13px] font-black text-gray-500 uppercase tracking-widest mb-4">{isRTL ? 'التخصصات' : 'SPECIALTIES'}</h4>
                        <div className="flex flex-wrap gap-2">
                          {gSpecs.length > 0 ? gSpecs.map((spec: string, i: number) => (
                            <span key={i} className="px-5 py-2.5 rounded-xl text-xs font-black bg-gray-50 text-[#2d5016] border border-gray-100">{spec}</span>
                          )) : (
                            ['المشي الجبلي', 'التصوير', 'التاريخ'].map((s, i) => (
                              <span key={i} className="px-5 py-2.5 rounded-xl text-xs font-black bg-gray-50 text-[#2d5016] border border-gray-100">{s}</span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            )}

            {/* ② REVIEWS TAB — comments grid only, no aggregate box */}
            {activeTab === 'reviews' && (
              <div className="space-y-6 animate-in fade-in duration-500">

                {/* Reviews grid */}

                {comments.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border-2 border-dashed border-gray-100 gap-5">
                    <div className="w-16 h-16 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center">
                      <Inbox className="w-8 h-8 text-amber-300" />
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-black text-gray-400">
                        {isRTL ? 'لا توجد تقييمات بعد' : 'No reviews yet'}
                      </p>
                      <p className="text-sm text-gray-400 mt-1">
                        {isRTL ? 'ستظهر هنا تقييمات السياح بعد إتمام رحلاتهم' : 'Tourist reviews will appear here after their trips complete'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {comments.map((rev, i) => <ReviewCard key={i} rev={rev} i={i} />)}
                  </div>
                )}

                <style>{`
                  @keyframes fadeInUp {
                    from { opacity:0; transform:translateY(10px); }
                    to   { opacity:1; transform:translateY(0); }
                  }
                `}</style>

              </div>
            )}

            {/* ③ GALLERY TAB */}
            {activeTab === 'gallery' && (
              <div className="animate-in fade-in duration-500">
                {tourMedia.length === 0 ? (
                  <div className="text-center py-24 bg-white rounded-[3rem] border-2 border-dashed border-gray-100">
                    <Images className="w-12 h-12 text-gray-200 mx-auto mb-3" />
                    <p className="text-xl font-black text-gray-300">{isRTL ? 'لا توجد صور أو فيديوهات بعد' : 'No media yet'}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {tourMedia.map(item => {
                      const src = getFullImageUrl(item.photo);
                      return (
                        <div
                          key={item.id}
                          className="group relative rounded-2xl overflow-hidden shadow-md border border-gray-100 hover:shadow-xl transition-all cursor-pointer"
                          style={{ aspectRatio: '4/3' }}
                          onClick={() => item.mediaType === 'Image' && setLightboxSrc(src)}
                        >
                          {item.mediaType === 'Video' ? (
                            <video src={src} controls className="w-full h-full object-cover" onClick={e => e.stopPropagation()} />
                          ) : (
                            <img src={src} alt={item.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          )}
                          <div className="absolute top-2 right-2">
                            <span className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black text-white ${item.mediaType === 'Video' ? 'bg-purple-600' : 'bg-[#2d5016]'}`}>
                              {item.mediaType === 'Video' ? <Play className="w-2.5 h-2.5" /> : <Images className="w-2.5 h-2.5" />}
                              {item.mediaType === 'Video' ? (isRTL ? 'فيديو' : 'Video') : (isRTL ? 'صورة' : 'Photo')}
                            </span>
                          </div>
                          {item.title && (
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent p-3">
                              <p className="text-white text-xs font-black truncate">{item.title}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ④ OFFERS TAB */}
            {activeTab === 'offers' && (
              <div className="animate-in fade-in duration-500">
                {destinations.length === 0 ? (
                  <div className="text-center py-24 bg-white rounded-[3rem] border-2 border-dashed border-gray-100">
                    <p className="text-2xl font-black text-gray-300">{isRTL ? 'لا توجد عروض حالياً' : 'No offers available'}</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {destinations.map(dest => (
                      <Link
                        key={dest.id}
                        to={`/destination/${dest.id}/${slugify(dest.titleEn || '')}`}
                        className="group bg-white rounded-[2.5rem] overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all"
                      >
                        <div className="relative h-64 overflow-hidden bg-gray-100">
                          {(dest.mainVideo || /\.(mp4|mov|webm)$/i.test(dest.mainPhoto || '')) ? (
                            <video
                              src={getFullImageUrl(dest.mainVideo || dest.mainPhoto)}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                              autoPlay
                              loop
                              muted
                              playsInline
                            />
                          ) : (
                            <img
                              src={getFullImageUrl(dest.mainPhoto)}
                              alt={isRTL ? dest.titleAr : dest.titleEn}
                              className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
                            />
                          )}
                          <div className="absolute top-4 right-4 bg-black/60 backdrop-blur-md px-4 py-2 rounded-2xl text-white font-black text-sm">
                            {dest.price} {isRTL ? 'ر.س' : 'SAR'}
                          </div>
                        </div>
                        <div className="p-8">
                          <div className={`flex items-center gap-2 text-[#2d5016] mb-3 ${isRTL ? 'flex-row-reverse' : ''}`}>
                            <MapPin className="w-4 h-4" />
                            <span className="text-sm font-black">{isRTL ? dest.locationAr : dest.locationEn}</span>
                          </div>
                          <h3 className="text-xl font-black text-gray-800 mb-3">{isRTL ? dest.titleAr : dest.titleEn}</h3>
                          <p className="text-gray-500 text-sm line-clamp-2 leading-relaxed font-medium">
                            {isRTL ? dest.descriptionAr : dest.descriptionEn}
                          </p>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </main>



      <Footer />

      {/* Lightbox */}
      {lightboxSrc && (
        <div
          className="fixed inset-0 bg-black/92 backdrop-blur-md flex items-center justify-center z-[100] p-4"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            className="absolute top-6 right-6 text-white hover:scale-110 transition-transform"
            onClick={() => setLightboxSrc(null)}
          >
            <X className="w-9 h-9" />
          </button>
          <img
            src={lightboxSrc}
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl"
            alt=""
            onClick={e => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}