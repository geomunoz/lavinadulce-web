import { useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  Map as GoogleMap,
  Pin,
} from '@vis.gl/react-google-maps';
import { CheckCircle2, MapPin, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { AdminShell } from '../../components/admin/AdminShell';
import { DriveImagePickerButton } from '../../components/admin/DriveImagePicker';
import { useAuth } from '../../lib/auth-context';
import { uploadAdminImage } from '../../lib/image-upload';
import { Link } from '../../lib/router';
import type {
  FaqItem,
  FlavorItem,
  HowToOrderStep,
  TestimonialItem,
} from '../../types';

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

const DEFAULT_STEPS: HowToOrderStep[] = [
  {
    title: '1. Explora el catálogo',
    description: 'Revisa nuestras categorías y amplía las fotografías de referencia que más te inspiren.',
  },
  {
    title: '2. Envía tu solicitud',
    description: 'Completa el formulario con tu fecha de evento, celebración, sabor, relleno y temática.',
  },
  {
    title: '3. Coordinamos por WhatsApp',
    description: 'Revisamos disponibilidad, detalles de diseño y confirmamos tu reserva personalizada.',
  },
  {
    title: '4. Retiro en nuestro local',
    description:
      'Preparamos tu pastel artesanal para la fecha acordada con entrega directa en nuestro local en Loja.',
  },
];

const ARRAY_SETTING_KEYS = new Set([
  'promoActive',
  'storyImages',
  'howToOrderSteps',
  'flavorsList',
  'sizePriceRows',
  'faqItems',
  'testimonials',
]);

export function AdminSettingsPage() {
  const { adminFetch } = useAuth();
  const [form, setForm] = useState<Record<string, string>>({});
  const [promoActive, setPromoActive] = useState(true);
  const [howToOrderSteps, setHowToOrderSteps] = useState<HowToOrderStep[]>(DEFAULT_STEPS);
  const [flavorsList, setFlavorsList] = useState<FlavorItem[]>([]);
  const [faqItems, setFaqItems] = useState<FaqItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([
    { author: '', occasion: '', quote: '' },
    { author: '', occasion: '', quote: '' },
    { author: '', occasion: '', quote: '' },
  ]);
  const [mapsApiKey, setMapsApiKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [uploadedField, setUploadedField] = useState<string | null>(null);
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
          if (ARRAY_SETTING_KEYS.has(k)) continue;
          if (k === 'mapsApiKey') {
            setMapsApiKey(v ? String(v) : '');
            continue;
          }
          clean[k] = v !== null && v !== undefined ? String(v) : '';
        }
        setPromoActive(d?.promoActive !== false);
        if (Array.isArray(d?.howToOrderSteps) && d.howToOrderSteps.length > 0) {
          setHowToOrderSteps(
            [0, 1, 2, 3].map((i) => d.howToOrderSteps[i] ?? DEFAULT_STEPS[i])
          );
        }
        if (Array.isArray(d?.flavorsList)) setFlavorsList(d.flavorsList);
        if (Array.isArray(d?.faqItems)) setFaqItems(d.faqItems);
        if (Array.isArray(d?.testimonials)) {
          setTestimonials(
            [0, 1, 2].map((i) => d.testimonials[i] ?? { author: '', occasion: '', quote: '' })
          );
        }
        setForm(clean);
        setLoading(false);
      })
      .catch(() => {
        setError('No se pudo cargar la configuración');
        setLoading(false);
      });
  }, [adminFetch]);

  async function uploadBrandImage(
    field: 'logoUrl' | 'heroImageUrl' | 'promoImageUrl' | 'aboutImageUrl',
    file?: File
  ) {
    if (!file) return;
    setError(null);
    setSaved(false);
    setUploadedField(null);
    setUploadingField(field);
    try {
      const url = await uploadAdminImage(adminFetch, file, 'brand', {
        maxDimension: field === 'logoUrl' ? 900 : 1600,
        preserveTransparency: field === 'logoUrl',
      });
      setForm((prev) => ({ ...prev, [field]: url }));
      const saveRes = await adminFetch('/api/admin/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: url }),
      });
      if (!saveRes.ok) {
        setError('La imagen se subió al servidor, pero no se pudo vincular en la configuración.');
        return;
      }
      setUploadedField(field);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo subir la imagen');
    } finally {
      setUploadingField(null);
    }
  }

  async function handleDriveBrandImported(
    field: 'logoUrl' | 'heroImageUrl' | 'promoImageUrl' | 'aboutImageUrl',
    url: string
  ) {
    setError(null);
    setSaved(false);
    setForm((prev) => ({ ...prev, [field]: url }));
    const saveRes = await adminFetch('/api/admin/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [field]: url }),
    });
    if (!saveRes.ok) {
      setError('La imagen se importó, pero no se pudo vincular en la configuración.');
      return;
    }
    setUploadedField(field);
    setSaved(true);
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
          minAdvanceDays: form.minAdvanceDays === '' ? 3 : Number(form.minAdvanceDays ?? 3),
          howToOrderSteps,
          flavorsList,
          faqItems,
          testimonials,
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
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingField !== null}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    uploadBrandImage('logoUrl', file);
                  }}
                  className="text-xs text-[#6D5851]"
                />
                <DriveImagePickerButton
                  folder="brand"
                  disabled={uploadingField !== null}
                  optimizeOptions={{ maxDimension: 900, preserveTransparency: true }}
                  onImported={(url) => handleDriveBrandImported('logoUrl', url)}
                  label="Google Drive"
                />
              </div>
              {uploadingField === 'logoUrl' && (
                <p className="text-xs text-[#6D5851] mt-1">Optimizando y subiendo logotipo al servidor...</p>
              )}
              {uploadedField === 'logoUrl' && uploadingField === null && (
                <p className="text-xs text-emerald-700 mt-1 inline-flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Subido y guardado automáticamente en la web
                </p>
              )}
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
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={uploadingField !== null}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    uploadBrandImage('heroImageUrl', file);
                  }}
                  className="text-xs text-[#6D5851]"
                />
                <DriveImagePickerButton
                  folder="brand"
                  disabled={uploadingField !== null}
                  optimizeOptions={{ maxDimension: 1600 }}
                  onImported={(url) => handleDriveBrandImported('heroImageUrl', url)}
                  label="Google Drive"
                />
              </div>
              {uploadingField === 'heroImageUrl' && (
                <p className="text-xs text-[#6D5851] mt-1">Optimizando y subiendo portada al servidor...</p>
              )}
              {uploadedField === 'heroImageUrl' && uploadingField === null && (
                <p className="text-xs text-emerald-700 mt-1 inline-flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Subida y guardada automáticamente en la portada
                </p>
              )}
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
              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href="/admin/promociones"
                  className="btn-brand-sky px-3.5 py-2 rounded-lg text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                >
                  Gestionar promociones y fechas
                </Link>
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-[#3D241C] bg-white/80 px-3.5 py-2 rounded-lg border border-[#C59B5F]/25 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={promoActive}
                    onChange={(e) => setPromoActive(e.target.checked)}
                  />
                  <span>Mostrar en la portada</span>
                </label>
              </div>
            </div>

            <div className="grid md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-4 space-y-2.5">
                <label className="block text-xs uppercase tracking-wider text-[#6D5851]">
                  Fotografía de la promoción
                </label>
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingField !== null}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      uploadBrandImage('promoImageUrl', file);
                    }}
                    className="text-xs text-[#6D5851] w-full"
                  />
                  <DriveImagePickerButton
                    folder="brand"
                    disabled={uploadingField !== null}
                    optimizeOptions={{ maxDimension: 1600 }}
                    onImported={(url) => handleDriveBrandImported('promoImageUrl', url)}
                    label="Elegir desde Google Drive"
                  />
                </div>
                {uploadingField === 'promoImageUrl' && (
                  <p className="text-xs text-[#6D5851]">Optimizando y guardando promoción...</p>
                )}
                {uploadedField === 'promoImageUrl' && uploadingField === null && (
                  <p className="text-xs text-emerald-700 inline-flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Subida y guardada automáticamente en la promoción
                  </p>
                )}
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

          {/* Textos editoriales y parámetros del formulario */}
          <div className="space-y-4 pt-4 border-t border-[#C59B5F]/20">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                  Días mínimos de anticipación (bloqueo en calendario)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  {...bind('minAdvanceDays')}
                  placeholder="3"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                  Dominio canónico SEO (opcional, ej: https://tudominio.com)
                </label>
                <input
                  {...bind('canonicalUrl')}
                  placeholder="https://lavinadulce.com"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                />
              </div>
            </div>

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

          {/* Quiénes somos */}
          <div className="p-5 md:p-6 rounded-2xl bg-white border border-[#C59B5F]/25 space-y-4">
            <h2 className="font-serif text-2xl text-[#3D241C]">Sección «Quiénes somos»</h2>
            <div className="grid md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-4 space-y-2">
                <label className="block text-xs uppercase tracking-wider text-[#6D5851]">
                  Fotografía del equipo o taller
                </label>
                <div className="space-y-2">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    disabled={uploadingField !== null}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      uploadBrandImage('aboutImageUrl', file);
                    }}
                    className="text-xs text-[#6D5851] w-full"
                  />
                  <DriveImagePickerButton
                    folder="brand"
                    disabled={uploadingField !== null}
                    optimizeOptions={{ maxDimension: 1600 }}
                    onImported={(url) => handleDriveBrandImported('aboutImageUrl', url)}
                    label="Elegir desde Google Drive"
                  />
                </div>
                {uploadingField === 'aboutImageUrl' && (
                  <p className="text-xs text-[#6D5851]">Optimizando y guardando fotografía...</p>
                )}
                {uploadedField === 'aboutImageUrl' && uploadingField === null && (
                  <p className="text-xs text-emerald-700 inline-flex items-center gap-1 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Subida y guardada automáticamente
                  </p>
                )}
                {form.aboutImageUrl && (
                  <div className="space-y-2">
                    <img
                      src={form.aboutImageUrl}
                      alt="Quiénes somos"
                      className="w-full h-36 rounded-xl object-cover border border-[#C59B5F]/25"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, aboutImageUrl: '' }))}
                      className="text-xs underline text-[#6D5851] cursor-pointer"
                    >
                      Quitar fotografía
                    </button>
                  </div>
                )}
              </div>
              <div className="md:col-span-8 space-y-3">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                    Título de la sección
                  </label>
                  <input
                    {...bind('aboutTitle')}
                    placeholder="Quiénes somos"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase tracking-wider text-[#6D5851] mb-1">
                    Texto de presentación
                  </label>
                  <textarea
                    {...bind('aboutBody')}
                    rows={4}
                    placeholder="Pega aquí la reseña o historia real de la pastelería..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Cómo pedir tu pastel (4 pasos) */}
          <div className="p-5 md:p-6 rounded-2xl bg-white border border-[#C59B5F]/25 space-y-4">
            <h2 className="font-serif text-2xl text-[#3D241C]">Cómo pedir tu pastel (4 pasos)</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {howToOrderSteps.map((step, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#FDFBFA] border border-[#C59B5F]/20 space-y-2"
                >
                  <input
                    value={step.title}
                    onChange={(e) => {
                      const next = [...howToOrderSteps];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setHowToOrderSteps(next);
                    }}
                    placeholder={`Título paso ${idx + 1}`}
                    className="w-full px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-sm font-medium text-[#3D241C]"
                  />
                  <textarea
                    value={step.description}
                    onChange={(e) => {
                      const next = [...howToOrderSteps];
                      next[idx] = { ...next[idx], description: e.target.value };
                      setHowToOrderSteps(next);
                    }}
                    rows={2}
                    placeholder={`Descripción paso ${idx + 1}`}
                    className="w-full px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Sabores y rellenos */}
          <div className="p-5 md:p-6 rounded-2xl bg-white border border-[#C59B5F]/25 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl text-[#3D241C]">Sabores y rellenos</h2>
                <p className="text-xs text-[#6D5851]">
                  Esta lista se muestra en tarjetas públicas y llena las opciones del formulario de
                  cotización.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFlavorsList((prev) => [
                    ...prev,
                    { type: 'masa', name: '', description: '' },
                  ])
                }
                className="btn-brand-sky px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar sabor o relleno
              </button>
            </div>
            {flavorsList.length === 0 ? (
              <p className="text-xs text-[#6D5851]">
                Aún no has cargado tu lista oficial de sabores y rellenos.
              </p>
            ) : (
              <div className="space-y-2.5">
                {flavorsList.map((item, idx) => (
                  <div
                    key={idx}
                    className="grid sm:grid-cols-12 gap-2.5 items-start p-3 rounded-xl bg-[#FDFBFA] border border-[#C59B5F]/20"
                  >
                    <select
                      value={item.type}
                      onChange={(e) => {
                        const next = [...flavorsList];
                        next[idx] = {
                          ...next[idx],
                          type: e.target.value === 'relleno' ? 'relleno' : 'masa',
                        };
                        setFlavorsList(next);
                      }}
                      className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                    >
                      <option value="masa">Masa / Sabor</option>
                      <option value="relleno">Relleno</option>
                    </select>
                    <input
                      value={item.name}
                      onChange={(e) => {
                        const next = [...flavorsList];
                        next[idx] = { ...next[idx], name: e.target.value };
                        setFlavorsList(next);
                      }}
                      placeholder="Nombre (ej. Torta mojada de chocolate)"
                      className="sm:col-span-4 px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                    />
                    <input
                      value={item.description}
                      onChange={(e) => {
                        const next = [...flavorsList];
                        next[idx] = { ...next[idx], description: e.target.value };
                        setFlavorsList(next);
                      }}
                      placeholder="Descripción opcional"
                      className="sm:col-span-5 px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                    />
                    <button
                      type="button"
                      aria-label="Eliminar sabor"
                      onClick={() =>
                        setFlavorsList((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="sm:col-span-1 p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer flex justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Preguntas frecuentes */}
          <div className="p-5 md:p-6 rounded-2xl bg-white border border-[#C59B5F]/25 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl text-[#3D241C]">Preguntas frecuentes</h2>
                <p className="text-xs text-[#6D5851]">
                  Si agregas preguntas aquí reemplazarán las predeterminadas.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFaqItems((prev) => [...prev, { question: '', answer: '' }])
                }
                className="btn-brand-sky px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Agregar pregunta
              </button>
            </div>
            {faqItems.map((faq, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl bg-[#FDFBFA] border border-[#C59B5F]/20 space-y-2"
              >
                <div className="flex gap-2">
                  <input
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...faqItems];
                      next[idx] = { ...next[idx], question: e.target.value };
                      setFaqItems(next);
                    }}
                    placeholder="Pregunta"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs font-medium text-[#3D241C]"
                  />
                  <button
                    type="button"
                    aria-label="Eliminar pregunta"
                    onClick={() => setFaqItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-2 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...faqItems];
                    next[idx] = { ...next[idx], answer: e.target.value };
                    setFaqItems(next);
                  }}
                  rows={2}
                  placeholder="Respuesta"
                  className="w-full px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                />
              </div>
            ))}
          </div>

          {/* 3 Testimonios editables */}
          <div className="p-5 md:p-6 rounded-2xl bg-white border border-[#C59B5F]/25 space-y-4">
            <div>
              <h2 className="font-serif text-2xl text-[#3D241C]">
                Lo que dicen nuestros clientes (3 tarjetas)
              </h2>
              <p className="text-xs text-[#6D5851]">
                Ingresa las reseñas reales enviadas por tus clientes.
              </p>
            </div>
            <div className="grid md:grid-cols-3 gap-4">
              {testimonials.map((t, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl bg-[#FDFBFA] border border-[#C59B5F]/20 space-y-2"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#845D24]">
                    Testimonio {idx + 1}
                  </p>
                  <input
                    value={t.author}
                    onChange={(e) => {
                      const next = [...testimonials];
                      next[idx] = { ...next[idx], author: e.target.value };
                      setTestimonials(next);
                    }}
                    placeholder="Nombre del cliente"
                    className="w-full px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                  />
                  <input
                    value={t.occasion}
                    onChange={(e) => {
                      const next = [...testimonials];
                      next[idx] = { ...next[idx], occasion: e.target.value };
                      setTestimonials(next);
                    }}
                    placeholder="Ocasión / evento (ej. Cumpleaños)"
                    className="w-full px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                  />
                  <textarea
                    value={t.quote}
                    onChange={(e) => {
                      const next = [...testimonials];
                      next[idx] = { ...next[idx], quote: e.target.value };
                      setTestimonials(next);
                    }}
                    rows={3}
                    placeholder="Reseña del cliente..."
                    className="w-full px-3 py-2 rounded-lg border border-[#C59B5F]/35 bg-white text-xs text-[#3D241C]"
                  />
                </div>
              ))}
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
            disabled={saving || uploadingField !== null}
            className="btn-brand-sky px-8 py-3.5 rounded-lg text-xs uppercase tracking-[0.18em] font-semibold transition-all cursor-pointer disabled:opacity-60"
          >
            {uploadingField !== null
              ? 'Subiendo imagen...'
              : saving
              ? 'Publicando...'
              : 'Guardar y publicar cambios'}
          </button>
        </form>
      )}
    </AdminShell>
  );
}
