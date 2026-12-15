import { useState } from 'react';
import { Cake, ChevronDown, ClipboardList, LayoutDashboard, MessageCircle, Search } from 'lucide-react';
import { Link } from '../../lib/router';
import type { SiteSettings } from '../../types';
import { SafeImage } from './SafeImage';

const DEFAULT_STEPS = [
  {
    title: '1. Explora el catálogo',
    description:
      'Revisa nuestras categorías y amplía las fotografías de referencia que más te inspiren.',
  },
  {
    title: '2. Envía tu solicitud',
    description:
      'Completa el formulario con tu fecha de evento, celebración, sabor, relleno y temática.',
  },
  {
    title: '3. Coordinamos por WhatsApp',
    description:
      'Revisamos disponibilidad, detalles de diseño y confirmamos tu reserva personalizada.',
  },
  {
    title: '4. Retiro en nuestro local',
    description:
      'Preparamos tu pastel artesanal para la fecha acordada con entrega directa en nuestro local en Loja.',
  },
];

const STEP_ICONS = [Search, ClipboardList, MessageCircle, Cake];

export function HowToOrderSection({ settings }: { settings: SiteSettings | null }) {
  const steps =
    settings?.howToOrderSteps && settings.howToOrderSteps.length > 0
      ? settings.howToOrderSteps.slice(0, 4)
      : DEFAULT_STEPS;

  return (
    <section
      id="como-pedir"
      className="py-12 md:py-16 px-4 sm:px-6 bg-brand-wash-reverse border-b border-[#C59B5F]/20"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
            Proceso de pedido
          </p>
          <h1 className="font-serif text-3xl md:text-5xl mt-2 text-[#3D241C] text-balance">
            Cómo pedir tu pastel personalizado
          </h1>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map((step, idx) => {
            const Icon = STEP_ICONS[idx % STEP_ICONS.length];
            return (
              <div
                key={`${step.title}-${idx}`}
                className="bg-[#FDFBFA] rounded-2xl p-6 border border-[#C59B5F]/25 flex flex-col gap-3 shadow-xs"
              >
                <div className="w-11 h-11 rounded-xl bg-brand-wash border border-[#C59B5F]/30 flex items-center justify-center text-[#3D241C]">
                  <Icon className="w-5 h-5" />
                </div>
                <h2 className="font-serif text-xl text-[#3D241C]">{step.title}</h2>
                <p className="text-sm text-[#59463F] leading-relaxed">{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const DEFAULT_MASAS = [
  { type: 'masa' as const, name: 'Vainilla', description: '' },
  { type: 'masa' as const, name: 'Chocolate', description: '' },
  { type: 'masa' as const, name: 'Mixta', description: '' },
];

const DEFAULT_RELLENOS = [
  { type: 'relleno' as const, name: 'Durazno', description: '' },
  { type: 'relleno' as const, name: 'Crema mocca', description: '' },
  { type: 'relleno' as const, name: 'Frutos secos', description: '' },
  { type: 'relleno' as const, name: 'Gelatina', description: '' },
  { type: 'relleno' as const, name: 'Muss de frutos rojos', description: '' },
];

function MasasGraphic() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="w-full h-full">
      <ellipse cx="32" cy="52" rx="22" ry="5" fill="#CCEFFA" stroke="#3D241C" strokeWidth="1.4" />
      <path
        d="M14 48V29c0-1.5 1.1-2.6 2.6-2.6h30.8c1.5 0 2.6 1.1 2.6 2.6v19c0 1.4-1.1 2.5-2.6 2.5H16.6c-1.5 0-2.6-1.1-2.6-2.5Z"
        fill="#F5DFB8"
        stroke="#3D241C"
        strokeWidth="1.5"
      />
      <rect x="14.8" y="34.5" width="34.4" height="7" fill="#6D4435" />
      <path
        d="M15 41.5c5.5-2 10.5 2 17 0s11.5-2 17 0"
        stroke="#C59B5F"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M14 28.5c0-2.5 2.4-4.2 5-4.2h26c2.6 0 5 1.7 5 4.2 0 1.8-1.8 2.8-3.5 1.9-1.8-1-3.4-1-5.2 0-1.9 1-3.7 1-5.6 0-1.9-1-3.6-1-5.5 0-1.8 1-3.6 1-5.5 0-1.9-1-3.6-1-5.4 0-1.7.9-5.3 0-5.3-1.9Z"
        fill="#FCEAF2"
        stroke="#3D241C"
        strokeWidth="1.4"
      />
      <circle cx="32" cy="18.5" r="3" fill="#EC6BA9" stroke="#3D241C" strokeWidth="1.3" />
      <path d="M32 15.5c.8-1.5 2-2.3 3.4-2.5" stroke="#3D241C" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function RellenosGraphic() {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className="w-full h-full">
      <ellipse cx="32" cy="52.5" rx="20" ry="4.5" fill="#FCEAF2" stroke="#3D241C" strokeWidth="1.4" />
      <path
        d="M14 34h36c0 9.8-7.4 16.5-18 16.5S14 43.8 14 34Z"
        fill="#CCEFFA"
        stroke="#3D241C"
        strokeWidth="1.5"
      />
      <path
        d="M17 34c0-5.2 4.3-8.5 9.5-8.5 1.8-3.8 5.8-5.5 10-4.2 2.4.7 4.2 2.4 5 4.6 3.5.7 5.5 3.6 5.5 8.1H17Z"
        fill="#F5C7DD"
        stroke="#3D241C"
        strokeWidth="1.4"
      />
      <path
        d="M23 30c2.2 1.6 5.4 1.6 8-.2 2.6 1.8 6 1.7 8.4-.1"
        stroke="#8B5E4B"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="26.5" cy="23" r="3.2" fill="#F2BA86" stroke="#3D241C" strokeWidth="1.3" />
      <circle cx="35.5" cy="18.5" r="2.9" fill="#EC6BA9" stroke="#3D241C" strokeWidth="1.3" />
      <circle cx="39.5" cy="24.5" r="2.4" fill="#B53D6E" stroke="#3D241C" strokeWidth="1.2" />
    </svg>
  );
}

function getFlavorSwatchStyle(name: string, type: 'masa' | 'relleno'): string {
  const key = name.trim().toLowerCase();
  if (type === 'masa') {
    if (key.includes('mixt') || (key.includes('vainilla') && key.includes('choc'))) {
      return 'bg-gradient-to-br from-[#F3DFBA] via-[#C59B5F]/50 to-[#6D4435] border-[#3D241C]/35';
    }
    if (key.includes('choc')) return 'bg-[#6D4435] border-[#3D241C]/35';
    return 'bg-[#F5E3C2] border-[#C59B5F]/65';
  }
  if (key.includes('durazno')) return 'bg-[#F3BC88] border-[#C59B5F]/60';
  if (key.includes('mocca')) return 'bg-[#8B5E4B] border-[#3D241C]/35';
  if (key.includes('frutos secos')) return 'bg-[#C59B5F] border-[#845D24]/45';
  if (key.includes('gelatina')) return 'bg-[#A8E2F7] border-[#1DB5ED]/55';
  if (key.includes('frutos rojos') || key.includes('muss') || key.includes('mousse')) {
    return 'bg-[#EC6BA9] border-[#B53D6E]/45';
  }
  return 'bg-[#F5C7DD] border-[#EC6BA9]/45';
}

export function FlavorsSection({ settings }: { settings: SiteSettings | null }) {
  const configured = settings?.flavorsList ?? [];
  const configuredMasas = configured.filter((item) => item.type === 'masa' && item.name.trim());
  const configuredRellenos = configured.filter(
    (item) => item.type === 'relleno' && item.name.trim()
  );

  const masas = configuredMasas.length > 0 ? configuredMasas : DEFAULT_MASAS;
  const rellenos = configuredRellenos.length > 0 ? configuredRellenos : DEFAULT_RELLENOS;

  return (
    <section
      id="sabores"
      className="py-10 md:py-14 px-4 sm:px-6 bg-[#FDFBFA] border-b border-[#C59B5F]/20"
    >
      <div className="max-w-5xl mx-auto">
        <div className="text-center max-w-xl mx-auto mb-7">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
            Nuestra carta artesanal
          </p>
          <h2 className="font-serif text-3xl md:text-4xl mt-1.5 text-[#3D241C] text-balance">
            Sabores y rellenos
          </h2>
          <p className="mt-2 text-sm text-[#59463F]">
            Elige la masa y el relleno para tu pastel personalizado.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5 items-stretch">
          {/* Grupo Masas */}
          <article className="bg-brand-wash rounded-2xl p-5 sm:p-6 border border-[#C59B5F]/30 flex flex-col">
            <div className="flex items-center gap-4 pb-4 border-b border-[#C59B5F]/20">
              <div className="w-16 h-16 rounded-xl bg-white/95 border border-[#C59B5F]/25 p-1.5 shrink-0 flex items-center justify-center">
                <MasasGraphic />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#845D24]">
                  {masas.length} opciones de bizcocho
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#3D241C] leading-tight">
                  Masas
                </h3>
              </div>
            </div>

            <ul className="divide-y divide-[#C59B5F]/15 mt-2 flex-1 flex flex-col justify-center">
              {masas.map((item, idx) => (
                <li
                  key={`masa-${item.name}-${idx}`}
                  className="py-2.5 flex items-center gap-3"
                >
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-sm border shrink-0 ${getFlavorSwatchStyle(
                      item.name,
                      'masa'
                    )}`}
                  />
                  <div className="min-w-0">
                    <p className="font-serif text-xl text-[#3D241C] leading-snug">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-[#59463F] leading-snug">{item.description}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </article>

          {/* Grupo Rellenos */}
          <article className="bg-promo-wash rounded-2xl p-5 sm:p-6 border border-[#C59B5F]/30 flex flex-col">
            <div className="flex items-center gap-4 pb-4 border-b border-[#C59B5F]/20">
              <div className="w-16 h-16 rounded-xl bg-white/95 border border-[#C59B5F]/25 p-1.5 shrink-0 flex items-center justify-center">
                <RellenosGraphic />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#845D24]">
                  {rellenos.length} opciones artesanales
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl text-[#3D241C] leading-tight">
                  Rellenos
                </h3>
              </div>
            </div>

            <ul className="grid sm:grid-cols-2 gap-x-5 divide-y sm:divide-y-0 mt-2 flex-1 content-center">
              {rellenos.map((item, idx) => (
                <li
                  key={`relleno-${item.name}-${idx}`}
                  className="py-2.5 sm:border-b sm:border-[#C59B5F]/15 flex items-center gap-2.5"
                >
                  <span
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 rounded-sm border shrink-0 ${getFlavorSwatchStyle(
                      item.name,
                      'relleno'
                    )}`}
                  />
                  <div className="min-w-0">
                    <p className="font-serif text-xl text-[#3D241C] leading-snug">{item.name}</p>
                    {item.description && (
                      <p className="text-xs text-[#59463F] leading-snug">{item.description}</p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

export function AboutSection({ settings }: { settings: SiteSettings | null }) {
  const businessName = settings?.businessName ?? 'PASTELERÍA LA VIÑA DULCE';

  return (
    <section
      id="quienes-somos"
      className="py-12 md:py-20 px-4 sm:px-6 bg-brand-wash-reverse border-b border-[#C59B5F]/20"
    >
      <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
            Sobre nosotros
          </p>
          <h1 className="font-serif text-3xl md:text-5xl text-[#3D241C] text-balance">
            {settings?.aboutTitle || 'Quiénes somos'}
          </h1>
          <p className="text-sm sm:text-base text-[#59463F] leading-relaxed whitespace-pre-line">
            {settings?.aboutBody?.trim() ||
              `Espacio reservado para la presentación oficial de ${businessName} (editable desde el panel administrativo).`}
          </p>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#C59B5F]/30 bg-[#F6F0EE]">
            <SafeImage
              src={settings?.aboutImageUrl}
              alt={`Equipo y taller artesanal de ${businessName}`}
              className="w-full h-full object-cover"
              fallbackTitle={businessName}
              fallbackSubtitle="Espacio preparado para subir fotografía desde Administración"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function TestimonialsSection({ settings }: { settings: SiteSettings | null }) {
  const rawTestimonials = settings?.testimonials ?? [];
  const testimonialSlots = [0, 1, 2].map(
    (idx) => rawTestimonials[idx] ?? { author: '', occasion: '', quote: '' }
  );

  return (
    <section
      id="testimonios"
      className="py-14 md:py-20 px-4 sm:px-6 bg-[#FDFBFA] border-b border-[#C59B5F]/20"
    >
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
            Experiencias reales
          </p>
          <h2 className="font-serif text-3xl md:text-4xl mt-2 text-[#3D241C] text-balance">
            Lo que dicen nuestros clientes
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {testimonialSlots.map((t, idx) => {
            const hasContent = t.quote.trim().length > 0;
            return (
              <article
                key={idx}
                className="bg-brand-wash rounded-2xl p-6 border border-[#C59B5F]/25 flex flex-col justify-between space-y-4"
              >
                {hasContent ? (
                  <>
                    <p className="text-sm text-[#3D241C] leading-relaxed italic">“{t.quote}”</p>
                    <div className="pt-3 border-t border-[#C59B5F]/20">
                      <p className="font-serif text-lg text-[#3D241C]">{t.author || 'Cliente'}</p>
                      {t.occasion && <p className="text-xs text-[#59463F]">{t.occasion}</p>}
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-sm text-[#59463F] leading-relaxed">
                      Espacio reservado para compartir una reseña real enviada por nuestros clientes.
                    </p>
                    <div className="pt-3 border-t border-[#C59B5F]/20">
                      <p className="font-serif text-lg text-[#3D241C]">Testimonio {idx + 1}</p>
                      <p className="text-xs text-[#59463F]">Editable desde Administración</p>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function FaqSection({ settings }: { settings: SiteSettings | null }) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const minAdvanceDays = Math.max(0, Number(settings?.minAdvanceDays ?? 3));

  const faqs =
    settings?.faqItems && settings.faqItems.length > 0
      ? settings.faqItems
      : [
          {
            question: '¿Cómo solicito una cotización personalizada?',
            answer:
              'Puedes elegir un pastel del catálogo o ir a la sección Personalizados, completar tus datos y enviarnos el resumen por WhatsApp para asesorarte.',
          },
          {
            question: '¿Con cuántos días de anticipación debo reservar?',
            answer: `Recomendamos realizar tu solicitud con al menos ${minAdvanceDays} días de anticipación según la disponibilidad del calendario en el formulario.`,
          },
          {
            question: '¿Dónde retiro mi pastel?',
            answer:
              'Todas las entregas se realizan directamente en nuestro local en Loja (18 de Noviembre 211-11 y Mercadillo, junto a Farmacias Mía), de lunes a domingo de 08:00 a 20:30.',
          },
          {
            question: '¿Puedo adjuntar una fotografía de referencia?',
            answer:
              'Sí. El formulario te permite subir una imagen de referencia en formato JPG, PNG o WebP (máximo 5 MB) para guiar el diseño.',
          },
        ];

  return (
    <section id="preguntas-frecuentes" className="py-14 md:py-20 px-4 sm:px-6 bg-brand-wash">
      <div className="max-w-4xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
            Resolvemos tus dudas
          </p>
          <h2 className="font-serif text-3xl md:text-4xl mt-2 text-[#3D241C] text-balance">
            Preguntas frecuentes
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div
                key={`${faq.question}-${idx}`}
                className="bg-[#FDFBFA] rounded-xl border border-[#C59B5F]/30 overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 min-h-[52px] flex items-center justify-between gap-4 text-left hover:bg-[#F6F0EE]/60 transition-colors cursor-pointer"
                >
                  <span className="font-serif text-lg sm:text-xl text-[#3D241C]">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-[#59463F] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pt-1 text-sm text-[#59463F] leading-relaxed border-t border-[#C59B5F]/15">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function NosotrosAccessSection() {
  return (
    <section
      aria-label="Accesos directos de La Viña Dulce"
      className="py-10 md:py-14 px-4 sm:px-6 bg-[#FDFBFA] border-t border-[#C59B5F]/20"
    >
      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3.5">
        <Link
          href="/admin"
          className="bg-white hover:bg-[#F6F0EE] px-6 py-3 min-h-[46px] rounded-lg border border-[#3D241C]/25 hover:border-[#845D24] text-[#3D241C] text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
        >
          <LayoutDashboard className="w-4 h-4 text-[#845D24] shrink-0" />
          <span>Intranet</span>
        </Link>

        <a
          href="https://pedvinadulce.ai.studio/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Ir al portal de pedidos con ilustración de un pastel"
          className="btn-brand-sky px-6 py-3 min-h-[46px] rounded-lg text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2.5 transition-all whitespace-nowrap"
        >
          <svg
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className="w-6 h-6 shrink-0"
          >
            <path d="M6 25h20a1 1 0 0 1 0 2H6a1 1 0 0 1 0-2Z" fill="#3D241C" />
            <rect
              x="7.5"
              y="16.5"
              width="17"
              height="8.5"
              rx="2"
              fill="#FDFBFA"
              stroke="#3D241C"
              strokeWidth="1.5"
            />
            <path
              d="M7.5 19c1.4 1.3 2.8 1.3 4.2 0 1.4-1.3 2.9-1.3 4.3 0 1.4 1.3 2.8 1.3 4.2 0 1.4-1.3 2.9-1.3 4.3 0"
              stroke="#EC6BA9"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <rect
              x="10.5"
              y="10.5"
              width="11"
              height="6"
              rx="1.6"
              fill="#FCEAF2"
              stroke="#3D241C"
              strokeWidth="1.5"
            />
            <circle cx="16" cy="7.5" r="2.1" fill="#EC6BA9" stroke="#3D241C" strokeWidth="1.3" />
            <path
              d="M16 5.4c.5-.9 1.3-1.4 2.2-1.5"
              stroke="#3D241C"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </svg>
          <span>Portal de pedidos</span>
        </a>
      </div>
    </section>
  );
}
