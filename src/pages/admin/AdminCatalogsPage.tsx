import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { DriveImagePickerButton } from '../../components/admin/DriveImagePicker';
import { SafeImage } from '../../components/public/SafeImage';
import { useAuth } from '../../lib/auth-context';
import { uploadAdminImage } from '../../lib/image-upload';
import type { AdminCategoryItem } from '../../types';

export function AdminCatalogsPage() {
  const { adminFetch } = useAuth();
  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminFetch('/api/admin/categories');
      if (!res.ok) throw new Error('Error cargando categorías');
      setCategories(await res.json());
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  async function uploadCover(file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploadNotice(null);
    setUploading(true);
    try {
      const url = await uploadAdminImage(adminFetch, file, 'categories');
      setCoverImageUrl(url);
      if (editingId !== null) {
        const res = await adminFetch(`/api/admin/categories/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ coverImageUrl: url }),
        });
        if (!res.ok) throw new Error('La portada subió, pero no se pudo guardar en la categoría.');
        await load();
        setUploadNotice('Portada optimizada, subida y guardada automáticamente.');
      } else {
        setUploadNotice('Portada subida al servidor. Pulsa «Guardar categoría» para publicar.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error subiendo portada');
    } finally {
      setUploading(false);
    }
  }

  async function handleDriveImported(url: string) {
    setError(null);
    setCoverImageUrl(url);
    if (editingId !== null) {
      const res = await adminFetch(`/api/admin/categories/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ coverImageUrl: url }),
      });
      if (!res.ok) {
        setError('La portada se importó, pero no se pudo guardar en la categoría.');
        return;
      }
      await load();
      setUploadNotice('Portada importada desde Google Drive y guardada automáticamente.');
    } else {
      setUploadNotice('Portada importada desde Google Drive. Pulsa «Guardar categoría» para publicar.');
    }
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setCoverImageUrl('');
    setUploadNotice(null);
  }

  async function saveCategory(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const url = editingId ? `/api/admin/categories/${editingId}` : '/api/admin/categories';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: description || null,
          coverImageUrl: coverImageUrl || null,
          ...(editingId ? {} : { sortOrder: categories.length + 1 }),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar');
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando categoría');
    } finally {
      setSaving(false);
    }
  }

  async function move(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= categories.length) return;
    const copy = [...categories];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item);
    setCategories(copy);
    await adminFetch('/api/admin/categories/reorder', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderedIds: copy.map((c) => c.id) }),
    });
  }

  async function toggleActive(c: AdminCategoryItem) {
    await adminFetch(`/api/admin/categories/${c.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !c.isActive }),
    });
    await load();
  }

  async function remove(id: number) {
    setError(null);
    const res = await adminFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'No se pudo eliminar');
      setConfirmDeleteId(null);
      return;
    }
    setConfirmDeleteId(null);
    await load();
  }

  return (
    <AdminShell title="Catálogos">
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-3xl text-[#3D241C]">Gestión de Catálogos</h1>
          <p className="text-sm text-[#6D5851] mt-1">
            Organiza las categorías públicas, portadas y orden de aparición.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C]">
            {error}
          </div>
        )}

        <form
          onSubmit={saveCategory}
          className="bg-white p-6 rounded-xl border border-[#C59B5F]/25 space-y-4"
        >
          <h2 className="font-serif text-2xl text-[#3D241C]">
            {editingId ? 'Editar categoría' : 'Nueva categoría'}
          </h2>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
              Nombre de categoría *
            </label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-4 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm text-[#3D241C]"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
              Descripción editorial
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm text-[#3D241C]"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
              Fotografía de portada
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                disabled={uploading}
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  uploadCover(file);
                }}
                className="text-sm text-[#6D5851]"
              />
              <DriveImagePickerButton
                folder="categories"
                disabled={uploading}
                onImported={handleDriveImported}
              />
            </div>
            {uploading && (
              <p className="text-xs text-[#6D5851] mt-1.5">
                Optimizando y subiendo portada al servidor...
              </p>
            )}
            {uploadNotice && !uploading && (
              <p className="text-xs text-emerald-700 mt-1.5 inline-flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {uploadNotice}
              </p>
            )}
            {coverImageUrl && (
              <div className="mt-3 flex items-center gap-3">
                <img
                  src={coverImageUrl}
                  alt="Portada"
                  referrerPolicy="no-referrer"
                  className="h-20 w-28 rounded-lg object-cover border border-[#C59B5F]/30"
                />
                <button
                  type="button"
                  onClick={() => setCoverImageUrl('')}
                  className="text-xs underline text-[#6D5851] cursor-pointer"
                >
                  Quitar portada
                </button>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || uploading}
              className="btn-brand-sky px-6 py-2.5 rounded-lg disabled:opacity-60 text-xs uppercase tracking-wider font-semibold cursor-pointer"
            >
              {uploading
                ? 'Subiendo portada...'
                : saving
                ? 'Guardando...'
                : editingId
                ? 'Actualizar categoría'
                : 'Guardar categoría'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-6 py-2.5 rounded-lg border border-[#C59B5F]/40 text-xs uppercase tracking-wider cursor-pointer"
              >
                Cancelar
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-20 bg-white rounded-xl border border-[#C59B5F]/20 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {categories.map((c, idx) => (
              <div
                key={c.id}
                className="bg-white p-4 rounded-xl border border-[#C59B5F]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div className="w-20 h-14 rounded-lg overflow-hidden bg-[#F6F0EE] shrink-0">
                    <SafeImage src={c.coverImageUrl} alt={c.name} fallbackTitle={c.name} compact />
                  </div>
                  <div>
                    <p className="font-serif text-xl text-[#3D241C]">{c.name}</p>
                    <p className="text-xs text-[#6D5851] tabular-nums">
                      {c.productCount} {c.productCount === 1 ? 'producto' : 'productos'} ·{' '}
                      {c.isActive ? 'Activa' : 'Inactiva'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => move(idx, -1)}
                    disabled={idx === 0}
                    className="px-2.5 py-1.5 border border-[#C59B5F]/35 rounded-lg disabled:opacity-40 cursor-pointer"
                    aria-label="Subir orden"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(idx, 1)}
                    disabled={idx === categories.length - 1}
                    className="px-2.5 py-1.5 border border-[#C59B5F]/35 rounded-lg disabled:opacity-40 cursor-pointer"
                    aria-label="Bajar orden"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleActive(c)}
                    className="px-3 py-1.5 border border-[#C59B5F]/35 rounded-lg cursor-pointer"
                  >
                    {c.isActive ? 'Desactivar' : 'Activar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(c.id);
                      setName(c.name);
                      setDescription(c.description ?? '');
                      setCoverImageUrl(c.coverImageUrl ?? '');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="btn-brand-sky px-3 py-1.5 rounded-lg cursor-pointer"
                  >
                    Editar
                  </button>
                  {confirmDeleteId === c.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => remove(c.id)}
                        className="btn-brand-rose px-3 py-1.5 font-semibold rounded-lg cursor-pointer"
                      >
                        Confirmar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-1.5 border border-[#C59B5F]/35 rounded-lg cursor-pointer"
                      >
                        No
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(c.id)}
                      className="btn-brand-rose px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Eliminar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
