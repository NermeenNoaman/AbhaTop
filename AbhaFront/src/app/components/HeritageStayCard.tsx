import { Link } from 'react-router';
import { slugify } from '../utils/slugify';
import { getFullImageUrl } from '../services/api';

interface HeritageStayCardProps {
  stay: {
    id: number | string;
    /** Arabic title */
    titleAr?: string;
    /** English title */
    titleEn?: string;
    /** Generic title (used when only one is available) */
    title?: string;
    /** Arabic location */
    locationAr?: string;
    /** English location */
    locationEn?: string;
    /** Generic location */
    location?: string;
    /** Price per night in SAR */
    pricePerNight?: number;
    price?: number;
    /** Full image URL */
    mainImage?: string;
    image?: string;
  };
  /** If true renders Arabic text (default true) */
  isRTL?: boolean;
}

export default function HeritageStayCard({ stay, isRTL = true }: HeritageStayCardProps) {
  const title    = isRTL ? (stay.titleAr    || stay.title    || 'شاليه فاخر بإطلالة على جبل') : (stay.titleEn    || stay.title    || 'Luxury Mountain Chalet');
  const location = isRTL ? (stay.locationAr || stay.location || 'السودة، أبها')               : (stay.locationEn || stay.location || 'Al-Soudah, Abha');
  const price    = stay.pricePerNight ?? stay.price ?? 650;
  const image    = stay.mainImage || stay.image || '/placeholder-stay.jpg';

  return (
    <Link
      to={`/heritage-stay/${stay.id}/${slugify(stay.titleEn || stay.title || '')}`}
      className="block w-full bg-white rounded-2xl overflow-hidden shadow-sm border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
    >
      {/* ── 1. Image ── */}
      <div className="w-full h-[380px] md:h-[440px] relative overflow-hidden">
        <img
          src={getFullImageUrl(image)}
          alt={title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {/* subtle bottom-fade for visual depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
      </div>

      {/* ── 2. Card Body (RTL) ── */}
      <div className="p-5 flex flex-col gap-2" dir="rtl">

        {/* a. Title */}
        <h3
          className="text-xl font-bold text-[#2d5016] leading-snug"
          style={{ fontFamily: 'var(--font-serif)' }}
        >
          {title}
        </h3>

        {/* b. Location */}
        <div className="flex items-center gap-1.5 text-gray-500 text-sm font-medium">
          {/* inline SVG so no extra import needed */}
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-4 h-4 shrink-0 text-gray-400"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          <span>{location}</span>
        </div>

        {/* c. Price per night */}
        <div className="mt-1 flex items-baseline gap-1">
          <span
            className="text-2xl font-bold text-[#d4af37]"
            style={{ fontFamily: 'var(--font-sans)' }}
          >
            {price.toLocaleString('ar-SA')}
          </span>
          <span className="text-sm font-semibold text-gray-400">
            ر.س / ليلة
          </span>
        </div>

      </div>
    </Link>
  );
}
