import { useEffect, useRef, useState } from 'react';
import { CalendarDays, CheckCircle2, ImagePlus, MessageCircle, Sparkles, X } from 'lucide-react';
import { compressImageForUpload } from '../../lib/image-upload';
import type { SiteSettings } from '../../types';

const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function getMinEventDateStr(advanceDays: number): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + Math.max(0, advanceDays));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface QuotePrefill {
  celebrationType?: string;
  desiredTheme?: string;
  nonce: number;
}

export function QuoteForm({
  categories,
  whatsappNumber,
  settings,
  prefill,
}: {
  categories: string[];
  whatsappNumber?: string | null;
  settings?: SiteSettings | null;
  prefill?: QuotePrefill | null;
}) {
  const minAdvanceDays = Math.max(0, Number(settings?.minAdvanceDays ?? 3));
  const minDateStr = getMinEventDateStr(minAdvanceDays);

  const [celebrationType, setCelebrationType] = useState(
    prefill?.celebrationType || categories[0] || 'Pasteles personalizados'
  );
  const [otherCelebration, setOtherCelebration] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [estimatedPortions, setEstimatedPortions] = useState('');
  const [desiredTheme, setDesiredTheme] = useState(prefill?.desiredTheme || '');

  const isOtherSelected = celebrationType.trim().toLowerCase() === 'otros';

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    referenceCode: string;
    whatsappUrl: string | null;
    summary: string;
  } | null>(null);

  const resultRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (prefill?.celebrationType) {
      setCelebrationType(prefill.celebrationType);
    }
    if (prefill?.desiredTheme !== undefined) {
      setDesiredTheme(prefill.desiredTheme);
    }
  }, [prefill?.nonce, prefill?.celebrationType, prefill?.desiredTheme]);

  useEffect(() => {
    if (
      categories.length > 0 &&
      !categories.includes(celebrationType) &&
      !isOtherSelected &&
      !prefill?.celebrationType
    ) {
      setCelebrationType(categories[0]);
    }
  }, [categories, celebrationType, isOtherSelected, prefill?.celebrationType]);

  useEffect(() => {
    const celebrationHandler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) setCelebrationType(custom.detail);
    };
    const promoHandler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) setDesiredTheme(custom.detail);
    };
    const productHandler = (e: Event) => {
      const custom = e as CustomEvent<{ categoryName?: string; productName?: string }>;
      if (custom.detail?.categoryName) {
        setCelebrationType(custom.detail.categoryName);
      }
      if (custom.detail?.productName) {
        setDesiredTheme(custom.detail.productName);
      }
    };

    window.addEventListener('lvd:select-celebration', celebrationHandler);
    window.addEventListener('lvd:select-promo', promoHandler);
    window.addEventListener('lvd:select-product', productHandler);
    return () => {
      window.removeEventListener('lvd:select-celebration', celebrationHandler);
      window.removeEventListener('lvd:select-promo', promoHandler);
      window.removeEventListener('lvd:select-product', productHandler);
    };
  }, []);

  async function handleFileChange(file: File | null) {
    setFileError(null);
    if (!file) {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError('Formato no permitido. Adjunta una imagen JPG, PNG o WebP.');
      return;
    }
    try {
      const optimized = await compressImageForUpload(file, { maxDimension: 1400 });
      setSelectedFile(optimized);
    } catch (err) {
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setFileError(
        err instanceof Error
          ? err.message
          : 'La imagen excede el tamaño máximo permitido de 5 MB.'
      );
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (fileError) {
      setError(fileError);
      return;
    }

    if (!eventDate || eventDate < minDateStr) {
      setError(
        `Por favor elige una fecha con al menos ${minAdvanceDays} días de anticipación (a partir del ${minDateStr}).`
      );
      return;
    }

    if (isOtherSelected && otherCelebration.trim().length < 2) {
      setError('Por favor especifica el tipo de celebración.');
      return;
    }

    setLoading(true);
    try {
      const form = e.currentTarget;
      const formData = new FormData(form);
      const resolvedCelebration = isOtherSelected
        ? `Otros: ${otherCelebration.trim()}`.slice(0, 100)
        : celebrationType;
      const effectiveTheme = desiredTheme.trim() || `Pastel de ${resolvedCelebration}`;
      formData.set('celebrationType', resolvedCelebration);
      formData.set('desiredTheme', effectiveTheme);
      formData.set('needsDelivery', 'false');
      formData.delete('deliveryAddress');
      formData.set('privacyAccepted', 'true');
      if (selectedFile) {
        formData.set('referenceImage', selectedFile);
      } else {
        formData.delete('referenceImage');
      }

      const portionsLabel = estimatedPortions ? ` · ${estimatedPortions} porciones` : '';
      const snapshotSummary = `${resolvedCelebration}${portionsLabel} · Fecha: ${eventDate}`;

      const res = await fetch('/api/public/quotes', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo enviar la solicitud');
      }

      setResult({
        referenceCode: data.referenceCode,
        whatsappUrl: data.whatsappUrl,
        summary: snapshotSummary,
      });
      form.reset();
      setOtherCelebration('');
      setEventDate('');
      setEstimatedPortions('');
      setDesiredTheme('');
      setSelectedFile(null);
      setFileError(null);

      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="cotizaciones"
      className="relative py-16 md:py-24 px-4 sm:px-6 bg-promo-wash overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-[#A8E2F7]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-[#F5C7DD]/30 blur-3xl"
      />

      <div className="relative max-w-4xl mx-auto">
        <div className="bg-[#FDFBFA] rounded-2xl border border-[#C59B5F]/50 shadow-[0_24px_64px_-22px_rgba(61,36,28,0.18)] overflow-hidden">
          <div
            aria-hidden="true"
            className="h-2 w-full bg-gradient-to-r from-[#A8E2F7] via-[#C59B5F]/70 to-[#F5C7DD]"
          />

          <div className="p-6 sm:p-10 md:p-14">
            <div className="text-center max-w-2xl mx-auto mb-9 sm:mb-11">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
                <Sparkles className="w-3.5 h-3.5 text-[#EC6BA9]" />
                <span>Cotización Personalizada</span>
              </div>
              <h2 className="font-serif text-4xl sm:text-5xl mt-3 text-[#3D241C] leading-[1.08] text-balance">
                Diseñemos tu próximo pastel
              </h2>
              <p className="mt-3.5 text-sm sm:text-base text-[#59463F] leading-relaxed">
                Reserva tu fecha con atención directa por WhatsApp y retiro en nuestro local en Loja.
              </p>
              <p className="mt-3 text-xs font-medium text-[#845D24]">
                Diseño artesanal a medida · Respuesta personalizada · Entrega en local
              </p>

              {desiredTheme && (
                <div className="mt-4 inline-flex items-center gap-2 text-xs text-[#3D241C] bg-brand-wash border border-[#C59B5F]/35 rounded-lg px-3.5 py-2">
                  <span>
                    Referencia seleccionada: <strong>{desiredTheme}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDesiredTheme('')}
                    aria-label="Quitar referencia seleccionada"
                    className="text-[#59463F] hover:text-[#3D241C] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {result && (
              <div
                ref={resultRef}
                className="mb-8 p-6 rounded-xl bg-brand-wash border border-[#1DB5ED]/45 space-y-3"
              >
                <div className="flex items-center gap-2.5 text-[#3D241C] font-semibold text-base">
                  <CheckCircle2 className="w-5 h-5 text-[#3D241C] shrink-0" />
                  <span>
                    ¡Solicitud registrada con éxito! · Código{' '}
                    <span className="tabular-nums font-mono">{result.referenceCode}</span>
                  </span>
                </div>
                <p className="text-xs font-medium text-[#59463F]">{result.summary}</p>
                <p className="text-sm text-[#3D241C]/90 leading-relaxed">
                  Tu información quedó guardada de forma privada. Haz clic abajo para continuar por
                  WhatsApp con el resumen listo para enviar a nuestro equipo.
                </p>
                {result.whatsappUrl ? (
                  <a
                    href={result.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-lg bg-[#25D366] text-white text-xs tracking-wider uppercase font-semibold hover:opacity-95 transition-opacity"
                  >
                    <MessageCircle className="w-4 h-4" />
                    Continuar por WhatsApp
                  </a>
                ) : !whatsappNumber ? (
                  <p className="text-xs text-[#59463F]">
                    El número comercial de WhatsApp aún no ha sido configurado en el panel
                    administrativo, pero tu solicitud quedó registrada para atención interna.
                  </p>
                ) : null}
              </div>
            )}

            {error && (
              <div className="mb-6 p-4 rounded-xl bg-[#FCEAF2] border border-[#EC6BA9]/45 text-sm text-[#3D241C]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid sm:grid-cols-2 gap-5 sm:gap-6">
                <div>
                  <label
                    htmlFor="quote-clientName"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-2"
                  >
                    Nombre y apellido *
                  </label>
                  <input
                    id="quote-clientName"
                    name="clientName"
                    required
                    placeholder="Ej. María Fernanda López"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] placeholder:text-[#59463F]/60 focus:outline-none focus:border-[#1DB5ED] focus:ring-2 focus:ring-[#A8E2F7]/65 transition-shadow"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-whatsapp"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-2"
                  >
                    Número de teléfono *
                  </label>
                  <input
                    id="quote-whatsapp"
                    name="whatsapp"
                    type="tel"
                    required
                    placeholder="Ej. 099 123 4567"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] placeholder:text-[#59463F]/60 tabular-nums focus:outline-none focus:border-[#1DB5ED] focus:ring-2 focus:ring-[#A8E2F7]/65 transition-shadow"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5 sm:gap-6">
                <div>
                  <label
                    htmlFor="quote-celebrationType"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-2"
                  >
                    Tipo de celebración *
                  </label>
                  <select
                    id="quote-celebrationType"
                    name="celebrationType"
                    value={celebrationType}
                    onChange={(e) => {
                      setCelebrationType(e.target.value);
                      if (e.target.value.trim().toLowerCase() !== 'otros') {
                        setOtherCelebration('');
                      }
                    }}
                    required
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED] focus:ring-2 focus:ring-[#A8E2F7]/65 transition-shadow"
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                    {!categories.includes(celebrationType) && celebrationType && !isOtherSelected && (
                      <option value={celebrationType}>{celebrationType}</option>
                    )}
                    {!categories.some((c) => c.trim().toLowerCase() === 'otros') && (
                      <option value="Otros">Otros</option>
                    )}
                  </select>

                  {isOtherSelected && (
                    <div className="mt-3">
                      <label
                        htmlFor="quote-otherCelebration"
                        className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-1.5"
                      >
                        Especifique *
                      </label>
                      <input
                        id="quote-otherCelebration"
                        type="text"
                        required
                        maxLength={90}
                        value={otherCelebration}
                        onChange={(e) => setOtherCelebration(e.target.value)}
                        placeholder="Ej. Aniversario, revelación de género, despedida..."
                        className="w-full px-4 py-3.5 min-h-[48px] rounded-xl border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] placeholder:text-[#59463F]/60 focus:outline-none focus:border-[#1DB5ED] focus:ring-2 focus:ring-[#A8E2F7]/65 transition-shadow"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="quote-eventDate"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-2"
                  >
                    Fecha del evento *
                  </label>
                  <div className="relative">
                    <input
                      id="quote-eventDate"
                      name="eventDate"
                      type="date"
                      min={minDateStr}
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      required
                      className="w-full px-4 py-3.5 min-h-[48px] rounded-xl border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] tabular-nums focus:outline-none focus:border-[#1DB5ED] focus:ring-2 focus:ring-[#A8E2F7]/65 transition-shadow"
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[#59463F] inline-flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-[#845D24] shrink-0" />
                    <span>Requiere al menos {minAdvanceDays} días de anticipación.</span>
                  </p>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-5 sm:gap-6 items-start">
                <div>
                  <label
                    htmlFor="quote-estimatedPortions"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-2"
                  >
                    Número de porciones *
                  </label>
                  <input
                    id="quote-estimatedPortions"
                    name="estimatedPortions"
                    type="number"
                    min={5}
                    max={2000}
                    required
                    value={estimatedPortions}
                    onChange={(e) => setEstimatedPortions(e.target.value)}
                    placeholder="Ej. 30"
                    className="w-full px-4 py-3.5 min-h-[48px] rounded-xl border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] placeholder:text-[#59463F]/60 tabular-nums focus:outline-none focus:border-[#1DB5ED] focus:ring-2 focus:ring-[#A8E2F7]/65 transition-shadow"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quote-referenceImage"
                    className="block text-xs font-semibold uppercase tracking-wider text-[#3D241C] mb-2"
                  >
                    Foto de referencia (opcional)
                  </label>
                  <div className="rounded-xl border border-dashed border-[#C59B5F]/55 bg-brand-wash/60 px-4 py-2.5 min-h-[48px] flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="quote-referenceImage"
                      className="inline-flex items-center gap-2 text-xs font-semibold text-[#3D241C] cursor-pointer py-1"
                    >
                      <ImagePlus className="w-4 h-4 text-[#EC6BA9] shrink-0" />
                      <span className="truncate max-w-[210px]">
                        {selectedFile ? selectedFile.name : 'Adjuntar imagen (JPG, PNG o WebP)'}
                      </span>
                    </label>
                    <input
                      ref={fileInputRef}
                      id="quote-referenceImage"
                      name="referenceImage"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                    {selectedFile && (
                      <button
                        type="button"
                        onClick={() => handleFileChange(null)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 hover:underline cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Quitar
                      </button>
                    )}
                  </div>
                  {fileError && <p className="mt-1.5 text-xs text-rose-700">{fileError}</p>}
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-brand-sky w-full py-4 px-6 min-h-[54px] rounded-xl border border-[#1DB5ED]/55 shadow-[0_10px_28px_-10px_rgba(29,181,237,0.55)] disabled:opacity-60 text-xs sm:text-sm tracking-[0.2em] uppercase font-bold transition-all cursor-pointer"
                >
                  {loading ? 'REGISTRANDO SOLICITUD...' : 'SOLICITAR COTIZACIÓN'}
                </button>
                <p className="text-center text-xs text-[#59463F]">
                  Al enviar esta solicitud aceptas nuestra{' '}
                  <a
                    href="/privacidad"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#3D241C] underline underline-offset-2 font-medium hover:text-[#845D24]"
                  >
                    Política de Privacidad
                  </a>
                  .
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
