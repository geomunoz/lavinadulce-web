import { useEffect } from 'react';
import { ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import { Link, useRouter } from '../../lib/router';

export function AdminLoginPage() {
  const { adminUser, firebaseUser, loading, authError, signInWithGoogle, logout } = useAuth();
  const { navigate } = useRouter();

  useEffect(() => {
    if (adminUser) {
      navigate('/admin');
    }
  }, [adminUser, navigate]);

  async function handleGoogleLogin() {
    const ok = await signInWithGoogle();
    if (ok) {
      navigate('/admin');
    }
  }

  return (
    <div className="min-h-screen bg-brand-wash flex items-center justify-center p-6">
      <div className="w-full max-w-md bg-[#FDFBFA] p-8 md:p-10 rounded-2xl border border-[#C59B5F]/30 space-y-6 shadow-sm">
        <div className="text-center space-y-2">
          <p className="text-xs uppercase tracking-[0.2em] text-[#C59B5F] font-medium">
            Acceso Privado
          </p>
          <h1 className="font-serif text-3xl text-[#3D241C]">LA VIÑA DULCE</h1>
          <p className="text-sm text-[#6D5851] leading-relaxed">
            Inicia sesión con tu cuenta autorizada de Google para gestionar catálogos, creaciones,
            cotizaciones y contenido del sitio.
          </p>
        </div>

        {authError && (
          <div className="p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C] space-y-2">
            <p>{authError}</p>
            {firebaseUser && (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1.5 text-xs font-semibold underline cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Cambiar cuenta de Google
              </button>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="btn-brand-sky w-full py-3.5 px-5 rounded-lg disabled:opacity-60 text-xs uppercase tracking-[0.18em] font-semibold flex items-center justify-center gap-2.5 transition-all cursor-pointer"
        >
          <ShieldCheck className="w-4 h-4" />
          <span>{loading ? 'Verificando acceso...' : 'Continuar con Google'}</span>
        </button>

        <div className="pt-4 border-t border-[#C59B5F]/20 text-center">
          <Link
            href="/"
            className="text-xs text-[#6D5851] hover:text-[#3D241C] underline underline-offset-4"
          >
            Volver al sitio público
          </Link>
        </div>
      </div>
    </div>
  );
}
