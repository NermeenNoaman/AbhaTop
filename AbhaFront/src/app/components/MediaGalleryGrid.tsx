import { useState } from 'react';
import { X, Images, Play } from 'lucide-react';
import { getFullImageUrl } from '../services/api';

// ─── Types ────────────────────────────────────────────────────────────────────
export interface MediaGalleryItem {
  id: number;
  photoUrl: string;       // primary field from backend
  fileUrl?: string;       // alias used by destination media endpoint
  title?: string;
  description?: string;
  mediaType?: 0 | 1;      // 0 = Image, 1 = Video (destination endpoint)
}

interface Props {
  items: MediaGalleryItem[];
  isRTL?: boolean;
  headingAr?: string;
  headingEn?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const isVideo = (item: MediaGalleryItem): boolean => {
  if (item.mediaType === 1) return true;
  const url = item.photoUrl || item.fileUrl || '';
  return /\.(mp4|mov|webm|ogg)$/i.test(url);
};

const resolveUrl = (item: MediaGalleryItem): string =>
  getFullImageUrl(item.photoUrl || item.fileUrl || '');

// ─── Component ────────────────────────────────────────────────────────────────
export default function MediaGalleryGrid({
  items,
  isRTL = false,
  headingAr = 'معرض الصور والوسائط',
  headingEn = 'Photo & Video Gallery',
}: Props) {
  const [lightbox, setLightbox] = useState<MediaGalleryItem | null>(null);

  if (!items || items.length === 0) return null;

  return (
    <>
      {/* ── Section ── */}
      <section className="py-14 md:py-20" style={{ backgroundColor: '#faf8f3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Heading */}
          <div className={`flex flex-col items-center justify-center text-center gap-3 mb-10`}>
            <div className="w-12 h-12 rounded-2xl bg-[#d4b26f]/15 flex items-center justify-center shrink-0 shadow-sm">
              <Images className="w-6 h-6 text-[#d4b26f]" />
            </div>
            <h2
              className="text-2xl md:text-3xl font-black"
              style={{ color: '#2d5016', fontFamily: 'var(--font-serif)' }}
            >
              {isRTL ? headingAr : headingEn}
            </h2>
          </div>

          {/* Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => {
              const url = resolveUrl(item);
              const video = isVideo(item);

              return (
                <div
                  key={item.id}
                  onClick={() => !video && setLightbox(item)}
                  className={`group relative overflow-hidden rounded-2xl border-2 border-white shadow-md bg-black ${
                    !video ? 'cursor-pointer' : ''
                  }`}
                  style={{ aspectRatio: '16/9' }}
                >
                  {video ? (
                    /* ── Video card — full native controls ── */
                    <div className="w-full h-full bg-black flex items-center justify-center">
                      <video
                        src={url}
                        controls
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    /* ── Image card ── */
                    <img
                      src={url}
                      alt={item.title || ''}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  )}

                  {/* Caption overlay */}
                  {(item.title || item.description) && (
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-3 pt-4 pb-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      {item.title && (
                        <p className="text-white text-xs font-semibold truncate">{item.title}</p>
                      )}
                      {item.description && (
                        <p className="text-white/70 text-[10px] truncate">{item.description}</p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Lightbox (images only) ── */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] bg-black/92 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          {/* Close button */}
          <button
            className="absolute top-5 right-5 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
            onClick={() => setLightbox(null)}
          >
            <X className="w-6 h-6 text-white" />
          </button>

          {/* Image */}
          <img
            src={resolveUrl(lightbox)}
            alt={lightbox.title || ''}
            className="max-w-[90vw] max-h-[88vh] object-contain rounded-2xl shadow-2xl"
            onClick={e => e.stopPropagation()}
          />

          {/* Caption */}
          {(lightbox.title || lightbox.description) && (
            <div
              className="absolute bottom-6 left-1/2 -translate-x-1/2 text-center max-w-md px-4"
              onClick={e => e.stopPropagation()}
            >
              {lightbox.title && (
                <p className="text-white font-semibold text-base">{lightbox.title}</p>
              )}
              {lightbox.description && (
                <p className="text-white/60 text-sm mt-1">{lightbox.description}</p>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
