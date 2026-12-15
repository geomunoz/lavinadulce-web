import { useCallback, useEffect, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Clock, ExternalLink, Mail, MapPin, MessageCircle } from 'lucide-react';
import type { SiteSettings } from '../../types';
import { sanitizePhoneForWa } from '../../lib/whatsapp';

interface Coordinates {
  lat: number;
  lng: number;
}

function InteractiveLocationMap({
  businessName,
  displayAddress,
  initialLat,
  initialLng,
}: {
  businessName: string;
  displayAddress: string;
  initialLat: number | null;
  initialLng: number | null;
}) {
  const placesLib = useMapsLibrary('places');
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);
  const [cameraCenter, setCameraCenter] = useState<Coordinates | null>(
    initialLat !== null && initialLng !== null ? { lat: initialLat, lng: initialLng } : null
  );
  const [zoom, setZoom] = useState(16);
  const [coords, setCoords] = useState<Coordinates | null>(
    initialLat !== null && initialLng !== null ? { lat: initialLat, lng: initialLng } : null
  );
  const [lookupDone, setLookupDone] = useState(
    initialLat !== null && initialLng !== null
  );

  useEffect(() => {
    if (initialLat !== null && initialLng !== null) {
      const next = { lat: initialLat, lng: initialLng };
      setCoords(next);
      setCameraCenter(next);
      setLookupDone(true);
      return;
    }

    if (!placesLib || !displayAddress.trim()) {
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const queries = [displayAddress.trim()];
        const cleaned = displayAddress.replace(/,?\s*junto a\s+.*$/i, '').trim();
        if (cleaned && cleaned !== queries[0]) {
          queries.push(cleaned);
        }

        for (const textQuery of queries) {
          const { places } = await placesLib.Place.searchByText({
            textQuery,
            fields: ['location', 'formattedAddress', 'displayName'],
          });
          if (!cancelled && places && places.length > 0 && places[0].location) {
            const next = {
              lat: places[0].location.lat(),
              lng: places[0].location.lng(),
            };
            setCoords(next);
            setCameraCenter(next);
            break;
          }
        }
      } catch (err) {
        const msg = String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('OVER_QUERY_LIMIT') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
      } finally {
        if (!cancelled) {
          setLookupDone(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [initialLat, initialLng, placesLib, displayAddress]);

  const handleCloseInfo = useCallback(() => setInfoOpen(false), []);

  if (!coords || !cameraCenter) {
    return (
      <div className="w-full h-full flex items-center justify-center p-6 text-center bg-brand-wash-reverse">
        <div className="space-y-2 max-w-sm">
          <MapPin className="w-6 h-6 text-[#6D5851] mx-auto" />
          <p className="font-serif text-2xl text-[#3D241C]">{businessName}</p>
          <p className="text-sm text-[#6D5851]">
            {lookupDone
              ? displayAddress || 'Configura las coordenadas o dirección en el panel administrativo.'
              : 'Cargando ubicación en Google Maps...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      center={cameraCenter}
      zoom={zoom}
      onCameraChanged={(ev) => {
        setCameraCenter(ev.detail.center);
        setZoom(ev.detail.zoom);
      }}
      gestureHandling="cooperative"
      internalUsageAttributionIds={['gmp_git_agentskills_v1']}
      style={{ width: '100%', height: '100%' }}
    >
      <AdvancedMarker
        ref={markerRef}
        position={coords}
        title={businessName}
        onClick={() => setInfoOpen(true)}
      >
        <Pin background="#EC6BA9" borderColor="#3D241C" glyphColor="#FDFBFA" scale={1.15} />
      </AdvancedMarker>

      {infoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={260} onCloseClick={handleCloseInfo}>
          <div className="p-1 text-[#3D241C]">
            <p className="font-semibold text-sm">{businessName}</p>
            {displayAddress && <p className="text-xs text-[#6D5851] mt-1">{displayAddress}</p>}
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
}

export function LocationMapSection({
  settings,
  mapsApiKey,
}: {
  settings: SiteSettings | null;
  mapsApiKey?: string;
}) {
  const effectiveKey =
    (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || mapsApiKey || '';

  const placeTitle = settings?.mapPlaceTitle || 'Visítanos en nuestro taller';
  const displayAddress = settings?.mapAddress || settings?.address || '';
  const hasLat = typeof settings?.mapLat === 'number' && Number.isFinite(settings.mapLat);
  const hasLng = typeof settings?.mapLng === 'number' && Number.isFinite(settings.mapLng);
  const initialLat = hasLat ? (settings!.mapLat as number) : null;
  const initialLng = hasLng ? (settings!.mapLng as number) : null;
  const businessWa = sanitizePhoneForWa(settings?.whatsappNumber);

  if (!displayAddress && !hasLat && !hasLng) {
    return null;
  }

  const externalMapsUrl =
    initialLat !== null && initialLng !== null
      ? `https://www.google.com/maps/search/?api=1&query=${initialLat},${initialLng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(displayAddress)}`;

  return (
    <section
      id="ubicacion"
      className="py-16 md:py-24 px-4 sm:px-6 bg-brand-wash border-t border-[#C59B5F]/20"
    >
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-[#FDFBFA] rounded-2xl border border-[#C59B5F]/25 p-6 sm:p-8 md:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
                Ubicación y Contacto
              </p>
              <h2 className="font-serif text-3xl md:text-4xl text-[#3D241C] text-balance">
                {placeTitle}
              </h2>
              <p className="text-sm text-[#59463F] leading-relaxed">
                Te esperamos para asesorarte en persona y coordinar cada detalle de tu celebración.
              </p>

              <div className="pt-4 space-y-4 text-sm text-[#3D241C]">
                {displayAddress && (
                  <div className="flex items-start gap-3">
                    <MapPin className="w-4 h-4 text-[#EC6BA9] shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#59463F]">Dirección</p>
                      <p className="mt-0.5 leading-relaxed">{displayAddress}</p>
                    </div>
                  </div>
                )}

                {settings?.businessHours && (
                  <div className="flex items-start gap-3">
                    <Clock className="w-4 h-4 text-[#1DB5ED] shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#59463F]">
                        Horarios de atención
                      </p>
                      <p className="mt-0.5">{settings.businessHours}</p>
                    </div>
                  </div>
                )}

                {settings?.contactEmail && (
                  <div className="flex items-start gap-3">
                    <Mail className="w-4 h-4 text-[#845D24] shrink-0 mt-1" />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#59463F]">Correo</p>
                      <a
                        href={`mailto:${settings.contactEmail}`}
                        className="mt-0.5 inline-block hover:text-[#1DB5ED] underline underline-offset-4 break-all"
                      >
                        {settings.contactEmail}
                      </a>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row flex-wrap gap-3">
              <a
                href={externalMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-brand-sky inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap"
              >
                <span>Cómo llegar en Google Maps</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              {businessWa && (
                <a
                  href={`https://wa.me/${businessWa}?text=${encodeURIComponent(
                    'Hola LA VIÑA DULCE, quisiera consultar sobre sus pasteles personalizados.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-brand-rose inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-lg border border-[#EC6BA9]/35 text-xs font-semibold tracking-wider uppercase transition-all whitespace-nowrap"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp directo</span>
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="w-full h-[340px] sm:h-[380px] md:h-[440px] rounded-2xl overflow-hidden border border-[#C59B5F]/30 bg-[#F6F0EE]">
              {effectiveKey ? (
                <APIProvider apiKey={effectiveKey} language="es" libraries={['marker', 'places']}>
                  <InteractiveLocationMap
                    businessName={settings?.businessName ?? 'LA VIÑA DULCE'}
                    displayAddress={displayAddress}
                    initialLat={initialLat}
                    initialLng={initialLng}
                  />
                </APIProvider>
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-center bg-brand-wash-reverse">
                  <div className="space-y-2 max-w-sm">
                    <MapPin className="w-6 h-6 text-[#6D5851] mx-auto" />
                    <p className="font-serif text-2xl text-[#3D241C]">
                      {settings?.businessName ?? 'LA VIÑA DULCE'}
                    </p>
                    <p className="text-sm text-[#6D5851]">{displayAddress}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
