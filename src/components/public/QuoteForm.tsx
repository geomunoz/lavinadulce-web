import { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle } from 'lucide-react';

export function QuoteForm({
  categories,
  whatsappNumber,
}: {
  categories: string[];
  whatsappNumber?: string | null;
}) {
  const [celebrationType, setCelebrationType] = useState(
    categories[0] ?? 'Pasteles personalizados'
  );
  const [desiredTheme, setDesiredTheme] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    referenceCode: string;
    whatsappUrl: string | null;
  } | null>(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.includes(celebrationType)) {
      setCelebrationType(categories[0]);
    }
  }, [categories, celebrationType]);

  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) setCelebrationType(custom.detail);
    };
    const promoHandler = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) setDesiredTheme(custom.detail);
    };
    window.addEventListener('lvd:select-celebration', handler);
    window.addEventListener('lvd:select-promo', promoHandler);
    return () => {
      window.removeEventListener('lvd:select-celebration', handler);
      window.removeEventListener('lvd:select-promo', promoHandler);
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const form = e.currentTarget;
      const formData = new FormData(form);

      const res = await fetch('/api/public/quotes', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'No se pudo enviar la solicitud');
      }

      setResult({ referenceCode: data.referenceCode, whatsappUrl: data.whatsappUrl });
      form.reset();
      setDesiredTheme('');

      if (data.whatsappUrl) {
        window.location.assign(data.whatsappUrl);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      id="cotizaciones"
      className="py-20 md:py-24 px-6 bg-brand-wash-reverse border-t border-[#C59B5F]/20"
    >
      <div className="max-w-3xl mx-auto bg-[#FDFBFA] rounded-2xl p-8 md:p-12 border border-[#C59B5F]/30 shadow-sm">
        <div className="text-center mb-10">
          <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#C59B5F]">
            Cotización Personalizada
          </p>
          <h2 className="font-serif text-3xl md:text-4xl mt-2 text-[#3D241C] text-balance">
            Diseñemos tu próximo pastel
          </h2>
          <p className="mt-3 text-sm text-[#6D5851] leading-relaxed">
            Completa los detalles de tu evento. Guardaremos tu solicitud y te conectaremos por
            WhatsApp para asesorarte personalmente.
          </p>
        </div>

        {result && (
          <div className="mb-8 p-6 rounded-xl bg-brand-wash border border-[#1DB5ED]/40 space-y-3">
            <div className="flex items-center gap-2.5 text-[#3D241C] font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5 text-[#3D241C] shrink-0" />
              <span>
                Solicitud registrada con éxito · Código{' '}
                <span className="tabular-nums font-mono">{result.referenceCode}</span>
              </span>
            </div>
            <p className="text-sm text-[#3D241C]/85 leading-relaxed">
              Tu información ya quedó guardada en nuestro sistema. Para agilizar tu respuesta,
              completa el envío del mensaje en WhatsApp.
            </p>
            {result.whatsappUrl ? (
              <a
                href={result.whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#25D366] text-white text-xs tracking-wider uppercase font-semibold hover:opacity-95 transition-opacity"
              >
                <MessageCircle className="w-4 h-4" />
                Abrir WhatsApp ahora
              </a>
            ) : !whatsappNumber ? (
              <p className="text-xs text-[#6D5851]">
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

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
                Nombre del cliente *
              </label>
              <input
                name="clientName"
                required
                className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
                Número de WhatsApp *
              </label>
              <input
                name="whatsapp"
                type="tel"
                required
                className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums focus:outline-none focus:border-[#1DB5ED]"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
                Correo electrónico (opcional)
              </label>
              <input
                name="email"
                type="email"
                className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
                Tipo de celebración *
              </label>
              <select
                name="celebrationType"
                value={celebrationType}
                onChange={(e) => setCelebrationType(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
                Fecha del evento *
              </label>
              <input
                name="eventDate"
                type="date"
                required
                className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums focus:outline-none focus:border-[#1DB5ED]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
                Número aproximado de porciones *
              </label>
              <input
                name="estimatedPortions"
                type="number"
                min={5}
                max={2000}
                required
                className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] tabular-nums focus:outline-none focus:border-[#1DB5ED]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
              Diseño o temática deseada *
            </label>
            <input
              name="desiredTheme"
              value={desiredTheme}
              onChange={(e) => setDesiredTheme(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
              Descripción del pastel (sabores, pisos, detalles) *
            </label>
            <textarea
              name="cakeDescription"
              rows={4}
              required
              className="w-full px-4 py-3 rounded-lg border border-[#C59B5F]/35 bg-white text-sm text-[#3D241C] focus:outline-none focus:border-[#1DB5ED]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#6D5851] mb-1.5">
              Fotografía de referencia (opcional, JPG/PNG/WebP máx. 5 MB)
            </label>
            <input
              name="referenceImage"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="w-full text-sm text-[#6D5851] file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border file:border-[#C59B5F]/35 file:bg-[#F6F0EE] file:text-xs file:uppercase file:tracking-wider file:text-[#3D241C] file:cursor-pointer"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-brand-sky w-full py-4 px-6 rounded-lg disabled:opacity-60 text-xs tracking-[0.2em] uppercase font-bold transition-all cursor-pointer"
          >
            {loading ? 'REGISTRANDO SOLICITUD...' : 'SOLICITAR COTIZACIÓN'}
          </button>
        </form>
      </div>
    </section>
  );
}
