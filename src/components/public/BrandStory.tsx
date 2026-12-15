import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { FeaturedProduct } from '../../types';
import { SafeImage } from './SafeImage';

export function BrandStory({
  featuredProducts,
  onSelectQuote,
  onExploreCatalog,
}: {
  featuredProducts: FeaturedProduct[];
  onSelectQuote: (categoryName: string, productName: string) => void;
  onExploreCatalog: () => void;
}) {
  const shouldReduceMotion = useReducedMotion();
  const featured = featuredProducts.slice(0, 8);

  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [featuredPaused, setFeaturedPaused] = useState(false);
  const [lightbox, setLightbox] = useState<{
    images: string[];
    idx: number;
    title: string;
  } | null>(null);

  useEffect(() => {
    setFeaturedIndex(0);
  }, [featured.length]);

  useEffect(() => {
    if (featured.length <= 1 || featuredPaused) return;
    const timer = window.setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % featured.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [featured.length, featuredPaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (!lightbox) return;
      if (e.key === 'ArrowRight' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, idx: (prev.idx + 1) % prev.images.length } : null
        );
      }
      if (e.key === 'ArrowLeft' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev
            ? { ...prev, idx: (prev.idx - 1 + prev.images.length) % prev.images.length }
            : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const selectForQuote = (categoryName: string, productName: string) => {
    onSelectQuote(categoryName, productName);
  };

  const activeFeatured = featured[featuredIndex];

  if (featured.length === 0 || !activeFeatured) {
    return null;
  }

  const activeImages = activeFeatured.images.map((img) => img.url).filter(Boolean);

  return (
    <section
      id="destacados"
      className="py-14 md:py-20 px-4 sm:px-6 bg-brand-wash-reverse border-y border-[#C59B5F]/20"
    >
      <div className="max-w-7xl mx-auto">
        <div className="max-w-5xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#845D24]">
                Nuestros destacados
              </p>
              <h2 className="font-serif text-3xl md:text-4xl mt-1 text-[#3D241C]">
                Creaciones Destacadas
              </h2>
            </div>

            {featured.length > 1 && (
              <div className="flex items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() =>
                    setFeaturedIndex((prev) => (prev - 1 + featured.length) % featured.length)
                  }
                  className="min-h-[44px] min-w-[44px] p-2 rounded-lg bg-[#FDFBFA] border border-[#C59B5F]/35 text-[#3D241C] hover:bg-white transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Producto destacado anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-[#59463F] tabular-nums px-2">
                  {featuredIndex + 1} / {featured.length}
                </span>
                <button
                  type="button"
                  onClick={() => setFeaturedIndex((prev) => (prev + 1) % featured.length)}
                  className="min-h-[44px] min-w-[44px] p-2 rounded-lg bg-[#FDFBFA] border border-[#C59B5F]/35 text-[#3D241C] hover:bg-white transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Siguiente producto destacado"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          <div
            className="bg-[#FDFBFA] rounded-2xl border border-[#C59B5F]/25 overflow-hidden shadow-sm"
            onMouseEnter={() => setFeaturedPaused(true)}
            onMouseLeave={() => setFeaturedPaused(false)}
            onFocus={() => setFeaturedPaused(true)}
            onBlur={() => setFeaturedPaused(false)}
          >
            <AnimatePresence mode="wait">
              <motion.article
                key={activeFeatured.id}
                initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: 14 }}
                animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, x: -14 }}
                transition={{
                  duration: shouldReduceMotion ? 0.15 : 0.32,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="grid md:grid-cols-12 items-stretch md:min-h-[360px]"
              >
                <div className="md:col-span-5 relative bg-[#F6F0EE] h-72 sm:h-80 md:h-auto">
                  <SafeImage
                    src={activeImages[0]}
                    alt={`${activeFeatured.name} (${activeFeatured.categoryName})`}
                    loading="lazy"
                    className="w-full h-full object-cover md:absolute md:inset-0"
                    fallbackTitle={activeFeatured.name}
                    fallbackSubtitle="Fotografía real pendiente"
                  />
                  {activeImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({
                          images: activeImages,
                          idx: 0,
                          title: activeFeatured.name,
                        })
                      }
                      className="absolute bottom-3 right-3 min-h-[44px] min-w-[44px] p-2.5 rounded-lg bg-[#FDFBFA]/95 text-[#3D241C] border border-[#C59B5F]/35 hover:bg-white transition-colors flex items-center justify-center cursor-pointer"
                      aria-label={`Ampliar ${activeFeatured.name}`}
                    >
                      <ZoomIn className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="md:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#845D24]">
                    {activeFeatured.categoryName}
                  </p>
                  <h3 className="font-serif text-2xl sm:text-3xl md:text-4xl mt-1.5 text-[#3D241C]">
                    {activeFeatured.name}
                  </h3>
                  <p className="mt-3 text-sm md:text-base text-[#59463F] leading-relaxed">
                    {activeFeatured.description}
                  </p>
                  <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        selectForQuote(activeFeatured.categoryName, activeFeatured.name)
                      }
                      className="btn-brand-sky py-3 px-6 min-h-[44px] rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer text-center"
                    >
                      Solicitar cotización
                    </button>
                    <button
                      type="button"
                      onClick={onExploreCatalog}
                      className="py-2.5 px-4 min-h-[44px] text-xs font-medium text-[#59463F] hover:text-[#3D241C] underline underline-offset-4 cursor-pointer whitespace-nowrap text-center"
                    >
                      Ver todo el catálogo
                    </button>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>

          {featured.length > 1 && (
            <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {featured.map((item, idx) => {
                const active = idx === featuredIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setFeaturedIndex(idx)}
                    className={`flex items-center gap-2.5 p-2 min-h-[54px] rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FDFBFA] border-[#845D24] ring-1 ring-[#1DB5ED]/35 shadow-sm'
                        : 'bg-[#FDFBFA]/75 border-[#C59B5F]/25 hover:bg-[#FDFBFA]'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F6F0EE] shrink-0">
                      <SafeImage
                        src={item.images[0]?.url}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        compact
                      />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-xs font-medium text-[#3D241C] truncate">
                        {item.name}
                      </span>
                      <span className="block text-[11px] text-[#59463F] truncate">
                        {item.categoryName}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute -top-11 right-0 text-white hover:text-[#A8E2F7] p-2 cursor-pointer"
              aria-label="Cerrar imagen"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightbox.images[lightbox.idx]}
              alt={lightbox.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="max-h-[78vh] w-auto rounded-xl object-contain"
            />
            {lightbox.images.length > 1 && (
              <div className="flex items-center justify-center gap-4 mt-3">
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? { ...prev, idx: (prev.idx - 1 + prev.images.length) % prev.images.length }
                        : null
                    )
                  }
                  className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-xs text-white tabular-nums">
                  {lightbox.idx + 1} / {lightbox.images.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev ? { ...prev, idx: (prev.idx + 1) % prev.images.length } : null
                    )
                  }
                  className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                  aria-label="Siguiente foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
            <p className="text-center text-white font-serif text-xl mt-2">{lightbox.title}</p>
          </div>
        </div>
      )}
    </section>
  );
}
