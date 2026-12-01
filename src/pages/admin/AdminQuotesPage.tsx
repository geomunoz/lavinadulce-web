import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '../../components/admin/AdminShell';
import { useAuth } from '../../lib/auth-context';
import { sanitizePhoneForWa } from '../../lib/whatsapp';
import type { AdminQuoteItem, QuoteStatus } from '../../types';

const STATUSES: Array<{ value: QuoteStatus; label: string }> = [
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'EN_REVISION', label: 'En revisión' },
  { value: 'COTIZADA', label: 'Cotizada' },
  { value: 'CONFIRMADA', label: 'Confirmada' },
  { value: 'FINALIZADA', label: 'Finalizada' },
  { value: 'CANCELADA', label: 'Cancelada' },
];

export function AdminQuotesPage() {
  const { adminFetch } = useAuth();
  const [quotes, setQuotes] = useState<AdminQuoteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (q) params.set('q', q);
      if (statusFilter) params.set('status', statusFilter);
      if (from) params.set('from', from);
      if (to) params.set('to', to);

      const res = await adminFetch(`/api/admin/quotes?${params.toString()}`);
      if (!res.ok) throw new Error('Error cargando cotizaciones');
      const data = (await res.json()) as AdminQuoteItem[];
      setQuotes(data);
      setSelectedId((prev) => (prev && data.some((d) => d.id === prev) ? prev : data[0]?.id ?? null));
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoading(false);
    }
  }, [adminFetch, q, statusFilter, from, to]);

  useEffect(() => {
    load();
  }, [load]);

  async function updateQuote(
    id: number,
    patch: Partial<{
      status: QuoteStatus;
      privateNotes: string;
      internalAmount: string;
    }>
  ) {
    setSavedNotice(false);
    const res = await adminFetch(`/api/admin/quotes/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      setSavedNotice(true);
      await load();
    }
  }

  const selected = quotes.find((item) => item.id === selectedId) ?? null;

  return (
    <AdminShell title="Cotizaciones">
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl text-[#3D241C]">Bandeja de Cotizaciones</h1>
          <p className="text-sm text-[#6D5851] mt-1">
            Administra solicitudes recibidas, valor interno privado y seguimiento por WhatsApp.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C]">
            {error}
          </div>
        )}

        <div className="bg-white p-4 rounded-xl border border-[#C59B5F]/25 flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="block text-[11px] uppercase tracking-wider text-[#6D5851] mb-1">
              Buscar
            </label>
            <input
              placeholder="Nombre, teléfono o código..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="w-full px-3.5 py-2 rounded-lg border border-[#C59B5F]/35 text-sm text-[#3D241C]"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#6D5851] mb-1">
              Estado
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#C59B5F]/35 text-sm bg-white text-[#3D241C]"
            >
              <option value="">Todos</option>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#6D5851] mb-1">
              Evento desde
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#C59B5F]/35 text-sm tabular-nums text-[#3D241C]"
            />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#6D5851] mb-1">
              Evento hasta
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="px-3 py-2 rounded-lg border border-[#C59B5F]/35 text-sm tabular-nums text-[#3D241C]"
            />
          </div>
          <button
            type="button"
            onClick={load}
            className="btn-brand-sky px-5 py-2.5 rounded-lg text-xs uppercase tracking-wider font-semibold cursor-pointer"
          >
            Filtrar
          </button>
        </div>

        {loading ? (
          <div className="h-64 bg-white rounded-xl border border-[#C59B5F]/20 animate-pulse" />
        ) : quotes.length === 0 ? (
          <div className="bg-white p-12 rounded-xl border border-[#C59B5F]/25 text-center text-sm text-[#6D5851]">
            No hay solicitudes de cotización que coincidan con los filtros actuales.
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {quotes.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                    selected?.id === item.id
                      ? 'bg-brand-wash border-[#C59B5F]'
                      : 'bg-white border-[#C59B5F]/25 hover:border-[#C59B5F]/60'
                  }`}
                >
                  <div className="flex justify-between text-xs text-[#6D5851]">
                    <span className="font-mono tabular-nums">{item.referenceCode}</span>
                    <span className="font-semibold text-[#3D241C]">
                      {STATUSES.find((s) => s.value === item.status)?.label ?? item.status}
                    </span>
                  </div>
                  <p className="font-serif text-xl mt-1 text-[#3D241C]">{item.clientName}</p>
                  <p className="text-xs text-[#6D5851] tabular-nums mt-0.5">
                    {item.celebrationType} · {item.estimatedPortions} porciones ·{' '}
                    {String(item.eventDate).slice(0, 10)}
                  </p>
                </button>
              ))}
            </div>

            <div className="lg:col-span-7">
              {selected ? (
                <div className="bg-white p-6 rounded-xl border border-[#C59B5F]/25 space-y-5">
                  <div className="flex flex-wrap justify-between items-start gap-4">
                    <div>
                      <p className="text-xs font-mono tabular-nums text-[#C59B5F]">
                        {selected.referenceCode}
                      </p>
                      <h2 className="font-serif text-2xl text-[#3D241C]">{selected.clientName}</h2>
                      <p className="text-sm text-[#6D5851] tabular-nums">
                        {selected.whatsapp} {selected.email ? `· ${selected.email}` : ''}
                      </p>
                    </div>
                    {sanitizePhoneForWa(selected.whatsapp) && (
                      <a
                        href={`https://wa.me/${sanitizePhoneForWa(
                          selected.whatsapp
                        )}?text=${encodeURIComponent(
                          `Hola ${selected.clientName}, te escribimos de LA VIÑA DULCE sobre tu cotización ${selected.referenceCode}.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-lg bg-[#25D366] text-white text-xs uppercase tracking-wider font-semibold"
                      >
                        Responder WhatsApp
                      </a>
                    )}
                  </div>

                  {savedNotice && (
                    <p className="p-3 rounded-lg bg-brand-wash border border-[#1DB5ED]/35 text-xs font-medium text-[#3D241C]">
                      Cambios guardados en el registro de cotización.
                    </p>
                  )}

                  <div className="text-sm space-y-1.5 bg-[#FDFBFA] p-4 rounded-xl border border-[#C59B5F]/15 text-[#3D241C]">
                    <p>
                      <strong>Celebración:</strong> {selected.celebrationType}
                    </p>
                    <p className="tabular-nums">
                      <strong>Fecha evento:</strong> {String(selected.eventDate).slice(0, 10)}
                    </p>
                    <p className="tabular-nums">
                      <strong>Porciones:</strong> {selected.estimatedPortions}
                    </p>
                    <p>
                      <strong>Temática:</strong> {selected.desiredTheme}
                    </p>
                    <p>
                      <strong>Descripción:</strong> {selected.cakeDescription}
                    </p>
                    <p className="text-xs text-[#6D5851] tabular-nums pt-1">
                      Recibida: {new Date(selected.createdAt).toLocaleString()}
                    </p>
                    {selected.referenceImageUrl && (
                      <img
                        src={selected.referenceImageUrl}
                        alt="Referencia del cliente"
                        referrerPolicy="no-referrer"
                        className="mt-3 max-h-56 rounded-lg object-contain border border-[#C59B5F]/20"
                      />
                    )}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                        Estado de solicitud
                      </label>
                      <select
                        value={selected.status}
                        onChange={(e) =>
                          updateQuote(selected.id, { status: e.target.value as QuoteStatus })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm bg-white text-[#3D241C]"
                      >
                        {STATUSES.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                        Valor interno cotizado (uso exclusivo privado, nunca público)
                      </label>
                      <input
                        key={`amount-${selected.id}`}
                        type="number"
                        step="0.01"
                        defaultValue={selected.internalAmount ?? ''}
                        onBlur={(e) =>
                          updateQuote(selected.id, { internalAmount: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm tabular-nums text-[#3D241C]"
                        placeholder="Ej: 250000"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                        Notas privadas
                      </label>
                      <textarea
                        key={`notes-${selected.id}`}
                        rows={3}
                        defaultValue={selected.privateNotes ?? ''}
                        onBlur={(e) =>
                          updateQuote(selected.id, { privateNotes: e.target.value })
                        }
                        className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm text-[#3D241C]"
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-[#C59B5F]/20">
                    <p className="text-xs uppercase tracking-wider text-[#6D5851] mb-2">
                      Historial de estado
                    </p>
                    <ul className="space-y-1.5 text-xs text-[#6D5851] tabular-nums">
                      {selected.history.map((h) => (
                        <li key={h.id}>
                          {new Date(h.createdAt).toLocaleString()} — {h.toStatus}: {h.note}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
