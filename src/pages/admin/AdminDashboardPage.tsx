import { useEffect, useState } from 'react';
import { AdminShell } from '../../components/admin/AdminShell';
import { WorkshopNotesPanel } from '../../components/admin/WorkshopNotesPanel';
import { FirestoreErrorBoundary } from '../../components/FirestoreErrorBoundary';
import { useAuth } from '../../lib/auth-context';
import { Link } from '../../lib/router';
import type { AdminDashboardPayload } from '../../types';

const STATUS_LABEL: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  CONTACTADO: 'Contactado',
  EN_REVISION: 'En revisión',
  COTIZADA: 'Cotizada',
  CONFIRMADA: 'Confirmada',
  FINALIZADA: 'Finalizada',
  CANCELADA: 'Cancelada',
};

export function AdminDashboardPage() {
  const { adminFetch } = useAuth();
  const [data, setData] = useState<AdminDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminFetch('/api/admin/dashboard')
      .then(async (res) => {
        if (!res.ok) throw new Error('No se pudo cargar el resumen');
        return res.json();
      })
      .then((payload: AdminDashboardPayload) => {
        if (active) {
          setData(payload);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Error cargando dashboard');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [adminFetch]);

  const kpis = [
    { label: 'Productos publicados', value: data?.totalProducts ?? 0 },
    { label: 'Categorías activas', value: data?.totalCategories ?? 0 },
    { label: 'Promociones activas', value: data?.activePromotions ?? 0 },
    { label: 'Cotizaciones pendientes', value: data?.pendingQuotes ?? 0 },
    { label: 'Cotizaciones confirmadas', value: data?.confirmedQuotes ?? 0 },
  ];

  return (
    <AdminShell title="Dashboard">
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-3xl text-[#3D241C]">Panel de Control</h1>
          <p className="text-sm text-[#6D5851] mt-1">Resumen operativo de LA VIÑA DULCE</p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {kpis.map((k) => (
            <div key={k.label} className="bg-white p-5 rounded-xl border border-[#C59B5F]/25">
              <p className="text-xs text-[#6D5851]">{k.label}</p>
              {loading ? (
                <div className="h-9 w-12 mt-2 bg-[#F6F0EE] rounded animate-pulse" />
              ) : (
                <p className="font-serif text-3xl mt-2 text-[#3D241C] tabular-nums">{k.value}</p>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/productos"
            className="btn-brand-sky px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-lg text-xs uppercase tracking-wider font-semibold transition-all"
          >
            Gestionar Productos
          </Link>
          <Link
            href="/admin/catalogos"
            className="px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-lg bg-[#F6F0EE] hover:bg-[#EFE6DC] text-xs uppercase tracking-wider font-semibold text-[#3D241C] transition-colors"
          >
            Gestionar Catálogos
          </Link>
          <Link
            href="/admin/promociones"
            className="btn-brand-rose px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-lg border border-[#EC6BA9]/30 text-xs uppercase tracking-wider font-semibold transition-all"
          >
            Promociones
          </Link>
          <Link
            href="/admin/cotizaciones"
            className="btn-brand-sky px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-lg text-xs uppercase tracking-wider font-semibold transition-all"
          >
            Ver Cotizaciones
          </Link>
          <Link
            href="/admin/configuracion"
            className="btn-brand-duo px-5 py-2.5 min-h-[44px] inline-flex items-center rounded-lg border border-[#C59B5F]/40 text-xs uppercase tracking-wider font-semibold transition-all"
          >
            Mapa y Contenido Web
          </Link>
        </div>

        <div className="bg-white rounded-xl border border-[#C59B5F]/25 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-serif text-2xl text-[#3D241C]">Últimas solicitudes recibidas</h2>
            <Link
              href="/admin/cotizaciones"
              className="text-xs font-medium text-[#6D5851] hover:text-[#3D241C] underline underline-offset-4"
            >
              Ver todas
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-10 bg-[#FDFBFA] rounded animate-pulse" />
              ))}
            </div>
          ) : !data?.latestQuotes.length ? (
            <div className="py-10 text-center text-sm text-[#6D5851]">
              Aún no se han registrado solicitudes de cotización desde el sitio público.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs uppercase tracking-wider text-[#6D5851] border-b border-[#C59B5F]/20">
                  <tr>
                    <th className="py-2.5 pr-4">Código</th>
                    <th className="py-2.5 pr-4">Cliente</th>
                    <th className="py-2.5 pr-4">Celebración</th>
                    <th className="py-2.5 pr-4">Fecha evento</th>
                    <th className="py-2.5 pr-4 text-right">Porciones</th>
                    <th className="py-2.5 text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C59B5F]/15">
                  {data.latestQuotes.map((q) => (
                    <tr key={q.id} className="hover:bg-[#FDFBFA]/80">
                      <td className="py-3 pr-4 font-mono text-xs tabular-nums text-[#3D241C]">
                        {q.referenceCode}
                      </td>
                      <td className="py-3 pr-4 font-medium text-[#3D241C]">{q.clientName}</td>
                      <td className="py-3 pr-4 text-[#6D5851]">{q.celebrationType}</td>
                      <td className="py-3 pr-4 tabular-nums text-[#6D5851]">
                        {String(q.eventDate).slice(0, 10)}
                      </td>
                      <td className="py-3 pr-4 text-right tabular-nums text-[#3D241C]">
                        {q.estimatedPortions ?? '—'}
                      </td>
                      <td className="py-3 text-right text-xs font-semibold text-[#3D241C]">
                        {STATUS_LABEL[q.status] ?? q.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <FirestoreErrorBoundary>
          <WorkshopNotesPanel />
        </FirestoreErrorBoundary>
      </div>
    </AdminShell>
  );
}
