import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export function Navbar({
  businessName,
  logoUrl,
}: {
  businessName: string;
  logoUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);

  const scrollTo = (id: string) => {
    setOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FDFBFA]/95 backdrop-blur-md border-b border-[#C59B5F]/20">
      <div className="max-w-7xl mx-auto px-6 h-16 md:h-24 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark / logo */}
        <a
          href="#informacion"
          onClick={(e) => {
            e.preventDefault();
            scrollTo('informacion');
          }}
          className="flex items-center whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB5ED] rounded-xl"
        >
          {logoUrl ? (
            <div className="h-12 md:h-20 px-1.5 py-1 rounded-xl bg-white border border-[#C59B5F]/25 shadow-sm flex items-center justify-center">
              <img
                src={logoUrl}
                alt={businessName}
                referrerPolicy="no-referrer"
                className="h-full w-auto object-contain"
              />
            </div>
          ) : (
            <span className="font-serif text-xl md:text-2xl tracking-[0.12em] font-medium text-[#3D241C]">
              {businessName}
            </span>
          )}
        </a>

        {/* Zone 2: Clean single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6D5851]">
          <a
            href="#informacion"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('informacion');
            }}
            className="hover:text-[#3D241C] hover:underline underline-offset-8 decoration-[#EC6BA9] transition-colors whitespace-nowrap shrink-0"
          >
            Información
          </a>
          <a
            href="#promocion"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('promocion');
            }}
            className="hover:text-[#3D241C] hover:underline underline-offset-8 decoration-[#EC6BA9] transition-colors whitespace-nowrap shrink-0"
          >
            Promoción
          </a>
          <a
            href="#destacados"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('destacados');
            }}
            className="hover:text-[#3D241C] hover:underline underline-offset-8 decoration-[#1DB5ED] transition-colors whitespace-nowrap shrink-0"
          >
            Destacados
          </a>
          <a
            href="#catalogos"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('catalogos');
            }}
            className="hover:text-[#3D241C] hover:underline underline-offset-8 decoration-[#1DB5ED] transition-colors whitespace-nowrap shrink-0"
          >
            Catálogos
          </a>
          <a
            href="#ubicacion"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('ubicacion');
            }}
            className="hover:text-[#3D241C] hover:underline underline-offset-8 decoration-[#C59B5F] transition-colors whitespace-nowrap shrink-0"
          >
            Ubicación
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => scrollTo('cotizaciones')}
            className="btn-brand-sky hidden md:inline-flex items-center justify-center px-5 py-2.5 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            Solicitar cotización
          </button>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="md:hidden p-2.5 text-[#3D241C] min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden bg-[#FDFBFA] border-t border-[#C59B5F]/20 px-6 py-4 flex flex-col gap-2">
          {[
            { id: 'informacion', label: 'Información' },
            { id: 'promocion', label: 'Promoción' },
            { id: 'destacados', label: 'Destacados' },
            { id: 'catalogos', label: 'Catálogos' },
            { id: 'cotizaciones', label: 'Cotizaciones' },
            { id: 'ubicacion', label: 'Ubicación' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => scrollTo(item.id)}
              className="text-left py-2.5 text-sm font-medium text-[#3D241C] hover:text-[#1DB5ED] min-h-[44px]"
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
