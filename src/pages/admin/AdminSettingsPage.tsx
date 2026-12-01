import { useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { MapPin, Search, Sparkles } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { useAuth } from '../../lib/auth-context';

const DEFAULT_MAP_CENTER = { lat: -3.99313, lng: -79.20422 };

function AdminLocationPicker({
  apiKey,
  lat,
  lng,
  onSelectCoords,
}: {
  apiKey: string;
  lat: number | null;
  lng: number | null;
  onSelectCoords: (nextLat: number, nextLng: number) => void;
}) {
  const hasCoords = lat !== null && lng !== null;
  const initial = hasCoords ? { lat, lng } : DEFAULT_MAP_CENTER;
  const [center, setCenter] = useState(initial);
  const [zoom, setZoom] = useState(hasCoords ? 16 : 14);

  useEffect(() => {
    if (lat !== null && lng !== null) {
      setCenter({ lat, lng });
      setZoom((prev) => (prev < 15 ? 16 : prev));
    }
  }, [lat, lng]);

  if (!apiKey) {
    return (
      <div className="h-64 rounded-xl border border-[#C59B5F]/30 bg-brand-wash flex items-center justify-center p-6 text-center text-sm text-[#6D5851]">
        Ingresa la dirección y coordenadas manualmente o configura la clave de Google Maps para ver
        el selector interactivo.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="h-72 w-full rounded-xl overflow-hidden border border-[#C59B5F]/35 bg-[#F6F0EE]">
        <APIProvider apiKey={apiKey} language="es" libraries={['marker']}>
          <GoogleMap
            mapId="DEMO_MAP_ID"
            center={center}
            zoom={zoom}
            onCameraChanged={(ev) => {
              setCenter(ev.detail.center);
              setZoom(ev.detail.zoom);
            }}
            onClick={(ev) => {
              const pt = ev.detail?.latLng;
              if (pt) {
                onSelectCoords(Number(pt.lat.toFixed(6)), Number(pt.lng.toFixed(6)));
              }
            }}
            gestureHandling="greedy"
            internalUsageAttributionIds={['gmp_git_agentskills_v1']}
            style={{ width: '100%', height: '100%' }}
          >
            {hasCoords && (
              <AdvancedMarker
                position={{ lat, lng }}
                draggable
                title="Arrastra para ajustar la ubicación exacta"
                onDragEnd={(ev) => {
                  const raw = ev.latLng;
                  if (!raw) return;
                  const nextLat = typeof raw.lat === 'function' ? raw.lat() : Number(raw.lat);
                  const nextLng = typeof raw.lng === 'function' ? raw.lng() : Number(raw.lng);
                  if (Number.isFinite(nextLat) && Number.isFinite(nextLng)) {
                    onSelectCoords(Number(nextLat.toFixed(6)), Number(nextLng.toFixed(6)));
                  }
                }}
              >
                <Pin background="#EC6BA9" borderColor="#3D241C" glyphColor="#FDFBFA" scale={1.15} />
              </AdvancedMarker>
            )}
          </GoogleMap>
        </APIProvider>
      </div>
      <p className="text-xs text-[#6D5851]">
        Haz clic en cualquier punto del mapa o arrastra el marcador rosa para fijar la ubicación
        exacta de tu pastelería.
      </p>
    </div>
  );
}

export function AdminSettingsPage() {
  const { adminFetch } = useAuth();
  const [form, setForm] = useState<Record<string, string>>({});
  const [promoActive, setPromoActive] = useState(true);
  const [mapsApiKey, setMapsApiKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mapNotice, setMapNotice] = useState<string | null>(null);

  useEffect(() => {
    adminFetch('/api/admin/settings')
      .then((r) => r.json())
      .then((d) => {
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(d ?? {})) {
          if (k === 'promoActive' || k === 'storyImages') continue;
          if (k === 'mapsApiKey') {
            setMapsApiKey(v ? String(v) : '');
            continue;
          }
          clean[k] = v !== null && v !== undefined ? String(v) : '';
        }
        setPromoActive(d?.promoActive !== false);
        setForm(clean);
        setLoading(false);
      })
      .catch(() => {
        setError('No se pudo cargar la configuración');
        setLoading(false);
      });
  }, [adminFetch]);

  async function uploadBrandImage(
    field: 'logoUrl' | 'heroImageUrl' | 'promoImageUrl',
    file?: File
  ) {
    if (!file) return;
    setError(null);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('folder', 'brand');
    const res = await adminFetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || 'No se pudo subir la imagen');
      return;
    }
    if (data.url) {
      setForm((prev) => ({ ...prev, [field]: data.url }));
    }
  }

  async function handleGeocodeAddress() {
    const queryAddress = (form.mapAddress || form.address || '').trim();
    if (!queryAddress) {
      setError('Escribe primero una dirección para buscarla en Google Maps.');
      return;
    }
    setError(null);
    setMapNotice(null);
    setGeocoding(true);
    try {
      const res = await adminFetch('/api/admin/geocode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: queryAddress }),
      });
      const data = await res.json();
      if (res.status === 429 || data.quotaExceeded) {
        window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
      }
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo ubicar la dirección');
      }
      setForm((prev) => ({
        ...prev,
        mapAddress: prev.mapAddress || data.formattedAddress || queryAddress,
        mapLat: String(data.lat),
        mapLng: String(data.lng),
      }));
      setMapNotice(
        `Ubicación encontrada: ${data.formattedAddress || queryAddress}. Puedes ajustar el marcador haciendo clic en el mapa.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo buscar la dirección');
    } finally {
      setGeocoding(false);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaved(false);
    setSaving(true);
    setError(null);
    try {
      const res = await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          promoActive,
        }),
      });
      if (!res.ok) throw new Error('No se pudieron guardar los cambios');
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error guardando configuración');
    } finally {
      setSaving(false);
    }
  }

  const bind = (key: string) => ({
    value: form[key] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  const parsedLat =
    form.mapLat !== undefined && form.mapLat !== '' && Number.isFinite(Number(form.mapLat))
      ? Number(form.mapLat)
      : null;
  const parsedLng =
    form.mapLng !== undefined && form.mapLng !== '' && Number.isFinite(Number(form.mapLng))
      ? Number(form.mapLng)
      : null;

  const effectiveMapsKey =
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || mapsApiKey || '';

  return (
    <AdminShell title="Web y Configuración">
      {loading ? (
        <div className="h-96 bg-white rounded-xl border border-[#C59B5F]/20 animate-pulse" />
      ) : (
        <form
          onSubmit={save}
          className="space-y-8 bg-[#FDFBFA] p-6 md:p-8 rounded-2xl border border-[#C59B5F]/25"
        >
          <div>
            <h1 className="font-serif text-3xl text-[#3D241C]">
              Contenido Web y Configuración Comercial
            </h1>
            <p className="text-sm text-[#6D5851] mt-1">
              Los cambios realizados aquí actualizan inmediatamente la página pública.
            </p>
          </div>

          {saved && (
            <p className="p-3.5 rounded-lg bg-brand-wash border border-[#1DB5ED]/45 text-sm text-[#3D241C]">
              Cambios publicados correctamente en la página web.
            </p>
          )}
          {error && (
            <p className="p-3.5 rounded-lg bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C]">
              {error}
            </p>
          )}

          {/* Información comercial */}
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Nombre comercial
              </label>
              <input
                {...bind('businessName')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                WhatsApp comercial (código país + número, sin +)
              </label>
              <input
                {...bind('whatsappNumber')}
                placeholder="Ej: 593991234567"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Instagram URL
              </label>
              <input
                {...bind('instagramUrl')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Facebook URL
              </label>
              <input
                {...bind('facebookUrl')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Correo de contacto público
              </label>
              <input
                {...bind('contactEmail')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Horarios de atención
              </label>
              <input
                {...bind('businessHours')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
              Dirección comercial
            </label>
            <input
              {...bind('address')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
            />
          </div>

          {/* Imágenes de marca */}
          <div className="grid md:grid-cols-2 gap-5 pt-4 border-t border-[#C59B5F]/20">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
                Logotipo
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => uploadBrandImage('logoUrl', e.target.files?.[0])}
                className="text-xs text-[#6D5851]"
              />
              {form.logoUrl && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={form.logoUrl}
                    alt="Logo"
                    referrerPolicy="no-referrer"
                    className="h-12 object-contain"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, logoUrl: '' }))}
                    className="text-xs underline text-[#6D5851] cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              )}
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1.5">
                Fotografía principal (Hero Banner)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => uploadBrandImage('heroImageUrl', e.target.files?.[0])}
                className="text-xs text-[#6D5851]"
              />
              {form.heroImageUrl && (
                <div className="mt-2 flex items-center gap-2">
                  <img
                    src={form.heroImageUrl}
                    alt="Hero"
                    referrerPolicy="no-referrer"
                    className="h-16 w-20 rounded-lg object-cover border border-[#C59B5F]/25"
                  />
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, heroImageUrl: '' }))}
                    className="text-xs underline text-[#6D5851] cursor-pointer"
                  >
                    Quitar
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Promoción de la semana */}
          <div
            id="promocion"
            className="p-5 md:p-6 rounded-2xl bg-promo-wash border border-[#C59B5F]/30 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Sparkles className="w-5 h-5 text-[#EC6BA9] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-serif text-2xl text-[#3D241C]">Promoción de la Semana</h2>
                  <p className="text-xs text-[#6D5851] mt-0.5">
                    Aparece destacada debajo de la portada principal.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#3D241C] bg-white/80 px-3.5 py-2 rounded-lg border border-[#C59B5F]/25 cursor-pointer">
                <input
                  type="checkbox"
                  checked={promoActive}
                  onChange={(e) => setPromoActive(e.target.checked)}
                />
                <span>Mostrar en la portada</span>
              </label>
            </div>

            <div className="grid md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-4 space-y-2.5">
                <label className="block text-xs uppercase tracking-wider text-[#6D5851]">
                  Fotografía de la promoción
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => uploadBrandImage('promoImageUrl', e.target.files?.[0])}
                  className="text-xs text-[#6D5851] w-full"
                />
                {form.promoImageUrl ? (
                  <div className="space-y-2">
                    <img
                      src={form.promoImageUrl}
                      alt="Promoción de la semana"
                      referrerPolicy="no-referrer"
                      className="w-full h-44 rounded-xl object-cover border border-[#C59B5F]/30 bg-white"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, promoImageUrl: '' }))}
                      className="text-xs underline text-[#6D5851] cursor-pointer"
                    >
                      Quitar fotografía
                    </button>
                  </div>
                ) : (
                  <div className="h-36 rounded-xl border border-dashed border-[#C59B5F]/40 bg-white/70 flex items-center justify-center p-4 text-center text-xs text-[#6D5851]">
                    Sube una fotografía llamativa para la promoción semanal
                  </div>
                )}
              </div>

              <div className="md:col-span-8 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                      Etiqueta superior
                    </label>
                    <input
                      {...bind('promoKicker')}
                      placeholder="Ej: Promoción de la Semana"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                      Detalle destacado (opcional)
                    </label>
                    <input
                      {...bind('promoHighlight')}
                      placeholder="Ej: Cupos limitados · Esta semana"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                    Titular de la promoción
                  </label>
                  <input
                    {...bind('promoTitle')}
                    placeholder="Ej: Edición especial de temporada para tu celebración"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                    Descripción / Beneficio
                  </label>
                  <textarea
                    {...bind('promoSubtitle')}
                    rows={3}
                    placeholder="Describe el beneficio o detalle especial de la promoción semanal..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Ubicación con Google Maps */}
          <div
            id="ubicacion"
            className="p-5 md:p-6 rounded-2xl bg-brand-wash border border-[#C59B5F]/30 space-y-5"
          >
            <div className="flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-[#1DB5ED] shrink-0 mt-0.5" />
              <div>
                <h2 className="font-serif text-2xl text-[#3D241C]">Ubicación en Google Maps</h2>
                <p className="text-xs text-[#6D5851] mt-0.5">
                  Configura la dirección o marca el punto exacto en el mapa que se muestra al final
                  de la página pública.
                </p>
              </div>
            </div>

            {mapNotice && (
              <p className="p-3 rounded-lg bg-white/90 border border-[#1DB5ED]/40 text-xs text-[#3D241C]">
                {mapNotice}
              </p>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                  Título de la sección
                </label>
                <input
                  {...bind('mapPlaceTitle')}
                  placeholder="Ej: Visítanos en nuestro taller"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                  Dirección visible en el mapa
                </label>
                <div className="flex gap-2">
                  <input
                    {...bind('mapAddress')}
                    placeholder="Ej: Loja, 18 de Noviembre 211-11 y Mercadillo"
                    className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                  />
                  <button
                    type="button"
                    onClick={handleGeocodeAddress}
                    disabled={geocoding}
                    className="btn-brand-sky px-4 py-2.5 rounded-lg text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{geocoding ? 'Buscando...' : 'Ubicar'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 md:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                  Latitud
                </label>
                <input
                  {...bind('mapLat')}
                  placeholder="-3.993130"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                  Longitud
                </label>
                <input
                  {...bind('mapLng')}
                  placeholder="-79.204220"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm((p) => ({
                    ...p,
                    mapAddress: p.address || p.mapAddress || '',
                  }))
                }
                className="px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white hover:bg-[#F6F0EE] text-xs font-medium text-[#3D241C] cursor-pointer"
              >
                Copiar dirección comercial
              </button>
              <button
                type="button"
                onClick={() => setForm((p) => ({ ...p, mapLat: '', mapLng: '' }))}
                className="px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white hover:bg-[#FCEAF2] text-xs font-medium text-[#6D5851] cursor-pointer"
              >
                Limpiar coordenadas
              </button>
            </div>

            <AdminLocationPicker
              apiKey={effectiveMapsKey}
              lat={parsedLat}
              lng={parsedLng}
              onSelectCoords={(nextLat, nextLng) =>
                setForm((prev) => ({
                  ...prev,
                  mapLat: String(nextLat),
                  mapLng: String(nextLng),
                }))
              }
            />
          </div>

          {/* Textos editoriales */}
          <div className="space-y-4 pt-4 border-t border-[#C59B5F]/20">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Titular Hero
              </label>
              <input
                {...bind('heroTitle')}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                Subtítulo Hero
              </label>
              <textarea
                {...bind('heroSubtitle')}
                rows={2}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#C59B5F]/20">
            <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
              Correo Google autorizado para administración única
            </label>
            <input
              {...bind('authorizedAdminEmail')}
              type="email"
              className="w-full max-w-md px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="btn-brand-sky px-8 py-3.5 rounded-lg text-xs uppercase tracking-[0.18em] font-semibold transition-all cursor-pointer disabled:opacity-60"
          >
            {saving ? 'Publicando...' : 'Guardar y publicar cambios'}
          </button>
        </form>
      )}
    </AdminShell>
  );
}
