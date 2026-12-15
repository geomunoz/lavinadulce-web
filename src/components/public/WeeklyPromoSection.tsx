import { useEffect, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, X, ZoomIn } from 'lucide-react';
import type { PromotionItem, SiteSettings } from '../../types';
import { SafeImage } from './SafeImage';

function formatLongDate(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('es-EC', { day: 'numeric', month: 'long', year: 'numeric' });
}

function normalizePromoCopy(text?: string | null): string {
  if (!text) return '';
  const trimmed = text.trim();
  const letters = trimmed.replace(/[^a-zA-ZáéíóúÁÉÍÓÚñÑ]/g, '');
  if (letters.length > 16) {
    const upperCount = (letters.match(/[A-ZÁÉÍÓÚÑ]/g) ?? []).length;
    if (upperCount / letters.length > 0.72) {
      const lower = trimmed.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    }
  }
  return trimmed;
}

export function WeeklyPromoSection({
  promotions,
  settings,
  onRequestPromo,
  onExploreCatalog,
}: {
  promotions: PromotionItem[];
  settings: SiteSettings | null;
  onRequestPromo: (promoTheme: string) => void;
  onExploreCatalog: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
  }, [promotions.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  if (!promotions || promotions.length === 0) {
    return null;
  }

  const current = promotions[activeIndex % promotions.length] ?? promotions[0];
  const promoTitle = normalizePromoCopy(current.title);
  const promoKicker = current.kicker || 'Promoción de la Semana';
  const promoSubtitle = normalizePromoCopy(current.subtitle);
  const rawHighlight = current.highlight?.trim();
  const endsFormatted = formatLongDate(current.endsAt);
  const promoHighlight =
    rawHighlight && /reservando durante esta semana/i.test(rawHighlight)
      ? endsFormatted
        ? `Válido hasta el ${endsFormatted}`
        : null
      : normalizePromoCopy(rawHighlight);
  const promoImageUrl = current.imageUrl || settings?.promoImageUrl || null;
  const ctaLabel = current.ctaLabel || 'Solicitar esta promoción';
  const secondaryCtaLabel = current.secondaryCtaLabel;

  const requestPromoQuote = () => {
    onRequestPromo(`Promoción: ${promoTitle}`);
  };

  const prev = () => setActiveIndex((i) => (i - 1 + promotions.length) % promotions.length);
  const next = () => setActiveIndex((i) => (i + 1) % promotions.length);

  return (
    <section id="promocion" className="py-12 md:py-20 px-4 sm:px-6 bg-[#FDFBFA]">
      <div className="max-w-7xl mx-auto space-y-5">
        {promotions.length > 1 && (
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#59463F] tabular-nums">
              Promociones vigentes · {activeIndex + 1} de {promotions.length}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={prev}
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C59B5F]/35 bg-white text-[#3D241C] hover:bg-[#F6F0EE] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Promoción anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={next}
                className="min-h-[44px] min-w-[44px] rounded-lg border border-[#C59B5F]/35 bg-white text-[#3D241C] hover:bg-[#F6F0EE] flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Siguiente promoción"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="bg-promo-wash rounded-2xl border border-[#C59B5F]/30 overflow-hidden shadow-sm">
          <div className="grid lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-6 relative bg-[#F6F0EE] aspect-[4/3] lg:aspect-auto lg:min-h-[420px]">
              <SafeImage
                src={promoImageUrl}
                alt={`Promoción: ${promoTitle}`}
                className="w-full h-full object-cover"
                fallbackTitle={promoKicker}
                fallbackSubtitle="Fotografía personalizable desde el panel administrativo"
              />
              {promoImageUrl && (
                <button
                  type="button"
                  onClick={() => setLightboxOpen(true)}
                  className="absolute bottom-4 right-4 min-h-[44px] min-w-[44px] p-2.5 rounded-lg bg-[#FDFBFA]/95 text-[#3D241C] border border-[#C59B5F]/30 hover:bg-white transition-colors flex items-center justify-center cursor-pointer"
                  aria-label="Ampliar fotografía de la promoción"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="lg:col-span-6 p-6 sm:p-8 md:p-12 lg:p-14 flex flex-col justify-center space-y-5">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold tracking-[0.16em] uppercase text-[#59463F]">
                <span className="text-[#845D24]">{promoKicker}</span>
                {promoHighlight && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="normal-case tracking-normal font-medium text-[#3D241C]">
                      {promoHighlight}
                    </span>
                  </>
                )}
              </div>

              <h2 className="font-serif text-3xl md:text-4xl lg:text-[2.65rem] leading-[1.12] font-normal text-[#3D241C] text-balance">
                {promoTitle}
              </h2>

              <p className="text-sm md:text-base text-[#59463F] leading-relaxed max-w-xl whitespace-pre-line">
                {promoSubtitle}
              </p>

              {endsFormatted && (
                <p className="inline-flex items-center gap-2 text-xs font-medium text-[#59463F]">
                  <Calendar className="w-4 h-4 text-[#845D24] shrink-0" />
                  <span>Válido hasta el {endsFormatted}</span>
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={requestPromoQuote}
                  className="btn-brand-sky px-7 py-3.5 min-h-[44px] rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer text-center"
                >
                  {ctaLabel}
                </button>
                {secondaryCtaLabel && (
                  <button
                    type="button"
                    onClick={onExploreCatalog}
                    className="bg-white hover:bg-[#F6F0EE] px-6 py-3.5 min-h-[44px] rounded-lg border border-[#3D241C]/25 hover:border-[#EC6BA9] text-[#3D241C] text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer text-center"
                  >
                    {secondaryCtaLabel}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {promotions.length > 1 && (
          <div className="flex items-center justify-center gap-2 pt-1">
            {promotions.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex ? 'w-8 bg-[#3D241C]' : 'w-2.5 bg-[#845D24]/35 hover:bg-[#845D24]'
                }`}
                aria-label={`Ver promoción ${idx + 1}: ${p.title}`}
              />
            ))}
          </div>
        )}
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
              alt={`Promoción: ${promoTitle}`}
              loading="lazy"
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
