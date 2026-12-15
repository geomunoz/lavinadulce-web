import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { DriveImagePickerButton } from '../../components/admin/DriveImagePicker';
import { useAuth } from '../../lib/auth-context';
import { uploadAdminImage } from '../../lib/image-upload';
import type { PromotionItem } from '../../types';

interface PromoFormState {
  kicker: string;
  title: string;
  subtitle: string;
  highlight: string;
  imageUrl: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  sortOrder: string;
}

const EMPTY_FORM: PromoFormState = {
  kicker: 'Promoción de la Semana',
  title: '',
  subtitle: '',
  highlight: '',
  imageUrl: '',
  ctaLabel: 'Solicitar esta promoción',
  secondaryCtaLabel: 'Explorar catálogos',
  startsAt: '',
  endsAt: '',
  isActive: true,
  sortOrder: '0',
};

function toInputDateTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
}

function getPromoStatus(promo: PromotionItem) {
  const now = new Date();
  if (!promo.isActive) {
    return { label: 'Desactivada', icon: EyeOff, tone: 'text-[#6D5851]' };
  }
  if (promo.endsAt && new Date(promo.endsAt) < now) {
    return { label: 'Vencida', icon: XCircle, tone: 'text-rose-700' };
  }
  if (promo.startsAt && new Date(promo.startsAt) > now) {
    return { label: 'Programada', icon: Clock, tone: 'text-sky-700' };
  }
  return { label: 'Activa', icon: CheckCircle2, tone: 'text-emerald-700' };
}

