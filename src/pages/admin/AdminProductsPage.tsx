import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { DriveImagePickerButton } from '../../components/admin/DriveImagePicker';
import { SafeImage } from '../../components/public/SafeImage';
import { useAuth } from '../../lib/auth-context';
import { uploadAdminImage } from '../../lib/image-upload';
import type { AdminCategoryItem, AdminProductItem } from '../../types';

export function AdminProductsPage() {
  const { adminFetch } = useAuth();
  const [products, setProducts] = useState<AdminProductItem[]>([]);
  const [categories, setCategories] = useState<AdminCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(0);
  const [isPublished, setIsPublished] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [filterCatId, setFilterCatId] = useState<string>('ALL');

  const load = useCallback(async () => {
    try {
      const [pRes, cRes] = await Promise.all([
        adminFetch('/api/admin/products'),
        adminFetch('/api/admin/categories'),
      ]);
      if (!pRes.ok || !cRes.ok) throw new Error('Error cargando productos');
      const pData = (await pRes.json()) as AdminProductItem[];
      const cData = (await cRes.json()) as AdminCategoryItem[];
      setProducts(pData);
      setCategories(cData);
      setCategoryId((prev) => prev || cData[0]?.id || 0);
      setLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
      setLoading(false);
    }
  }, [adminFetch]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleFileUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError(null);
    setUploadNotice(null);
    const uploaded: string[] = [];
    try {
      for (const file of Array.from(files)) {
        const url = await uploadAdminImage(adminFetch, file, 'products');
        uploaded.push(url);
      }
      const nextUrls = [...imageUrls, ...uploaded];
      setImageUrls(nextUrls);

      if (editingId !== null) {
        const res = await adminFetch(`/api/admin/products/${editingId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageUrls: nextUrls }),
        });
        if (!res.ok) throw new Error('Las fotos subieron, pero no se pudieron guardar en el producto.');
        await load();
        setUploadNotice('Fotografías optimizadas, subidas y publicadas automáticamente.');
      } else {
        setUploadNotice('Fotografías subidas al servidor. Pulsa «Guardar producto» para publicar.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error subiendo imagen');
    } finally {
      setUploading(false);
    }
  }

  async function handleDriveImported(uploadedUrl: string) {
    setError(null);
    const nextUrls = [...imageUrls, uploadedUrl];
    setImageUrls(nextUrls);
    if (editingId !== null) {
      const res = await adminFetch(`/api/admin/products/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrls: nextUrls }),
      });
      if (!res.ok) {
        setError('La foto se importó, pero no se pudo guardar en el producto.');
        return;
      }
      await load();
      setUploadNotice('Fotografía importada desde Google Drive y publicada.');
    } else {
      setUploadNotice('Fotografía importada desde Google Drive. Pulsa «Guardar producto» para publicar.');
    }
  }

  async function removeImageAt(index: number) {
    const nextUrls = imageUrls.filter((_, i) => i !== index);
    setImageUrls(nextUrls);
    if (editingId !== null) {
      setError(null);
      const res = await adminFetch(`/api/admin/products/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrls: nextUrls }),
      });
      if (res.ok) {
        await load();
        setUploadNotice('Galería del producto actualizada en el servidor.');
      }
    }
  }

  function resetForm() {
    setEditingId(null);
    setName('');
    setDescription('');
    setIsPublished(true);
    setIsFeatured(false);
    setImageUrls([]);
    setUploadNotice(null);
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = { name, description, categoryId, isPublished, isFeatured, imageUrls };
      const url = editingId ? `/api/admin/products/${editingId}` : '/api/admin/products';
      const method = editingId ? 'PATCH' : 'POST';
      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'No se pudo guardar el producto');
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al guardar');
    } finally {
      setSaving(false);
    }
  }

  function startEdit(p: AdminProductItem) {
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description);
    setCategoryId(p.categoryId);
    setIsPublished(p.isPublished);
    setIsFeatured(p.isFeatured);
    setImageUrls(p.images.map((i) => i.url));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function toggleFlag(id: number, field: 'isPublished' | 'isFeatured', val: boolean) {
    const res = await adminFetch(`/api/admin/products/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: val }),
    });
    if (res.ok) await load();
  }

  async function removeProduct(id: number) {
    const res = await adminFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setConfirmDeleteId(null);
      await load();
    }
  }

  const visibleProducts =
    filterCatId === 'ALL'
      ? products
      : products.filter((p) => String(p.categoryId) === filterCatId);

  return (
    <AdminShell title="Productos">
      <div className="space-y-8">
        <div>
          <h1 className="font-serif text-3xl text-[#3D241C]">Gestión de Productos</h1>
          <p className="text-sm text-[#6D5851] mt-1">
            Publica fotografías reales, clasifícalas por categoría y edita sus descripciones (sin
            precios públicos).
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C]">
            {error}
          </div>
        )}

        <form
          onSubmit={saveProduct}
          className="bg-white p-6 rounded-xl border border-[#C59B5F]/25 space-y-5"
        >
          <h2 className="font-serif text-2xl text-[#3D241C]">
            {editingId ? 'Editar creación' : 'Nueva creación'}
          </h2>

          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
                Nombre del pastel *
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
                Categoría *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                required
                className="w-full px-4 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm bg-white text-[#3D241C]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
              Descripción comercial (sin precios) *
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              rows={3}
              className="w-full px-4 py-2.5 rounded-lg border border-[#C59B5F]/35 text-sm text-[#3D241C]"
            />
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-[#3D241C]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
              />
              <span>Publicado en el catálogo</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
              />
              <span>Destacado en portada</span>
            </label>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-2">
              Fotografías reales (computadora o celular)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="file"
                multiple
                disabled={uploading}
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const selected = e.target.files;
                  handleFileUpload(selected);
                  e.target.value = '';
                }}
                className="text-sm text-[#6D5851]"
              />
              <DriveImagePickerButton
                folder="products"
                disabled={uploading}
                onImported={handleDriveImported}
              />
            </div>
            {uploading && (
              <p className="text-xs text-[#6D5851] mt-1.5">
                Optimizando y subiendo imágenes al servidor...
              </p>
            )}
            {uploadNotice && !uploading && (
              <p className="text-xs text-emerald-700 mt-1.5 inline-flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {uploadNotice}
              </p>
            )}
            {imageUrls.length > 0 && (
              <div className="flex flex-wrap gap-3 mt-3">
                {imageUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative w-20 h-20 rounded-lg overflow-hidden border border-[#C59B5F]/30"
                  >
                    <img
                      src={url}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImageAt(idx)}
                      className="absolute top-1 right-1 bg-black/75 text-white text-xs px-1.5 py-0.5 rounded cursor-pointer"
                      aria-label="Quitar imagen"
                    >
                      x
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || uploading}
              className="btn-brand-sky px-6 py-2.5 rounded-lg disabled:opacity-60 text-xs uppercase tracking-wider font-semibold cursor-pointer"
            >
              {saving ? 'Guardando...' : editingId ? 'Actualizar producto' : 'Guardar producto'}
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

        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-2xl text-[#3D241C]">
            Catálogo registrado (<span className="tabular-nums">{visibleProducts.length}</span>)
          </h2>
          <select
            value={filterCatId}
            onChange={(e) => setFilterCatId(e.target.value)}
            className="px-3.5 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
          >
            <option value="ALL">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 bg-white rounded-xl border border-[#C59B5F]/20 animate-pulse" />
            ))}
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="bg-white p-10 rounded-xl border border-[#C59B5F]/25 text-center text-sm text-[#6D5851]">
            Aún no hay productos creados. Utiliza el formulario superior para agregar tu primera
            creación con fotografías reales.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleProducts.map((p) => (
              <article
                key={p.id}
                className="bg-white rounded-xl border border-[#C59B5F]/25 overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-[#F6F0EE]">
                  <SafeImage
                    src={p.images[0]?.url}
                    alt={p.name}
                    fallbackTitle={p.name}
                    compact
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs text-[#6D5851]">
                    <span>{p.category?.name}</span>
                    <span>
                      {p.isPublished ? 'Publicado' : 'Oculto'}
                      {p.isFeatured ? ' · Destacado' : ''}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl text-[#3D241C]">{p.name}</h3>
                  <p className="text-xs text-[#6D5851] flex-1 leading-relaxed">{p.description}</p>
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-[#C59B5F]/15 text-xs">
                    <button
                      type="button"
                      onClick={() => toggleFlag(p.id, 'isPublished', !p.isPublished)}
                      className="px-3 py-1.5 rounded-lg border border-[#C59B5F]/35 hover:bg-[#FDFBFA] cursor-pointer"
                    >
                      {p.isPublished ? 'Despublicar' : 'Publicar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFlag(p.id, 'isFeatured', !p.isFeatured)}
                      className="px-3 py-1.5 rounded-lg border border-[#C59B5F]/35 hover:bg-[#FDFBFA] cursor-pointer"
                    >
                      {p.isFeatured ? 'Quitar destacado' : 'Destacar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      className="btn-brand-sky px-3 py-1.5 rounded-lg cursor-pointer"
                    >
                      Editar
                    </button>
                    {confirmDeleteId === p.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => removeProduct(p.id)}
                          className="btn-brand-rose px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1.5 rounded-lg border border-[#C59B5F]/35 cursor-pointer"
                        >
                          No
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(p.id)}
                        className="btn-brand-rose px-3 py-1.5 rounded-lg cursor-pointer"
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
