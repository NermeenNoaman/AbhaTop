import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';
import { dashboardService } from '../../services/dashboardService';
import api from '../../services/api';
import {
  Star, MessageSquare, Loader2, AlertCircle,
  RefreshCw, Inbox, Award, Calendar, TrendingUp,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────

interface GuideReviewDto {
  id: number;
  rate: number;       // Destination rating (1–5)
  guideRate: number;  // Guide-specific star rating (1–5)
  reviewText: string; // Tourist's written feedback
  createdAt: string;  // ISO date string
}

interface ReviewsEnvelope {
  averageRate: number;
  totalReviews: number;
  data: GuideReviewDto[];
}

// ─── Star Renderer ────────────────────────────────────────────────────────────

function StarRow({ rating, size = 'md' }: { rating: number; size?: 'sm' | 'md' | 'lg' }) {
  const sz = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`${sz} transition-colors`}
          fill={i <= rating ? '#FFD700' : 'none'}
          stroke={i <= rating ? '#FFD700' : '#CBD5E1'}
          strokeWidth={1.5}
        />
      ))}
    </div>
  );
}

// ─── Review Card ──────────────────────────────────────────────────────────────

function ReviewCard({ review, idx, isRTL }: { review: GuideReviewDto; idx: number; isRTL: boolean }) {
  const formattedDate = (() => {
    try {
      return new Date(review.createdAt).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
      });
    } catch {
      return review.createdAt;
    }
  })();

  return (
    <div
      className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md
        transition-all duration-300 overflow-hidden group"
      style={{ animationDelay: `${idx * 60}ms`, animation: 'fadeInUp .35s ease both' }}
    >
      {/* Top accent bar — colour-coded by guideRate */}
      <div
        className="h-1.5 w-full"
        style={{
          background: review.guideRate >= 4
            ? 'linear-gradient(90deg,#16a34a,#4ade80)'
            : review.guideRate >= 3
              ? 'linear-gradient(90deg,#d97706,#fbbf24)'
              : 'linear-gradient(90deg,#dc2626,#f87171)',
        }}
      />

      <div className="p-5 space-y-4">
        {/* Guide Rating (the star score tourists gave the guide) */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
              <Award className="w-4 h-4 text-amber-500" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-gray-400">
                {isRTL ? 'تقييم المرشد' : 'Guide Rating'}
              </p>
              {review.guideRate > 0
                ? <StarRow rating={review.guideRate} size="sm" />
                : <span className="text-xs text-gray-400 italic">
                    {isRTL ? 'لم يُقيَّم المرشد' : 'Guide not rated'}
                  </span>
              }
            </div>
          </div>

          {/* Destination rating badge */}
          <div className="flex items-center gap-1 bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-full">
            <Star className="w-3 h-3 fill-slate-400 text-slate-400" />
            <span className="text-[10px] font-bold text-slate-500">
              {isRTL ? 'الوجهة:' : 'Dest:'} {review.rate}/5
            </span>
          </div>
        </div>

        {/* Review text */}
        <div className="bg-slate-50 rounded-2xl px-4 py-3 border border-slate-100 min-h-[56px]">
          {review.reviewText
            ? (
              <p className="text-sm text-gray-700 leading-relaxed italic">
                "{review.reviewText}"
              </p>
            ) : (
              <p className="text-xs text-gray-400 italic">
                {isRTL ? 'لا يوجد تعليق نصي' : 'No written comment'}
              </p>
            )
          }
        </div>

        {/* Date footer */}
        <div className="flex items-center gap-1.5 text-gray-400">
          <Calendar className="w-3.5 h-3.5 shrink-0" />
          <span className="text-[10px] font-bold">{formattedDate}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Summary Header ───────────────────────────────────────────────────────────

function ReviewsSummary({
  averageRate, totalReviews, averageGuideRate, isRTL,
}: {
  averageRate: number;
  totalReviews: number;
  averageGuideRate: number;
  isRTL: boolean;
}) {
  return (
    <div
      className="rounded-3xl text-white p-6 flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden shadow-xl"
      style={{ background: 'linear-gradient(135deg,#0f172a 0%,#1e293b 60%,#020617 100%)' }}
    >
      {/* Background decoration */}
      <div className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/5 pointer-events-none" />
      <div className="absolute -bottom-8 -right-8 w-32 h-32 rounded-full bg-[#d4af37]/10 pointer-events-none" />

      {/* Big guide rate */}
      <div className="relative shrink-0 flex flex-col items-center gap-2 bg-white/10 rounded-2xl px-8 py-5 border border-white/10">
        <p className="text-[10px] font-bold text-[#e6c885] uppercase tracking-widest">
          {isRTL ? 'متوسط تقييم المرشد' : 'Avg Guide Rating'}
        </p>
        <h2 className="text-5xl font-black text-amber-400 leading-none">
          {averageGuideRate > 0 ? averageGuideRate.toFixed(1) : '—'}
        </h2>
        <StarRow rating={Math.round(averageGuideRate)} size="md" />
      </div>

      {/* Stats */}
      <div className="relative grid grid-cols-2 gap-4 flex-1 text-center sm:text-start">
        <div>
          <p className="text-[10px] font-bold text-[#e6c885] uppercase tracking-widest">
            {isRTL ? 'متوسط تقييم الوجهة' : 'Avg Destination Rating'}
          </p>
          <p className="text-2xl font-black text-white mt-1">
            {averageRate > 0 ? averageRate.toFixed(1) : '—'}
            <span className="text-sm text-[#e6c885] font-bold"> /5</span>
          </p>
        </div>
        <div>
          <p className="text-[10px] font-bold text-[#e6c885] uppercase tracking-widest">
            {isRTL ? 'إجمالي التقييمات' : 'Total Reviews'}
          </p>
          <p className="text-2xl font-black text-white mt-1">{totalReviews}</p>
        </div>
        <div className="col-span-2">
          <div className="flex items-center gap-2 bg-white/10 rounded-xl px-3 py-2 border border-white/10">
            <TrendingUp className="w-4 h-4 text-amber-400 shrink-0" />
            <p className="text-xs font-bold text-[#f5e6c8]">
              {isRTL
                ? 'تقييماتك تساعد السياح الجدد على اختيار أفضل تجربة سياحية'
                : 'Your reviews help new tourists choose the best experience'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function GuideReviews() {
  const { isRTL, language } = useLanguage();

  // Fetch the guide's destination IDs from the dashboard to know which to query
  const [destinationId, setDestinationId] = useState<number | null>(null);
  const [reviews,       setReviews]       = useState<GuideReviewDto[]>([]);
  const [averageRate,   setAverageRate]   = useState(0);
  const [totalReviews,  setTotalReviews]  = useState(0);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | null>(null);

  // Compute average guideRate from loaded reviews
  const averageGuideRate = reviews.length > 0
    ? reviews.filter(r => r.guideRate > 0).reduce((acc, r) => acc + r.guideRate, 0) /
      (reviews.filter(r => r.guideRate > 0).length || 1)
    : 0;

  // ── Step 1: get destination ID from guide dashboard ─────────────────────────
  useEffect(() => {
    const fetchDestId = async () => {
      try {
        const dash = await dashboardService.getTourGuideDashboard();
        // Use the first upcoming or recently booked destination ID
        const firstTrip = dash.upcomingTripsList?.[0];
        if (firstTrip?.entityId && firstTrip.entityType === 'Destination') {
          setDestinationId(firstTrip.entityId);
        } else {
          // No destination found — show empty state immediately
          setLoading(false);
        }
      } catch (err) {
        console.error('❌ [GUIDE REVIEWS] Failed to load dashboard for destinationId:', err);
        setError(isRTL ? 'تعذّر تحميل بيانات المرشد.' : 'Failed to load guide data.');
        setLoading(false);
      }
    };
    fetchDestId();
  }, [isRTL]);

  // ── Step 2: fetch reviews once we have a destinationId ──────────────────────
  const fetchGuideReviews = async (destId: number) => {
    setLoading(true);
    setError(null);
    try {
      console.log('🎯 [GUIDE REVIEWS] Fetching reviews for destination:', destId);
      const response = await api.get<ReviewsEnvelope>(`/Reviews/destination/${destId}`);

      if (response.data && response.data.data) {
        setReviews(response.data.data);
        setAverageRate(response.data.averageRate ?? 0);
        setTotalReviews(response.data.totalReviews ?? response.data.data.length);
        console.log('✅ [GUIDE REVIEWS] Loaded', response.data.data.length, 'reviews');
      }
    } catch (err: any) {
      console.error('❌ [GUIDE REVIEWS] Failed to load reviews:', err);
      setError(isRTL ? 'تعذّر تحميل التقييمات. يرجى المحاولة مجدداً.' : 'Failed to load reviews. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (destinationId !== null) fetchGuideReviews(destinationId);
  }, [destinationId]);

  // ── Render ──────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-8" dir={isRTL ? 'rtl' : 'ltr'}>

      {/* Page header */}
      <div>
        <h1 className="text-3xl font-black text-gray-900 leading-tight" style={{ fontFamily: 'var(--font-serif)' }}>
          {isRTL ? 'تقييمات وآراء السياح' : 'Tourist Reviews & Ratings'}
          <span className="mr-2">🌟</span>
        </h1>
        <p className="text-gray-500 mt-1 text-sm">
          {isRTL
            ? 'جميع التقييمات التي منحها السياح لك بعد اكتمال رحلاتهم'
            : 'All ratings tourists submitted for you after completing their trips'}
        </p>
      </div>

      {/* Summary */}
      {!loading && !error && reviews.length > 0 && (
        <ReviewsSummary
          averageRate={averageRate}
          totalReviews={totalReviews}
          averageGuideRate={averageGuideRate}
          isRTL={isRTL}
        />
      )}

      {/* Main content area */}
      {loading ? (
        /* Loading skeleton */
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="bg-white rounded-3xl border border-slate-100 p-5 animate-pulse space-y-4">
              <div className="h-1.5 bg-slate-200 rounded w-full" />
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-slate-200 rounded-xl" />
                <div className="h-3 bg-slate-200 rounded w-24" />
              </div>
              <div className="h-16 bg-slate-100 rounded-2xl" />
              <div className="h-3 bg-slate-200 rounded w-28" />
            </div>
          ))}
          <div className="flex items-center justify-center gap-2 py-4 text-gray-400 text-sm">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>{isRTL ? 'جاري تحميل التقييمات...' : 'Loading reviews...'}</span>
          </div>
        </div>

      ) : error ? (
        /* Error state */
        <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border border-red-100 shadow-sm gap-4">
          <div className="w-16 h-16 rounded-full bg-red-50 border border-red-100 flex items-center justify-center">
            <AlertCircle className="w-8 h-8 text-red-500" />
          </div>
          <div className="text-center">
            <h3 className="text-base font-black text-gray-800">{error}</h3>
            <p className="text-sm text-gray-400 mt-1">
              {isRTL ? 'يرجى التحقق من اتصالك والمحاولة مجدداً' : 'Check your connection and try again'}
            </p>
          </div>
          {destinationId && (
            <button
              onClick={() => fetchGuideReviews(destinationId)}
              className="flex items-center gap-2 px-5 py-2.5 bg-[#1e293b] text-white font-bold rounded-xl
                shadow-md hover:brightness-110 active:scale-95 transition-all text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              {isRTL ? 'إعادة المحاولة' : 'Retry'}
            </button>
          )}
        </div>

      ) : reviews.length === 0 ? (
        /* Empty state */
        <div className="flex flex-col items-center justify-center py-24 bg-white rounded-3xl border-2 border-dashed border-slate-200 gap-5">
          <div className="w-20 h-20 rounded-full bg-amber-50 border border-amber-100 flex items-center justify-center">
            <Inbox className="w-10 h-10 text-amber-300" />
          </div>
          <div className="text-center">
            <p className="text-lg font-black text-gray-500">
              {isRTL ? 'لا توجد تقييمات مسجلة بعد' : 'No reviews yet'}
            </p>
            <p className="text-sm text-gray-400 mt-1 max-w-xs mx-auto">
              {isRTL
                ? 'ستظهر هنا تقييمات السياح بعد إتمام رحلاتهم معك'
                : 'Tourist reviews will appear here after they complete trips with you'}
            </p>
          </div>
        </div>

      ) : (
        /* Reviews grid */
        <div>
          {/* Table view (desktop) */}
          <div className="hidden md:block bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50 flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-[#1e293b]" />
              <h2 className="font-black text-gray-900 text-base">
                {isRTL ? `${reviews.length} تقييم مسجل` : `${reviews.length} Recorded Reviews`}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-50 text-right">
                <thead className="bg-slate-50/70">
                  <tr>
                    <th className="px-6 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {isRTL ? 'التاريخ' : 'Date'}
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {isRTL ? 'تقييم المرشد ⭐' : 'Guide Rating ⭐'}
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {isRTL ? 'تقييم الوجهة' : 'Dest. Rating'}
                    </th>
                    <th className="px-6 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">
                      {isRTL ? 'تعليق السائح' : 'Tourist Comment'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 bg-white">
                  {reviews.map((review) => {
                    const date = (() => {
                      try {
                        return new Date(review.createdAt).toLocaleDateString(
                          isRTL ? 'ar-EG' : 'en-US',
                          { year: 'numeric', month: 'short', day: 'numeric' }
                        );
                      } catch { return review.createdAt; }
                    })();

                    return (
                      <tr key={review.id} className="hover:bg-slate-50/60 transition-colors">
                        {/* Date */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5 text-gray-500">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="text-sm font-bold">{date}</span>
                          </div>
                        </td>

                        {/* Guide Rating stars */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          {review.guideRate > 0
                            ? (
                              <div className="flex items-center gap-2">
                                <StarRow rating={review.guideRate} size="sm" />
                                <span className="text-xs font-black text-amber-600">
                                  {review.guideRate}/5
                                </span>
                              </div>
                            ) : (
                              <span className="text-xs text-gray-400 italic">
                                {isRTL ? 'لم يُقيَّم المرشد' : 'Not rated'}
                              </span>
                            )
                          }
                        </td>

                        {/* Destination Rating */}
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <Star className="w-3.5 h-3.5 fill-slate-400 text-slate-400 shrink-0" />
                            <span className="text-sm font-bold text-slate-600">{review.rate}/5</span>
                          </div>
                        </td>

                        {/* Review text */}
                        <td className="px-6 py-4 text-sm text-gray-700 max-w-sm break-words leading-relaxed">
                          {review.reviewText
                            ? <span className="italic">"{review.reviewText}"</span>
                            : <span className="text-gray-400 italic">
                                {isRTL ? 'بدون تعليق نصي' : 'No written comment'}
                              </span>
                          }
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card grid (mobile) */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {reviews.map((review, idx) => (
              <ReviewCard key={review.id} review={review} idx={idx} isRTL={isRTL} />
            ))}
          </div>
        </div>
      )}

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
