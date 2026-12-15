import { useState } from 'react';
import { CakeSlice, Home, MapPin, Menu, Sparkles, Users, X } from 'lucide-react';
import { useRouter } from '../../lib/router';

export type PublicView = 'inicio' | 'catalogo' | 'personalizados' | 'nosotros' | 'ubicacion';

export const PUBLIC_NAV_ITEMS: Array<{
  view: PublicView;
  path: string;
  label: string;
  mobileLabel: string;
}> = [
  { view: 'inicio', path: '/', label: 'Inicio', mobileLabel: 'Inicio' },
  { view: 'catalogo', path: '/catalogo', label: 'Catálogo', mobileLabel: 'Catálogo' },
  {
    view: 'personalizados',
    path: '/personalizados',
    label: 'Personalizados',
    mobileLabel: 'Personalizados',
  },
  { view: 'nosotros', path: '/nosotros', label: 'Nosotros', mobileLabel: 'Nosotros' },
  { view: 'ubicacion', path: '/ubicacion', label: 'Ubicación', mobileLabel: 'Ubicación' },
];

const VIEW_ICONS: Record<PublicView, typeof Home> = {
  inicio: Home,
  catalogo: CakeSlice,
  personalizados: Sparkles,
  nosotros: Users,
  ubicacion: MapPin,
};

export function pathToPublicView(pathname: string): PublicView {
  if (pathname === '/catalogo') return 'catalogo';
  if (pathname === '/personalizados') return 'personalizados';
  if (pathname === '/nosotros') return 'nosotros';
  if (pathname === '/ubicacion') return 'ubicacion';
  return 'inicio';
}

export function Navbar({
  businessName,
  logoUrl,
  activeView,
}: {
  businessName: string;
  logoUrl?: string | null;
  activeView: PublicView;
}) {
  const [open, setOpen] = useState(false);
  const { navigate } = useRouter();

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#FDFBFA]/95 backdrop-blur-md border-b border-[#C59B5F]/25">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 min-h-[70px] md:min-h-[82px] py-2 flex items-center justify-between gap-3 lg:gap-8">
          {/* Logo y marca */}
          <button
            type="button"
            onClick={() => go('/')}
            className="flex items-center gap-2.5 min-w-0 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1DB5ED] rounded-xl py-0.5 text-left cursor-pointer"
          >
            {logoUrl ? (
              <div className="p-1 rounded-xl bg-white border border-[#C59B5F]/30 flex items-center justify-center shrink-0">
                <img
                  src={logoUrl}
                  alt={`Logotipo de ${businessName}`}
                  loading="eager"
                  referrerPolicy="no-referrer"
                  className="h-10 sm:h-12 w-auto max-w-[130px] object-contain"
                />
              </div>
            ) : null}
            <span
              className={`font-serif tracking-[0.06em] font-medium text-[#3D241C] whitespace-nowrap truncate ${
                logoUrl ? 'hidden sm:inline text-base md:text-lg' : 'text-base sm:text-lg md:text-xl'
              }`}
            >
              {businessName}
            </span>
          </button>

          {/* Navegación principal escritorio */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#59463F]"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => go(item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-2 px-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-[#3D241C] font-semibold border-[#EC6BA9]'
                      : 'border-transparent hover:text-[#3D241C] hover:border-[#1DB5ED]/70'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Acción principal + botón menú móvil */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => go('/personalizados')}
              className="btn-brand-sky hidden md:inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              Solicitar cotización
            </button>

            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="md:hidden p-2.5 text-[#3D241C] min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg hover:bg-[#F6F0EE] cursor-pointer"
              aria-label={open ? 'Cerrar menú' : 'Abrir menú'}
              aria-expanded={open}
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Menú hamburguesa móvil */}
        {open && (
          <nav
            aria-label="Menú principal móvil"
            className="md:hidden bg-[#FDFBFA] border-t border-[#C59B5F]/20 px-4 py-3 flex flex-col gap-1"
          >
            {PUBLIC_NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => go(item.path)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] cursor-pointer ${
                    isActive
                      ? 'bg-brand-wash text-[#3D241C] font-semibold border border-[#C59B5F]/30'
                      : 'text-[#3D241C] hover:bg-[#F6F0EE]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => go('/personalizados')}
              className="mt-2 btn-brand-sky px-4 py-3 rounded-lg text-xs font-semibold tracking-wider uppercase text-center min-h-[44px] cursor-pointer"
            >
              Solicitar cotización
            </button>
          </nav>
        )}
      </header>

      {/* Barra inferior fija en móviles para cambio instantáneo entre vistas */}
      <nav
        aria-label="Navegación rápida móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#FDFBFA]/95 backdrop-blur-md border-t border-[#C59B5F]/25 grid grid-cols-5 shadow-[0_-2px_12px_rgba(61,36,28,0.06)]"
      >
        {PUBLIC_NAV_ITEMS.map((item) => {
          const Icon = VIEW_ICONS[item.view];
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => go(item.path)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 px-0.5 min-h-[58px] transition-colors cursor-pointer ${
                isActive ? 'text-[#3D241C] bg-brand-wash font-semibold' : 'text-[#59463F]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#1DB5ED]' : ''}`} />
              <span className="text-[10px] leading-tight tracking-tight truncate max-w-full">
                {item.mobileLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
