import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useRouter } from '../lib/router';
import type { PublicHomePayload } from '../types';
import { normalizeExternalUrl, sanitizePhoneForWa } from '../lib/whatsapp';
import { Navbar, pathToPublicView } from '../components/public/Navbar';
import { HeroSection } from '../components/public/HeroSection';
import { WeeklyPromoSection } from '../components/public/WeeklyPromoSection';
import { BrandStory } from '../components/public/BrandStory';
import { CatalogSection } from '../components/public/CatalogSection';
import {
  AboutSection,
  FaqSection,
  FlavorsSection,
  HowToOrderSection,
  NosotrosAccessSection,
} from '../components/public/ExtraInfoSections';
import { QuoteForm, type QuotePrefill } from '../components/public/QuoteForm';
import { LocationMapSection } from '../components/public/LocationMapSection';
import { FloatingWhatsApp } from '../components/public/FloatingWhatsApp';

export function HomePage() {
  const { pathname, navigate } = useRouter();
  const activeView = pathToPublicView(pathname);

  const [data, setData] = useState<PublicHomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quotePrefill, setQuotePrefill] = useState<QuotePrefill | null>(null);
  const lastFetchedAtRef = useRef(0);

  const loadPublicData = useCallback(async (silent = false) => {
    try {
      const res = await fetch('/api/public/home', { cache: 'no-store' });
      if (!res.ok) throw new Error('No se pudo cargar la página');
      const payload: PublicHomePayload = await res.json();
      lastFetchedAtRef.current = Date.now();
      setData(payload);
      setError(null);
      setLoading(false);
      document.title = 'La Viña Dulce | Pasteles personalizados en Loja';
      const customCanonical = payload.settings?.canonicalUrl?.trim();
      if (
        customCanonical &&
        /^https?:\/\//i.test(customCanonical) &&
        !customCanonical.includes('TUDOMINIO')
      ) {
        const canonicalEl = document.querySelector('link[rel="canonical"]');
        if (canonicalEl) canonicalEl.setAttribute('href', customCanonical);
        const ogUrlEl = document.querySelector('meta[property="og:url"]');
        if (ogUrlEl) ogUrlEl.setAttribute('content', customCanonical);
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof Error ? err.message : 'Error cargando información');
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadPublicData(false);

    const handleSilentRefresh = () => {
      if (document.visibilityState !== 'hidden' && Date.now() - lastFetchedAtRef.current > 2500) {
        void loadPublicData(true);
      }
    };

    window.addEventListener('focus', handleSilentRefresh);
    document.addEventListener('visibilitychange', handleSilentRefresh);
    return () => {
      window.removeEventListener('focus', handleSilentRefresh);
      document.removeEventListener('visibilitychange', handleSilentRefresh);
    };
  }, [loadPublicData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FDFBFA] flex flex-col">
        <div className="h-20 border-b border-[#C59B5F]/20 px-6 flex items-center max-w-7xl w-full mx-auto">
          <div className="h-6 w-44 bg-[#F6F0EE] rounded animate-pulse" />
        </div>
        <div className="max-w-7xl w-full mx-auto px-6 py-20 grid lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-6">
            <div className="h-4 w-48 bg-[#F6F0EE] rounded animate-pulse" />
            <div className="h-14 w-full bg-[#F6F0EE] rounded animate-pulse" />
            <div className="h-20 w-4/5 bg-[#F6F0EE] rounded animate-pulse" />
          </div>
          <div className="lg:col-span-6 aspect-[4/5] max-w-xl bg-[#F6F0EE] rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-brand-wash flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-[#C59B5F]/30 text-center space-y-4">
          <h1 className="font-serif text-3xl text-[#3D241C]">PASTELERÍA LA VIÑA DULCE</h1>
          <p className="text-sm text-[#59463F]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-brand-sky px-6 py-2.5 min-h-[44px] rounded-lg text-xs uppercase tracking-wider font-semibold cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  const settings = data?.settings ?? null;
  const categories = data?.categories ?? [];
  const featuredProducts = data?.featuredProducts ?? [];
  const promotions = data?.promotions ?? [];
  const businessWa = sanitizePhoneForWa(settings?.whatsappNumber);
  const instagramHref = normalizeExternalUrl(settings?.instagramUrl);
  const facebookHref = normalizeExternalUrl(settings?.facebookUrl);
  const fallbackHeroImage =
    featuredProducts[0]?.images[0]?.url
      ? { url: featuredProducts[0].images[0].url, name: featuredProducts[0].name }
      : categories[0]?.products[0]?.images[0]?.url
      ? {
          url: categories[0].products[0].images[0].url,
          name: categories[0].products[0].name,
        }
      : null;

  const openQuoteWithPrefill = (opts?: { celebrationType?: string; desiredTheme?: string }) => {
    setQuotePrefill({
      celebrationType: opts?.celebrationType,
      desiredTheme: opts?.desiredTheme,
      nonce: Date.now(),
    });
    navigate('/personalizados');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBFA] overflow-x-hidden">
      <Navbar
        businessName={settings?.businessName ?? 'PASTELERÍA LA VIÑA DULCE'}
        logoUrl={settings?.logoUrl}
        activeView={activeView}
      />

      <main className="flex-1">
        {activeView === 'inicio' && (
          <>
            <HeroSection
              settings={settings}
              fallbackImage={fallbackHeroImage}
              onExploreCatalog={() => navigate('/catalogo')}
              onRequestQuote={() => openQuoteWithPrefill()}
            />
            <WeeklyPromoSection
              promotions={promotions}
              settings={settings}
              onRequestPromo={(promoTheme) => openQuoteWithPrefill({ desiredTheme: promoTheme })}
              onExploreCatalog={() => navigate('/catalogo')}
            />
            <BrandStory
              featuredProducts={featuredProducts}
              onSelectQuote={(categoryName, productName) =>
                openQuoteWithPrefill({ celebrationType: categoryName, desiredTheme: productName })
              }
              onExploreCatalog={() => navigate('/catalogo')}
            />
          </>
        )}

        {activeView === 'catalogo' && (
          <CatalogSection
            categories={categories}
            onSelectQuote={(categoryName, productName) =>
              openQuoteWithPrefill({ celebrationType: categoryName, desiredTheme: productName })
            }
          />
        )}

        {activeView === 'personalizados' && (
          <>
            <HowToOrderSection settings={settings} />
            <FlavorsSection settings={settings} />
            <QuoteForm
              categories={categories.map((c) => c.name)}
              whatsappNumber={settings?.whatsappNumber}
              settings={settings}
              prefill={quotePrefill}
            />
          </>
        )}

        {activeView === 'nosotros' && (
          <>
            <AboutSection settings={settings} />
            <FaqSection settings={settings} />
            <NosotrosAccessSection />
          </>
        )}

        {activeView === 'ubicacion' && (
          <LocationMapSection settings={settings} mapsApiKey={data?.mapsApiKey} />
        )}
      </main>

      <footer className="bg-footer-wash border-t border-[#C59B5F]/25 pt-14 pb-24 md:py-14 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-10 text-sm">
          <div>
            <div className="flex items-center gap-4">
              {settings?.logoUrl && (
                <div className="h-16 w-16 shrink-0 rounded-xl bg-white p-1.5 border border-[#C59B5F]/25 shadow-sm flex items-center justify-center">
                  <img
                    src={settings.logoUrl}
                    alt={settings.businessName || 'PASTELERÍA LA VIÑA DULCE'}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
              <p className="font-serif text-2xl tracking-wide text-[#3D241C]">
                {settings?.businessName ?? 'PASTELERÍA LA VIÑA DULCE'}
              </p>
            </div>
            <p className="mt-3 text-[#59463F] leading-relaxed">
              Tu pastelería en Loja especializada en celebraciones memorables y diseños a medida.
            </p>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#59463F]">
              <Link href="/privacidad" className="hover:text-[#3D241C] underline underline-offset-4">
                Política de Privacidad
              </Link>
              <Link href="/terminos" className="hover:text-[#3D241C] underline underline-offset-4">
                Términos del servicio
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-[#59463F]">
            <p className="uppercase tracking-[0.2em] text-xs text-[#845D24] font-semibold">
              Contacto
            </p>
            {settings?.address && <p>Dirección: {settings.address}</p>}
            {settings?.businessHours && <p>Horarios: {settings.businessHours}</p>}
            {settings?.contactEmail && (
              <p>
                Correo:{' '}
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="hover:text-[#3D241C] underline underline-offset-4 break-all"
                >
                  {settings.contactEmail}
                </a>
              </p>
            )}
            {!settings?.address && !settings?.businessHours && !settings?.contactEmail && (
              <p>Información de contacto configurable desde el panel administrativo.</p>
            )}
          </div>

          <div className="space-y-3">
            <p className="uppercase tracking-[0.2em] text-xs text-[#845D24] font-semibold">
              Redes sociales
            </p>
            <div className="flex flex-wrap gap-3">
              {instagramHref && (
                <a
                  href={instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand-rose px-4 py-2.5 min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#EC6BA9]/40 transition-all text-xs font-semibold tracking-wide text-[#3D241C]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="w-4 h-4 shrink-0"
                  >
                    <rect
                      x="3.5"
                      y="3.5"
                      width="17"
                      height="17"
                      rx="5"
                      stroke="#3D241C"
                      strokeWidth="1.75"
                    />
                    <circle cx="12" cy="12" r="3.8" stroke="#3D241C" strokeWidth="1.75" />
                    <circle cx="17.2" cy="6.8" r="1.15" fill="#EC6BA9" />
                  </svg>
                  <span>Instagram</span>
                </a>
              )}
              {facebookHref && (
                <a
                  href={facebookHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand-sky px-4 py-2.5 min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#1DB5ED]/40 transition-all text-xs font-semibold tracking-wide text-[#3D241C]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="w-4 h-4 shrink-0"
                  >
                    <rect
                      x="3.5"
                      y="3.5"
                      width="17"
                      height="17"
                      rx="5"
                      stroke="#3D241C"
                      strokeWidth="1.75"
                    />
                    <path
                      d="M13.5 20.5v-6.8h2.2l.4-2.6h-2.6V9.6c0-.8.3-1.3 1.4-1.3h1.3V6.1c-.4-.1-1.1-.1-1.9-.1-2 0-3.3 1.2-3.3 3.4v1.7H8.8v2.6H11v6.8"
                      stroke="#3D241C"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>Facebook</span>
                </a>
              )}
              {businessWa && (
                <a
                  href={`https://wa.me/${businessWa}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand-duo px-4 py-2.5 min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[#C59B5F]/35 transition-all text-xs font-semibold tracking-wide text-[#3D241C]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                    className="w-4 h-4 shrink-0"
                  >
                    <path
                      d="M12 3.5a8.5 8.5 0 0 0-7.35 12.76L3.6 20.4l4.26-1.02A8.5 8.5 0 1 0 12 3.5Z"
                      stroke="#3D241C"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9.3 8.9c.2-.4.4-.4.6-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4 0 .6l-.4.5c-.1.1-.2.3-.1.5.3.6.8 1.2 1.4 1.6.6.4 1.2.7 1.8.8.2.1.4 0 .5-.1l.6-.7c.2-.2.4-.2.6-.1l1.5.7c.2.1.3.3.3.5-.1.7-.5 1.3-1.1 1.6-.6.3-1.5.4-2.8-.1-1.5-.6-3-1.7-4.1-3.2-.9-1.2-1.4-2.5-1.3-3.5.1-.6.3-1.1.8-1.5Z"
                      fill="#845D24"
                    />
                  </svg>
                  <span>WhatsApp</span>
                </a>
              )}
              {!instagramHref && !facebookHref && !businessWa && (
                <p className="text-xs text-[#59463F]">
                  Redes y WhatsApp configurables desde el panel administrativo.
                </p>
              )}
            </div>
          </div>
        </div>
      </footer>

      <FloatingWhatsApp whatsappNumber={settings?.whatsappNumber} />
    </div>
  );
}
