import type { SiteSettings } from '../../types';
import { SafeImage } from './SafeImage';

export function HeroSection({
  settings,
  fallbackImage,
  onExploreCatalog,
  onRequestQuote,
}: {
  settings: SiteSettings | null;
  fallbackImage?: { url: string; name: string } | null;
  onExploreCatalog: () => void;
  onRequestQuote: () => void;
}) {
  const heroImage = settings?.heroImageUrl || fallbackImage?.url || null;
  const businessName = settings?.businessName ?? 'PASTELERÍA LA VIÑA DULCE';
  const rawTitle = settings?.heroTitle?.trim() || '¡Somos parte de tus momentos felices!';
  const heroTitle =
    rawTitle.endsWith('!') && !rawTitle.startsWith('¡') ? `¡${rawTitle}` : rawTitle;
  const heroSubtitle = settings?.heroSubtitle?.trim();

  return (
    <section
      id="informacion"
      className="bg-brand-wash py-10 md:py-16 lg:py-20 px-4 sm:px-6 border-b border-[#C59B5F]/15"
    >
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
          <div className="min-w-0 space-y-1.5">
            <p className="text-sm sm:text-base font-bold tracking-[0.18em] uppercase text-[#3D241C]">
              TU PASTELERÍA EN LOJA
            </p>
            <p className="text-xs font-semibold tracking-[0.2em] uppercase text-[#845D24]">
              {businessName}
            </p>
            <span className="inline-block w-14 h-0.5 bg-[#C59B5F]/75 mt-1" />
          </div>

          <h1 className="font-serif text-[clamp(2.25rem,4.4vw,4rem)] leading-[1.06] font-normal text-[#3D241C] text-balance">
            {heroTitle}
          </h1>

          <div className="space-y-3 max-w-xl">
            {heroSubtitle && (
              <p className="font-serif italic text-xl md:text-2xl text-[#3D241C]/90">
                {heroSubtitle}
              </p>
            )}
            <p className="text-sm sm:text-base text-[#59463F] leading-relaxed">
              Elaboramos pasteles artesanales y diseños 100% personalizados con ingredientes seleccionados, bizcochos húmedos de autor y acabados delicados pensados para bodas, cumpleaños, bautizos y cada celebración que merece recordarse.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
            <button
              type="button"
              onClick={onExploreCatalog}
              className="btn-brand-sky px-7 py-3.5 min-h-[46px] rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer text-center"
            >
              EXPLORAR CATÁLOGOS
            </button>
            <button
              type="button"
              onClick={onRequestQuote}
              className="bg-white hover:bg-[#F6F0EE] px-7 py-3.5 min-h-[46px] rounded-lg border border-[#3D241C]/25 hover:border-[#EC6BA9] text-[#3D241C] text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer text-center"
            >
              SOLICITAR COTIZACIÓN
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="w-full max-w-xl mx-auto aspect-[4/4.3] lg:aspect-[4/4.4] rounded-2xl overflow-hidden border border-[#C59B5F]/30 bg-[#F6F0EE] shadow-sm">
            <SafeImage
              src={heroImage}
              alt={
                fallbackImage?.name && !settings?.heroImageUrl
                  ? `Pastel artesanal ${fallbackImage.name} de ${businessName}`
                  : `Pastel artesanal personalizado de ${businessName}`
              }
              loading="eager"
              className="w-full h-full object-cover"
              fallbackTitle={businessName}
              fallbackSubtitle="Fotografía real de portada configurable desde el panel administrativo"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
