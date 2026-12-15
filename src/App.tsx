import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './lib/auth-context';
import { FirestoreErrorBoundary } from './components/FirestoreErrorBoundary';
import { RouterProvider, useRouter } from './lib/router';
import { HomePage } from './pages/HomePage';
import { PrivacyPolicyPage, TermsOfServicePage } from './pages/LegalPages';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminCatalogsPage } from './pages/admin/AdminCatalogsPage';
import { AdminPromotionsPage } from './pages/admin/AdminPromotionsPage';
import { AdminQuotesPage } from './pages/admin/AdminQuotesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminDrivePage } from './pages/admin/AdminDrivePage';

function AdminGuard({ children }: { children: React.ReactNode }) {
  const { adminUser, loading } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (!loading && !adminUser) {
      navigate('/admin/login');
    }
  }, [loading, adminUser, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-brand-wash flex items-center justify-center p-6">
        <p className="font-serif text-2xl text-[#3D241C]">Verificando sesión...</p>
      </div>
    );
  }

  if (!adminUser) {
    return null;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { pathname } = useRouter();

  if (pathname === '/privacidad') {
    return <PrivacyPolicyPage />;
  }

  if (pathname === '/terminos') {
    return <TermsOfServicePage />;
  }

  if (pathname === '/admin/login') {
    return <AdminLoginPage />;
  }

  if (pathname === '/admin') {
    return (
      <AdminGuard>
        <AdminDashboardPage />
      </AdminGuard>
    );
  }

  if (pathname === '/admin/productos') {
    return (
      <AdminGuard>
        <AdminProductsPage />
      </AdminGuard>
    );
  }

  if (pathname === '/admin/catalogos') {
    return (
      <AdminGuard>
        <AdminCatalogsPage />
      </AdminGuard>
    );
  }

  if (pathname === '/admin/promociones') {
    return (
      <AdminGuard>
        <AdminPromotionsPage />
      </AdminGuard>
    );
  }

  if (pathname === '/admin/cotizaciones') {
    return (
      <AdminGuard>
        <AdminQuotesPage />
      </AdminGuard>
    );
  }

  if (pathname === '/admin/configuracion') {
    return (
      <AdminGuard>
        <AdminSettingsPage />
      </AdminGuard>
    );
  }

  if (pathname === '/admin/drive') {
    return (
      <AdminGuard>
        <AdminDrivePage />
      </AdminGuard>
    );
  }

  return <HomePage />;
}

export default function App() {
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  return (
    <RouterProvider>
      <AuthProvider>
        {gmpQuotaExceeded && (
          <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-950 hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}
        <FirestoreErrorBoundary>
          <AppRoutes />
        </FirestoreErrorBoundary>
      </AuthProvider>
    </RouterProvider>
  );
}
