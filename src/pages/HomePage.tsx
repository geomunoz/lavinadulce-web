import { useEffect, useState } from 'react';
import { Link } from '../lib/router';
import type { PublicHomePayload } from '../types';
import { sanitizePhoneForWa } from '../lib/whatsapp';
import { Navbar } from '../components/public/Navbar';
import { HeroSection } from '../components/public/HeroSection';
import { WeeklyPromoSection } from '../components/public/WeeklyPromoSection';
import { BrandStory } from '../components/public/BrandStory';
import { CatalogSection } from '../components/public/CatalogSection';
import { QuoteForm } from '../components/public/QuoteForm';
import { LocationMapSection } from '../components/public/LocationMapSection';
import { FloatingWhatsApp } from '../components/public/FloatingWhatsApp';

export function HomePage() {
  const [data, setData] = useState<PublicHomePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/home')
      .then(async (res) => {
        if (!res.ok) throw new Error('No se pudo cargar la página');
        return res.json();
      })
      .then((payload: PublicHomePayload) => {
        if (active) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Error cargando información');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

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
          <h1 className="font-serif text-3xl text-[#3D241C]">LA VIÑA DULCE</h1>
          <p className="text-sm text-[#6D5851]">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-brand-sky px-6 py-2.5 rounded-lg text-xs uppercase tracking-wider font-semibold cursor-pointer"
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
  const businessWa = sanitizePhoneForWa(settings?.whatsappNumber);

  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBFA]">
      <Navbar
        businessName={settings?.businessName ?? 'LA VIÑA DULCE'}
        logoUrl={settings?.logoUrl}
      />

      <main className="flex-1">
        <HeroSection settings={settings} />
        <WeeklyPromoSection settings={settings} />
        <BrandStory featuredProducts={featuredProducts} />
        <CatalogSection categories={categories} />
        <QuoteForm
          categories={categories.map((c) => c.name)}
          whatsappNumber={settings?.whatsappNumber}
        />
        <LocationMapSection settings={settings} mapsApiKey={data?.mapsApiKey} />
      </main>

      <footer className="bg-footer-wash border-t border-[#C59B5F]/25 py-14 px-6">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-10 text-sm">
          <div>
            <div className="flex items-center gap-4">
              {settings?.logoUrl && (
                <div className="h-16 w-16 shrink-0 rounded-xl bg-white p-1.5 border border-[#C59B5F]/25 shadow-sm flex items-center justify-center">
                  <img
                    src={settings.logoUrl}
                    alt={settings.businessName || 'LA VIÑA DULCE'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
              )}
              <p className="font-serif text-2xl tracking-wide text-[#3D241C]">
                {settings?.businessName ?? 'LA VIÑA DULCE'}
              </p>
            </div>
            <p className="mt-3 text-[#6D5851] leading-relaxed">
              Pastelería artesanal especializada en celebraciones memorables y diseños a medida.
            </p>
            <div className="mt-6">
              <Link
                href="/admin"
                className="text-xs text-[#6D5851] hover:text-[#3D241C] underline underline-offset-4"
              >
                Acceso Administrativo
              </Link>
            </div>
          </div>

          <div className="space-y-2 text-[#6D5851]">
            <p className="uppercase tracking-[0.2em] text-xs text-[#C59B5F] font-semibold">
              Contacto
            </p>
            {settings?.address && <p>Dirección: {settings.address}</p>}
            {settings?.businessHours && <p>Horarios: {settings.businessHours}</p>}
            {settings?.contactEmail && <p>Correo: {settings.contactEmail}</p>}
            {!settings?.address && !settings?.businessHours && !settings?.contactEmail && (
              <p>Información de contacto configurable desde el panel administrativo.</p>
            )}
          </div>

          <div className="space-y-3">
            <p className="uppercase tracking-[0.2em] text-xs text-[#C59B5F] font-semibold">
              Canales
            </p>
            <div className="flex flex-wrap gap-3">
              {settings?.instagramUrl && (
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-brand-rose px-4 py-2 rounded-lg border border-[#EC6BA9]/35 transition-all text-xs font-medium"
                >
                  Instagram
                </a>
              )}
              {settings?.facebookUrl && (
                <a
                  href={settings.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-brand-sky px-4 py-2 rounded-lg border border-[#1DB5ED]/35 transition-all text-xs font-medium"
                >
                  Facebook
                </a>
              )}
              {businessWa && (
                <a
                  href={`https://wa.me/${businessWa}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-brand-sky px-4 py-2 rounded-lg transition-all text-xs font-medium"
                >
                  WhatsApp
                </a>
              )}
              {!settings?.instagramUrl && !settings?.facebookUrl && !businessWa && (
                <p className="text-xs text-[#6D5851]">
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
