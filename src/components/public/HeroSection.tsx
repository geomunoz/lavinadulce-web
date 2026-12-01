import type { SiteSettings } from '../../types';
import { SafeImage } from './SafeImage';

export function HeroSection({ settings }: { settings: SiteSettings | null }) {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="informacion" className="bg-brand-wash py-14 md:py-24 px-6 border-b border-[#C59B5F]/15">
      <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-7">
          {settings?.logoUrl ? (
            <div className="flex items-center gap-5">
              <div className="h-24 w-24 md:h-32 md:w-32 shrink-0 rounded-2xl bg-white p-2 border border-[#C59B5F]/30 shadow-sm flex items-center justify-center">
                <img
                  src={settings.logoUrl}
                  alt={settings.businessName || 'LA VIÑA DULCE'}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="font-serif text-xl md:text-2xl text-[#3D241C] tracking-wide">
                  {settings.businessName}
                </p>
                <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#6D5851] mt-1">
                  Alta Pastelería Artesanal
                </p>
              </div>
            </div>
          ) : (
            <p className="text-xs font-medium tracking-[0.2em] uppercase text-[#6D5851]">
              {settings?.businessName ?? 'LA VIÑA DULCE'} · Alta Pastelería Artesanal
            </p>
          )}

          <h1 className="font-serif text-[clamp(2.5rem,4.5vw,4.15rem)] leading-[1.06] font-normal text-[#3D241C] text-balance">
            {settings?.heroTitle ?? 'Momentos especiales, creaciones inolvidables'}
          </h1>

          <p className="text-base md:text-lg text-[#6D5851] leading-relaxed max-w-xl">
            {settings?.heroSubtitle ??
              'Creamos pasteles únicos para celebrar los momentos que merecen ser recordados'}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => scrollTo('catalogos')}
              className="btn-brand-sky px-7 py-3.5 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explorar catálogos
            </button>
            <button
              type="button"
              onClick={() => scrollTo('cotizaciones')}
              className="btn-brand-rose px-7 py-3.5 rounded-lg border border-[#EC6BA9]/35 text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Solicitar cotización
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 flex items-stretch">
          <div className="w-full max-w-xl mx-auto aspect-[4/5] lg:aspect-auto lg:min-h-[520px] rounded-2xl overflow-hidden border border-[#C59B5F]/30 bg-[#F6F0EE]">
            <SafeImage
              src={settings?.heroImageUrl}
              alt={`Pastel artesanal de ${settings?.businessName ?? 'LA VIÑA DULCE'}`}
              className="w-full h-full object-cover"
              fallbackTitle={settings?.businessName ?? 'LA VIÑA DULCE'}
              fallbackSubtitle="Fotografía real de portada configurable desde el panel administrativo"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
