import React, { useState } from 'react';
import {
  LayoutDashboard,
  Cake,
  FolderKanban,
  MessageSquareQuote,
  Settings,
  Sparkles,
  LogOut,
  ExternalLink,
  HardDrive,
  Menu,
  X,
} from 'lucide-react';
import { Link, useRouter } from '../../lib/router';
import { useAuth } from '../../lib/auth-context';

const NAV = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/productos', label: 'Productos', icon: Cake },
  { href: '/admin/catalogos', label: 'Catálogos', icon: FolderKanban },
  { href: '/admin/promociones', label: 'Promociones', icon: Sparkles },
  { href: '/admin/cotizaciones', label: 'Cotizaciones', icon: MessageSquareQuote },
  { href: '/admin/drive', label: 'Google Drive', icon: HardDrive },
  { href: '/admin/configuracion', label: 'Web y Configuración', icon: Settings },
];

export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { pathname, navigate } = useRouter();
  const { adminUser, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  async function handleLogout() {
    await logout();
    navigate('/admin/login');
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-[#FDFBFA]">
      <aside className="w-full md:w-64 shrink-0 bg-brand-wash border-b md:border-b-0 md:border-r border-[#C59B5F]/25 p-4 md:p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between md:block md:pb-5 md:border-b md:border-[#C59B5F]/20">
            <div>
              <Link href="/admin" className="block font-serif text-xl tracking-[0.12em] text-[#3D241C]">
                LA VIÑA DULCE
              </Link>
              <p className="text-xs text-[#6D5851] mt-0.5">Panel Administrativo</p>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden min-h-[44px] min-w-[44px] p-2 rounded-lg text-[#3D241C] hover:bg-white/80 flex items-center justify-center"
              aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav
            className={`${
              mobileMenuOpen ? 'flex' : 'hidden'
            } md:flex flex-col mt-4 md:mt-5 space-y-1`}
          >
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 min-h-[44px] rounded-lg text-sm transition-all whitespace-nowrap ${
                    active
                      ? 'btn-brand-sky font-semibold text-[#3D241C]'
                      : 'text-[#6D5851] hover:bg-white/80 hover:text-[#3D241C]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } md:block mt-4 md:mt-6 pt-4 border-t border-[#C59B5F]/20 space-y-2`}
        >
          {adminUser?.email && (
            <p className="px-3 text-xs text-[#6D5851] truncate" title={adminUser.email}>
              {adminUser.email}
            </p>
          )}
          <Link
            href="/"
            className="flex items-center gap-2.5 px-3.5 py-2.5 min-h-[40px] rounded-lg text-xs font-medium text-[#3D241C] hover:bg-white/80 transition-colors"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>Ver sitio público</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 min-h-[40px] rounded-lg text-xs font-medium text-[#6D5851] hover:bg-[#FCEAF2] hover:text-[#3D241C] transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Cerrar sesión</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 px-4 sm:px-6 md:px-10 border-b border-[#C59B5F]/20 bg-[#FDFBFA] flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-[#6D5851] min-w-0">
            <span>Administración</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[#3D241C] truncate">{title}</span>
          </div>
          <Link
            href="/"
            className="text-xs font-medium text-[#6D5851] hover:text-[#3D241C] whitespace-nowrap shrink-0"
          >
            Ir a la tienda
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-6 md:p-10 max-w-6xl w-full">{children}</main>
      </div>
    </div>
  );
}
