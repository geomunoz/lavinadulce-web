import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X, ZoomIn } from 'lucide-react';
import type { PublicCategory, PublicProduct } from '../../types';
import { SafeImage } from './SafeImage';

const PAGE_SIZE = 12;

interface ProductWithCategory {
  product: PublicProduct;
  categoryName: string;
}

export function CatalogSection({
  categories,
  onSelectQuote,
}: {
  categories: PublicCategory[];
  onSelectQuote: (categoryName: string, productName?: string) => void;
}) {
  const [activeCatId, setActiveCatId] = useState<number | 'all'>(categories[0]?.id ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [lightbox, setLightbox] = useState<{
    images: string[];
    idx: number;
    title: string;
    categoryName: string;
  } | null>(null);

  useEffect(() => {
    if (
      activeCatId !== 'all' &&
      categories.length > 0 &&
      !categories.some((c) => c.id === activeCatId)
    ) {
      setActiveCatId(categories[0].id);
    }
  }, [categories, activeCatId]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeCatId, searchQuery]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (!lightbox) return;
      if (e.key === 'ArrowRight' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, idx: (prev.idx + 1) % prev.images.length } : null
        );
      }
      if (e.key === 'ArrowLeft' && lightbox.images.length > 1) {
        setLightbox((prev) =>
          prev
            ? { ...prev, idx: (prev.idx - 1 + prev.images.length) % prev.images.length }
            : null
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightbox]);

  const selectedCategory =
    activeCatId === 'all' ? null : categories.find((c) => c.id === activeCatId) ?? null;

  const totalProductsCount = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.products.length, 0),
    [categories]
  );

  const filteredItems: ProductWithCategory[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pool: ProductWithCategory[] =
      activeCatId === 'all'
        ? categories.flatMap((cat) =>
            cat.products.map((product) => ({ product, categoryName: cat.name }))
          )
        : (selectedCategory?.products ?? []).map((product) => ({
            product,
            categoryName: selectedCategory?.name ?? '',
          }));

    if (!q) return pool;

    return pool.filter(({ product, categoryName }) => {
      return (
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        categoryName.toLowerCase().includes(q)
      );
    });
  }, [activeCatId, categories, selectedCategory, searchQuery]);

  const displayedItems = filteredItems.slice(0, visibleCount);
  const remainingCount = Math.max(0, filteredItems.length - displayedItems.length);

  const selectForQuote = (categoryName: string, productName?: string) => {
    onSelectQuote(categoryName, productName);
  };

  return (
    <section id="catalogos" className="py-16 md:py-24 px-4 sm:px-6 bg-[#FDFBFA]">
      <div className="max-w-7xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
          <p className="text-xs font-semibold tracking-[0.22em] uppercase text-[#845D24]">
            Portafolio Artesanal
          </p>
          <h2 className="font-serif text-4xl md:text-5xl mt-2 text-[#3D241C] text-balance">
            Nuestros Catálogos
          </h2>
          <p className="mt-4 text-sm md:text-base text-[#59463F] leading-relaxed">
            Cada creación se elabora bajo pedido y diseño personalizado. Filtra por categoría o
            busca el estilo ideal para tu celebración.
          </p>
        </div>

        {/* Selector visual de categorías */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-8">
          {categories.map((cat) => {
            const active = cat.id === activeCatId;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCatId(cat.id)}
                className={`group text-left rounded-xl overflow-hidden border transition-all cursor-pointer ${
                  active
                    ? 'border-[#845D24] ring-2 ring-[#1DB5ED]/35 bg-brand-wash shadow-sm'
                    : 'border-[#C59B5F]/30 bg-[#FDFBFA] hover:border-[#EC6BA9]/60'
                }`}
              >
                <div className="aspect-[16/10] bg-[#F6F0EE] overflow-hidden">
                  <SafeImage
                    src={cat.coverImageUrl || cat.products[0]?.images[0]?.url}
                    alt={`Categoría ${cat.name}`}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    fallbackTitle={cat.name}
                    compact
                  />
                </div>
                <div className="p-3">
                  <p className="font-serif text-base sm:text-lg leading-snug text-[#3D241C] line-clamp-1">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#59463F] tabular-nums">
                    {cat.products.length} {cat.products.length === 1 ? 'creación' : 'creaciones'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filtro y búsqueda */}
        <div className="bg-brand-wash rounded-2xl p-4 sm:p-8 md:p-10 border border-[#C59B5F]/25">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 pb-7 border-b border-[#C59B5F]/20">
            <div className="space-y-1.5">
              <h3 className="font-serif text-3xl md:text-4xl text-[#3D241C]">
                {selectedCategory ? selectedCategory.name : 'Todas las creaciones'}
              </h3>
              <p className="text-sm text-[#59463F] max-w-2xl leading-relaxed">
                {selectedCategory?.description ||
                  `Explora nuestro portafolio completo (${totalProductsCount} diseños disponibles para personalizar).`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-[#59463F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar pastel, tema o sabor..."
                  aria-label="Buscar productos en catálogo"
                  className="w-full pl-10 pr-9 py-2.5 min-h-[44px] rounded-lg border border-[#C59B5F]/40 bg-white text-sm text-[#3D241C] placeholder:text-[#59463F]/75 focus:outline-none focus:border-[#1DB5ED]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#59463F] hover:text-[#3D241C] cursor-pointer"
                    aria-label="Limpiar búsqueda"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setActiveCatId((prev) => (prev === 'all' ? categories[0]?.id ?? 'all' : 'all'))}
                className={`px-4 py-2.5 min-h-[44px] rounded-lg border text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                  activeCatId === 'all'
                    ? 'bg-[#3D241C] text-white border-[#3D241C]'
                    : 'bg-white border-[#3D241C]/25 text-[#3D241C] hover:bg-[#F6F0EE]'
                }`}
              >
                {activeCatId === 'all' ? 'Mostrando todas' : `Ver todas (${totalProductsCount})`}
              </button>

              {selectedCategory && (
                <button
                  type="button"
                  onClick={() => selectForQuote(selectedCategory.name)}
                  className="btn-brand-sky shrink-0 px-5 py-2.5 min-h-[44px] rounded-lg text-xs tracking-wider uppercase font-semibold transition-all whitespace-nowrap cursor-pointer text-center"
                >
                  Cotizar categoría
                </button>
              )}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-14 text-center max-w-md mx-auto space-y-4">
              <p className="font-serif text-2xl text-[#3D241C]">
                {searchQuery ? 'Sin coincidencias en esta vista' : 'Colección en preparación'}
              </p>
              <p className="text-sm text-[#59463F] leading-relaxed">
                {searchQuery
                  ? 'No encontramos pasteles que coincidan con tu búsqueda en esta selección.'
                  : 'Pronto publicaremos fotografías reales de creaciones en esta categoría. Puedes solicitar tu diseño personalizado directamente con nuestro equipo.'}
              </p>
              {searchQuery && activeCatId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setActiveCatId('all')}
                  className="btn-brand-sky px-5 py-2.5 min-h-[44px] rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer"
                >
                  Buscar en todas las categorías
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="mt-7 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayedItems.map(({ product: prod, categoryName }) => {
                  const urls = prod.images.map((i) => i.url).filter(Boolean);
                  return (
                    <article
                      key={prod.id}
                      className="bg-[#FDFBFA] rounded-2xl overflow-hidden border border-[#C59B5F]/25 flex flex-col shadow-xs"
                    >
                      <div className="relative aspect-square bg-[#F6F0EE]">
                        <SafeImage
                          src={urls[0]}
                          alt={`${prod.name} — ${categoryName}`}
                          className="w-full h-full object-cover"
                          fallbackTitle={prod.name}
                          fallbackSubtitle="Fotografía real pendiente"
                        />
                        {urls.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({
                                images: urls,
                                idx: 0,
                                title: prod.name,
                                categoryName,
                              })
                            }
                            className="absolute bottom-3 right-3 min-h-[44px] min-w-[44px] px-2.5 py-2 rounded-lg bg-[#FDFBFA]/95 text-[#3D241C] border border-[#C59B5F]/35 hover:bg-white transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                            aria-label={`Ampliar fotografía de ${prod.name}`}
                          >
                            <ZoomIn className="w-4 h-4" />
                            {urls.length > 1 && (
                              <span className="text-[11px] font-semibold tabular-nums">
                                {urls.length}
                              </span>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="p-5 sm:p-6 flex-1 flex flex-col">
                        <p className="text-xs uppercase tracking-[0.16em] text-[#845D24] font-semibold">
                          {categoryName}
                        </p>
                        <h4 className="font-serif text-2xl mt-1 text-[#3D241C] leading-snug">
                          {prod.name}
                        </h4>
                        <p className="mt-2 text-sm text-[#59463F] flex-1 leading-relaxed">
                          {prod.description}
                        </p>
                        <button
                          type="button"
                          onClick={() => selectForQuote(categoryName, prod.name)}
                          className="mt-5 w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-white border border-[#3D241C]/25 hover:border-[#1DB5ED] hover:bg-[#F6F0EE] text-[#3D241C] text-xs tracking-wider uppercase font-semibold transition-all whitespace-nowrap cursor-pointer"
                        >
                          Solicitar cotización
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>

              {remainingCount > 0 && (
                <div className="mt-9 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="bg-white hover:bg-[#F6F0EE] px-7 py-3 min-h-[44px] rounded-lg border border-[#3D241C]/25 text-[#3D241C] text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer tabular-nums"
                  >
                    Mostrar más pasteles ({remainingCount} disponibles)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Multi-photo Lightbox */}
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
              src={lightbox.images[lightbox.idx]}
              alt={`${lightbox.title} — ${lightbox.categoryName}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="max-h-[76vh] w-auto rounded-xl object-contain"
            />
            {lightbox.images.length > 1 && (
              <div className="flex items-center justify-center gap-4 mt-3">
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev
                        ? { ...prev, idx: (prev.idx - 1 + prev.images.length) % prev.images.length }
                        : null
                    )
                  }
                  className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                  aria-label="Foto anterior"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-xs text-white tabular-nums">
                  {lightbox.idx + 1} / {lightbox.images.length}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setLightbox((prev) =>
                      prev ? { ...prev, idx: (prev.idx + 1) % prev.images.length } : null
                    )
                  }
                  className="p-2 rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                  aria-label="Siguiente foto"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}
            <p className="text-center text-white font-serif text-xl mt-2">{lightbox.title}</p>
            <p className="text-center text-white/80 text-xs uppercase tracking-widest mt-0.5">
              {lightbox.categoryName}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
