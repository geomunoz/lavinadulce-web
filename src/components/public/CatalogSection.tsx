import { useEffect, useState } from 'react';
import { X, ZoomIn } from 'lucide-react';
import type { PublicCategory } from '../../types';
import { SafeImage } from './SafeImage';

export function CatalogSection({ categories }: { categories: PublicCategory[] }) {
  const [activeCatId, setActiveCatId] = useState<number>(categories[0]?.id ?? 0);
  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === activeCatId)) {
      setActiveCatId(categories[0].id);
    }
  }, [categories, activeCatId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedCategory = categories.find((c) => c.id === activeCatId) ?? categories[0];

  const selectForQuote = (celebrationName: string) => {
    window.dispatchEvent(new CustomEvent('lvd:select-celebration', { detail: celebrationName }));
    document.getElementById('cotizaciones')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section id="catalogos" className="py-20 md:py-24 px-6 bg-[#FDFBFA]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#C59B5F]">
            Portafolio Artesanal
          </p>
          <h2 className="font-serif text-4xl md:text-5xl mt-2 text-[#3D241C] text-balance">
            Nuestros Catálogos
          </h2>
          <p className="mt-4 text-sm md:text-base text-[#6D5851] leading-relaxed">
            Cada creación se elabora bajo pedido y diseño personalizado. Selecciona una categoría
            para explorar nuestras referencias reales.
          </p>
        </div>

        {/* Selector de categorías */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
          {categories.map((cat) => {
            const active = cat.id === selectedCategory?.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCatId(cat.id)}
                className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                  active
                    ? 'border-[#C59B5F] ring-2 ring-[#1DB5ED]/35 bg-brand-wash'
                    : 'border-[#C59B5F]/25 bg-[#FDFBFA] hover:border-[#EC6BA9]/50'
                }`}
              >
                <div className="aspect-[16/10] bg-[#F6F0EE] overflow-hidden">
                  <SafeImage
                    src={cat.coverImageUrl || cat.products[0]?.images[0]?.url}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={cat.name}
                    compact
                  />
                </div>
                <div className="p-3.5">
                  <p className="font-serif text-lg leading-snug text-[#3D241C]">{cat.name}</p>
                  <p className="mt-0.5 text-xs text-[#6D5851] tabular-nums">
                    {cat.products.length} {cat.products.length === 1 ? 'creación' : 'creaciones'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Detalle de la categoría activa */}
        {selectedCategory && (
          <div className="bg-brand-wash rounded-2xl p-6 md:p-10 border border-[#C59B5F]/25">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#C59B5F]/20">
              <div>
                <h3 className="font-serif text-3xl md:text-4xl text-[#3D241C]">
                  {selectedCategory.name}
                </h3>
                {selectedCategory.description && (
                  <p className="mt-2 text-sm text-[#6D5851] max-w-2xl leading-relaxed">
                    {selectedCategory.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => selectForQuote(selectedCategory.name)}
                className="btn-brand-rose shrink-0 px-6 py-3 rounded-lg border border-[#EC6BA9]/40 text-xs tracking-wider uppercase font-semibold transition-all whitespace-nowrap cursor-pointer"
              >
                Solicitar cotización
              </button>
            </div>

            {selectedCategory.products.length === 0 ? (
              <div className="py-16 text-center max-w-md mx-auto">
                <p className="font-serif text-2xl text-[#3D241C]">Colección en preparación</p>
                <p className="mt-2 text-sm text-[#6D5851] leading-relaxed">
                  Pronto publicaremos fotografías reales de creaciones en esta categoría. Puedes
                  solicitar tu diseño personalizado directamente con nuestro equipo.
                </p>
              </div>
            ) : (
              <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-7">
                {selectedCategory.products.map((prod) => (
                  <article
                    key={prod.id}
                    className="bg-[#FDFBFA] rounded-2xl overflow-hidden border border-[#C59B5F]/25 flex flex-col"
                  >
                    <div className="relative aspect-square bg-[#F6F0EE]">
                      <SafeImage
                        src={prod.images[0]?.url}
                        alt={prod.name}
                        className="w-full h-full object-cover"
                        fallbackTitle={prod.name}
                        fallbackSubtitle="Fotografía real pendiente"
                      />
                      {prod.images[0]?.url && (
                        <button
                          type="button"
                          onClick={() => setLightbox({ url: prod.images[0].url, title: prod.name })}
                          className="absolute bottom-3 right-3 p-2.5 rounded-lg bg-[#FDFBFA]/90 text-[#3D241C] border border-[#C59B5F]/30 hover:bg-white transition-colors cursor-pointer"
                          aria-label={`Ampliar ${prod.name}`}
                        >
                          <ZoomIn className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="p-6 flex-1 flex flex-col">
                      <p className="text-xs uppercase tracking-[0.16em] text-[#6D5851]">
                        {selectedCategory.name}
                      </p>
                      <h4 className="font-serif text-2xl mt-1 text-[#3D241C]">{prod.name}</h4>
                      <p className="mt-2 text-sm text-[#6D5851] flex-1 leading-relaxed">
                        {prod.description}
                      </p>
                      <button
                        type="button"
                        onClick={() => selectForQuote(selectedCategory.name)}
                        className="btn-brand-sky mt-5 w-full py-2.5 px-4 rounded-lg text-xs tracking-wider uppercase font-semibold transition-all whitespace-nowrap cursor-pointer"
                      >
                        Solicitar cotización
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute -top-11 right-0 text-white hover:text-[#A8E2F7] p-2 cursor-pointer"
              aria-label="Cerrar imagen"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={lightbox.url}
              alt={lightbox.title}
              referrerPolicy="no-referrer"
              className="max-h-[80vh] w-auto rounded-xl object-contain"
            />
            <p className="text-center text-white font-serif text-xl mt-3">{lightbox.title}</p>
          </div>
        </div>
      )}
    </section>
  );
}
