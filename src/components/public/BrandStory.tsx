import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import type { FeaturedProduct } from '../../types';
import { SafeImage } from './SafeImage';

export function BrandStory({
  featuredProducts,
}: {
  featuredProducts: FeaturedProduct[];
}) {
  const shouldReduceMotion = useReducedMotion();
  const featured = featuredProducts.slice(0, 3);

  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [featuredPaused, setFeaturedPaused] = useState(false);

  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    setFeaturedIndex(0);
  }, [featured.length]);

  useEffect(() => {
    if (featured.length <= 1 || featuredPaused) return;
    const timer = window.setInterval(() => {
      setFeaturedIndex((prev) => (prev + 1) % featured.length);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [featured.length, featuredPaused]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectForQuote = (categoryName: string) => {
    window.dispatchEvent(new CustomEvent('lvd:select-celebration', { detail: categoryName }));
    document.getElementById('cotizaciones')?.scrollIntoView({ behavior: 'smooth' });
  };

  const activeFeatured = featured[featuredIndex];

  if (featured.length === 0 || !activeFeatured) {
    return null;
  }

  return (
    <section
      id="destacados"
      className="py-14 md:py-18 px-6 bg-brand-wash-reverse border-y border-[#C59B5F]/20"
    >
      <div className="max-w-7xl mx-auto">
        {/* Carrusel compacto de exactamente hasta 3 Creaciones Destacadas */}
        {featured.length > 0 && activeFeatured && (
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-5">
              <div>
                <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-[#C59B5F]">
                  Selección Editorial
                </p>
                <h2 className="font-serif text-2xl md:text-3xl mt-1 text-[#3D241C]">
                  Creaciones Destacadas
                </h2>
              </div>

              {featured.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setFeaturedIndex((prev) => (prev - 1 + featured.length) % featured.length)
                    }
                    className="p-2 rounded-lg bg-[#FDFBFA] border border-[#C59B5F]/30 text-[#3D241C] hover:bg-white transition-colors cursor-pointer"
                    aria-label="Creación destacada anterior"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs text-[#6D5851] tabular-nums px-1">
                    {featuredIndex + 1} / {featured.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFeaturedIndex((prev) => (prev + 1) % featured.length)}
                    className="p-2 rounded-lg bg-[#FDFBFA] border border-[#C59B5F]/30 text-[#3D241C] hover:bg-white transition-colors cursor-pointer"
                    aria-label="Siguiente creación destacada"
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
                  transition={{ duration: shouldReduceMotion ? 0.15 : 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="grid md:grid-cols-12 items-stretch"
                >
                  <div className="md:col-span-5 relative bg-[#F6F0EE] h-52 md:h-64">
                    <SafeImage
                      src={activeFeatured.images[0]?.url}
                      alt={activeFeatured.name}
                      className="w-full h-full object-cover"
                      fallbackTitle={activeFeatured.name}
                      fallbackSubtitle="Fotografía real pendiente"
                    />
                    {activeFeatured.images[0]?.url && (
                      <button
                        type="button"
                        onClick={() =>
                          setLightbox({
                            url: activeFeatured.images[0].url,
                            title: activeFeatured.name,
                          })
                        }
                        className="absolute bottom-2.5 right-2.5 p-2 rounded-lg bg-[#FDFBFA]/90 text-[#3D241C] border border-[#C59B5F]/30 hover:bg-white transition-colors cursor-pointer"
                        aria-label={`Ampliar ${activeFeatured.name}`}
                      >
                        <ZoomIn className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="md:col-span-7 p-6 md:p-8 flex flex-col justify-center">
                    <p className="text-[11px] uppercase tracking-[0.18em] text-[#6D5851]">
                      {activeFeatured.categoryName}
                    </p>
                    <h3 className="font-serif text-2xl md:text-3xl mt-1.5 text-[#3D241C]">
                      {activeFeatured.name}
                    </h3>
                    <p className="mt-2.5 text-sm text-[#6D5851] line-clamp-3 leading-relaxed">
                      {activeFeatured.description}
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => selectForQuote(activeFeatured.categoryName)}
                        className="btn-brand-duo py-2.5 px-5 rounded-lg border border-[#C59B5F]/35 text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Solicitar cotización
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          document.getElementById('catalogos')?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="py-2.5 px-4 text-xs font-medium text-[#6D5851] hover:text-[#3D241C] underline underline-offset-4 cursor-pointer whitespace-nowrap"
                      >
                        Ver todo el catálogo
                      </button>
                    </div>
                  </div>
                </motion.article>
              </AnimatePresence>
            </div>

            {featured.length > 1 && (
              <div className="mt-3 grid grid-cols-3 gap-2.5">
                {featured.map((item, idx) => {
                  const active = idx === featuredIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setFeaturedIndex(idx)}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FDFBFA] border-[#C59B5F] ring-1 ring-[#1DB5ED]/35'
                          : 'bg-[#FDFBFA]/60 border-[#C59B5F]/20 hover:bg-[#FDFBFA]'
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
                      <span className="text-xs font-medium text-[#3D241C] truncate">
                        {item.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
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
              src={lightbox.url}
              alt={lightbox.title}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
            <p className="text-center text-white font-serif text-xl mt-3">{lightbox.title}</p>
          </div>
        </div>
      )}
    </section>
  );
}