function formatReadableDate(iso?: string | null): string {
  if (!iso) return 'Sin límite';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Sin límite';
  return d.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminPromotionsPage() {
  const { adminFetch } = useAuth();
  const [items, setItems] = useState<PromotionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<PromoFormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/admin/promotions');
      const data = await res.json();
      setItems(Array.isArray(data) ? data : []);
    } catch {
      setError('No se pudieron cargar las promociones.');
    } finally {
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  function openNew() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError(null);
    setNotice(null);
    setUploadNotice(null);
    setFormOpen(true);
  }

  function openEdit(item: PromotionItem) {
    setEditingId(item.id);
    setForm({
      kicker: item.kicker,
      title: item.title,
      subtitle: item.subtitle,
      highlight: item.highlight ?? '',
      imageUrl: item.imageUrl ?? '',
      ctaLabel: item.ctaLabel || 'Solicitar esta promoción',
      secondaryCtaLabel: item.secondaryCtaLabel ?? '',
      startsAt: toInputDateTime(item.startsAt),
      endsAt: toInputDateTime(item.endsAt),
      isActive: item.isActive,
      sortOrder: String(item.sortOrder ?? 0),
    });
    setError(null);
    setNotice(null);
    setUploadNotice(null);
    setFormOpen(true);
  }

  async function handleImageUpload(file: File) {
    setUploading(true);
    setError(null);
    setUploadNotice(null);
    try {
      const url = await uploadAdminImage(adminFetch, file, 'promotions');
      setForm((prev) => ({ ...prev, imageUrl: url }));
      if (editingId !== null) {
        const res = await adminFetch(`/api/admin/promotions/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageUrl: url }),
        });
        if (!res.ok) throw new Error('La fotografía subió, pero no se pudo guardar en la promoción.');
        await load();
        setUploadNotice('Fotografía optimizada, subida y guardada automáticamente.');
      } else {
        setUploadNotice('Fotografía subida al servidor. Pulsa «Crear promoción» para publicar.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error subiendo fotografía.');
    } finally {
      setUploading(false);
    }
  }

  async function handleDriveImported(url: string) {
    setError(null);
    setForm((prev) => ({ ...prev, imageUrl: url }));
    if (editingId !== null) {
      const res = await adminFetch(`/api/admin/promotions/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: url }),
      });
      if (!res.ok) {
        setError('La fotografía se importó, pero no se pudo guardar en la promoción.');
        return;
      }
      await load();
      setUploadNotice('Fotografía importada desde Google Drive y guardada automáticamente.');
    } else {
      setUploadNotice('Fotografía importada desde Google Drive. Pulsa «Crear promoción» para publicar.');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (form.startsAt && form.endsAt && new Date(form.startsAt) > new Date(form.endsAt)) {
      setError('La fecha de finalización debe ser posterior a la fecha de inicio.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        kicker: form.kicker.trim() || 'Promoción de la Semana',
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        highlight: form.highlight.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
        ctaLabel: form.ctaLabel.trim() || 'Solicitar esta promoción',
        secondaryCtaLabel: form.secondaryCtaLabel.trim() || null,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
        isActive: form.isActive,
        sortOrder: Number(form.sortOrder) || 0,
      };

      const url = editingId ? `/api/admin/promotions/${editingId}` : '/api/admin/promotions';
      const method = editingId ? 'PATCH' : 'POST';

      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar la promoción.');

      setFormOpen(false);
      setEditingId(null);
      setNotice(editingId ? 'Promoción actualizada correctamente.' : 'Promoción creada correctamente.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando promoción.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(item: PromotionItem) {
    try {
      const res = await adminFetch(`/api/admin/promotions/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !item.isActive }),
      });
      if (!res.ok) throw new Error('No se pudo actualizar el estado.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error actualizando promoción.');
    }
  }

  async function handleDelete(item: PromotionItem) {
    try {
      const res = await adminFetch(`/api/admin/promotions/${item.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('No se pudo eliminar la promoción.');
      setNotice('Promoción eliminada.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error eliminando promoción.');
    }
  }

  return (
    <AdminShell title="Promociones">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl text-[#3D241C]">Promociones dinámicas</h1>
            <p className="text-sm text-[#6D5851] mt-1">
              Crea, programa por fechas, activa o pausa campañas. Las promociones vencidas o fuera de fecha se ocultan automáticamente al público.
            </p>
          </div>
          <button
            type="button"
            onClick={openNew}
            className="btn-brand-sky px-5 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Nueva promoción
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
            {notice}
          </div>
        )}

        {formOpen && (
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-[#C59B5F]/30 p-6 space-y-5 shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-[#C59B5F]/20 pb-3">
              <h2 className="font-serif text-2xl text-[#3D241C]">
                {editingId ? 'Editar promoción' : 'Crear nueva promoción'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="text-xs text-[#6D5851] hover:text-[#3D241C] px-3 py-1.5 cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Etiqueta superior *
                </label>
                <input
                  type="text"
                  required
                  value={form.kicker}
                  onChange={(e) => setForm({ ...form, kicker: e.target.value })}
                  placeholder="Promoción de la Semana"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Destacado / Beneficio corto (opcional)
                </label>
                <input
                  type="text"
                  value={form.highlight}
                  onChange={(e) => setForm({ ...form, highlight: e.target.value })}
                  placeholder="Ej. Cupos limitados · Detalle incluido"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                Título de la promoción *
              </label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ej. Edición especial de temporada"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                Descripción comercial *
              </label>
              <textarea
                rows={3}
                required
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="Describe los detalles, sabores o beneficios de esta campaña..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
              />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Texto del botón principal *
                </label>
                <input
                  type="text"
                  required
                  value={form.ctaLabel}
                  onChange={(e) => setForm({ ...form, ctaLabel: e.target.value })}
                  placeholder="Solicitar esta promoción"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Texto del botón secundario (opcional)
                </label>
                <input
                  type="text"
                  value={form.secondaryCtaLabel}
                  onChange={(e) => setForm({ ...form, secondaryCtaLabel: e.target.value })}
                  placeholder="Explorar catálogos (vacío para ocultar)"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Fecha y hora de inicio (opcional)
                </label>
                <input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Fecha y hora de cierre (opcional)
                </label>
                <input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851] mb-1.5">
                  Orden de aparición
                </label>
                <input
                  type="number"
                  min={0}
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-12 gap-4 items-center pt-1">
              <div className="md:col-span-8 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6D5851]">
                  Fotografía de la promoción (recomendado 1200 x 900 px · máx. 5 MB)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg border border-[#C59B5F]/35 bg-[#FDFBFA] hover:bg-[#F6F0EE] text-xs font-semibold text-[#3D241C] cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Optimizando y subiendo...' : 'Subir fotografía'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      disabled={uploading}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        if (f) handleImageUpload(f);
                      }}
                    />
                  </label>
                  <DriveImagePickerButton
                    folder="promotions"
                    disabled={uploading}
                    onImported={handleDriveImported}
                  />
                  {uploadNotice && !uploading && (
                    <span className="text-xs text-emerald-700 inline-flex items-center gap-1 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {uploadNotice}
                    </span>
                  )}
                  {form.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, imageUrl: '' })}
                      className="text-xs text-rose-700 hover:underline cursor-pointer"
                    >
                      Quitar fotografía
                    </button>
                  )}
                </div>
              </div>
              <div className="md:col-span-4">
                {form.imageUrl ? (
                  <img
                    src={form.imageUrl}
                    alt="Vista previa promoción"
                    className="h-28 w-full object-cover rounded-xl border border-[#C59B5F]/30"
                  />
                ) : (
                  <div className="h-28 w-full rounded-xl border border-dashed border-[#C59B5F]/40 bg-[#FDFBFA] flex items-center justify-center text-xs text-[#6D5851]">
                    Sin fotografía
                  </div>
                )}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm text-[#3D241C] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="w-4 h-4 accent-[#3D241C]"
              />
              <span>Promoción habilitada (se mostrará automáticamente dentro del rango de fechas)</span>
            </label>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="px-5 py-2.5 rounded-lg border border-[#C59B5F]/35 text-xs font-semibold uppercase tracking-wider text-[#6D5851] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="btn-brand-sky px-6 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60"
              >
                {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear promoción'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-[#C59B5F]/25 p-8 text-sm text-[#6D5851]">
            Cargando promociones...
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#C59B5F]/25 p-10 text-center space-y-3">
            <p className="font-serif text-2xl text-[#3D241C]">Aún no hay promociones registradas</p>
            <p className="text-sm text-[#6D5851] max-w-md mx-auto">
              Crea una promoción semanal o de temporada para destacarla en la portada de tu sitio web.
            </p>
            <button
              type="button"
              onClick={openNew}
              className="btn-brand-sky px-5 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Crear primera promoción
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {items.map((item) => {
              const status = getPromoStatus(item);
              const StatusIcon = status.icon;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-[#C59B5F]/25 p-4 sm:p-5 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between"
                >
                  <div className="flex flex-col sm:flex-row gap-4 items-start min-w-0 flex-1">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full sm:w-32 h-24 rounded-xl object-cover border border-[#C59B5F]/25 shrink-0"
                      />
                    ) : (
                      <div className="w-full sm:w-32 h-24 rounded-xl bg-[#F6F0EE] border border-[#C59B5F]/25 flex items-center justify-center text-xs text-[#6D5851] shrink-0">
                        Sin foto
                      </div>
                    )}

                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <span className={`inline-flex items-center gap-1.5 font-semibold ${status.tone}`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {status.label}
                        </span>
                        <span aria-hidden="true" className="text-[#C59B5F]">·</span>
                        <span className="uppercase tracking-wider text-[#6D5851] font-medium">
                          {item.kicker}
                        </span>
                        {item.highlight && (
                          <>
                            <span aria-hidden="true" className="text-[#C59B5F]">·</span>
                            <span className="text-[#6D5851]">{item.highlight}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-serif text-xl text-[#3D241C]">{item.title}</h3>
                      <p className="text-sm text-[#6D5851] line-clamp-2">{item.subtitle}</p>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#6D5851] pt-1">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-[#C59B5F]" />
                          Inicio: {formatReadableDate(item.startsAt)}
                        </span>
                        <span>Fin: {formatReadableDate(item.endsAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 w-full md:w-auto justify-end">
                    <button
                      type="button"
                      onClick={() => toggleActive(item)}
                      className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#C59B5F]/35 text-xs font-medium text-[#3D241C] hover:bg-[#F6F0EE] cursor-pointer"
                    >
                      {item.isActive ? 'Desactivar' : 'Activar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="px-3.5 py-2 min-h-[40px] rounded-lg border border-[#1DB5ED]/35 btn-brand-sky text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className="p-2 min-h-[40px] min-w-[40px] rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                      aria-label={`Eliminar promoción ${item.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
