import { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import type { SiteSettings } from '../../types';
import { SafeImage } from './SafeImage';

export function WeeklyPromoSection({ settings }: { settings: SiteSettings | null }) {
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (settings && settings.promoActive === false) {
    return null;
  }

  const promoTitle =
    settings?.promoTitle || 'Edición especial de temporada para tu celebración';
  const promoKicker = settings?.promoKicker || 'Promoción de la Semana';
  const promoSubtitle =
    settings?.promoSubtitle ||
    'Reserva tu pastel personalizado esta semana y recibe un detalle especial en la decoración artesanal de tu evento.';
  const promoHighlight = settings?.promoHighlight;
  const promoImageUrl = settings?.promoImageUrl;

  const requestPromoQuote = () => {
    window.dispatchEvent(
      new CustomEvent('lvd:select-promo', {
        detail: `Promoción de la semana: ${promoTitle}`,
      })
    );
    document.getElementById('cotizaciones')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="promocion" className="py-14 md:py-20 px-6 bg-[#FDFBFA]">
      <div className="max-w-7xl mx-auto">
        <div className="bg-promo-wash rounded-2xl border border-[#C59B5F]/30 overflow-hidden shadow-sm">
          <div className="grid lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative bg-[#F6F0EE] aspect-[4/3] lg:aspect-auto lg:min-h-[420px]">
              <SafeImage
                src={promoImageUrl}
                alt={promoTitle}
                className="w-full h-full object-cover"
                fallbackTitle={promoKicker}
                fallbackSubtitle="Fotografía personalizable desde el panel administrativo"
              />
              {promoImageUrl && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-4 right-4 p-2.5 rounded-lg bg-[#FDFBFA]/90 text-[#3D241C] border border-[#C59B5F]/30 hover:bg-white transition-colors cursor-pointer"
                  aria-label="Ampliar fotografía de la promoción"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="lg:col-span-6 p-8 md:p-12 lg:p-14 flex flex-col justify-center space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium tracking-[0.2em] uppercase text-[#6D5851]">
                <span className="text-[#3D241C]">{promoKicker}</span>
                {promoHighlight && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{promoHighlight}</span>
                  </>
                )}
              </div>

              <h2 className="font-serif text-3xl md:text-4xl lg:text-5xl leading-[1.1] font-normal text-[#3D241C] text-balance">
                {promoTitle}
              </h2>

              <p className="text-sm md:text-base text-[#6D5851] leading-relaxed max-w-xl">
                {promoSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={requestPromoQuote}
                  className="btn-brand-sky px-7 py-3.5 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Solicitar esta promoción
                </button>
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById('catalogos')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="btn-brand-rose px-6 py-3.5 rounded-lg border border-[#EC6BA9]/35 text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explorar catálogos
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {lightboxOpen && promoImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              className="absolute -top-11 right-0 text-white hover:text-[#A8E2F7] p-2 cursor-pointer"
              aria-label="Cerrar imagen"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={promoImageUrl}
              alt={promoTitle}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
            <p className="text-center text-white font-serif text-xl mt-3">{promoTitle}</p>
          </div>
        </div>
      )}
    </section>
  );
}
