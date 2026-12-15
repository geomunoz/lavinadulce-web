import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { categories, promotions, siteSettings } from './schema.ts';

const INITIAL_CATEGORIES = [
  {
    slug: 'pasteles-de-cumpleanos',
    name: 'Cumpleaños',
    description: 'Diseños exclusivos para celebrar un año más de vida con estilo artesanal.',
    sortOrder: 1,
  },
  {
    slug: 'pasteles-infantiles',
    name: 'Pasteles infantiles',
    description: 'Creaciones llenas de fantasía, color y detalle para los más pequeños.',
    sortOrder: 2,
  },
  {
    slug: 'tortas-de-matrimonio',
    name: 'Matrimonios',
    description: 'Elegancia atemporal y acabados de alta pastelería para tu gran día.',
    sortOrder: 3,
  },
  {
    slug: 'primeras-comuniones',
    name: 'Primera comunión',
    description: 'Diseños serenos y refinados para celebraciones familiares.',
    sortOrder: 4,
  },
  {
    slug: 'bautizos',
    name: 'Bautizos',
    description: 'Tonos suaves y detalles delicados para recibir un nuevo comienzo.',
    sortOrder: 5,
  },
  {
    slug: 'graduaciones',
    name: 'Graduaciones',
    description: 'Creaciones sofisticadas para celebrar logros académicos inolvidables.',
    sortOrder: 6,
  },
  {
    slug: 'pasteles-personalizados',
    name: 'Pasteles personalizados',
    description: 'Propuestas únicas creadas desde cero según tu inspiración.',
    sortOrder: 7,
  },
];

let seeded = false;

export async function ensureInitialSeed() {
  if (seeded) return;
  try {
    await db
      .insert(siteSettings)
      .values({ id: 'main' })
      .onConflictDoNothing({ target: siteSettings.id });

    const [{ catCount }] = await db.select({ catCount: count() }).from(categories);
    if (Number(catCount) === 0) {
      for (const cat of INITIAL_CATEGORIES) {
        await db
          .insert(categories)
          .values({
            slug: cat.slug,
            name: cat.name,
            description: cat.description,
            sortOrder: cat.sortOrder,
            isActive: true,
          })
          .onConflictDoNothing({ target: categories.slug });
      }
    }

    const [{ promoCount }] = await db.select({ promoCount: count() }).from(promotions);
    if (Number(promoCount) === 0) {
      const [settings] = await db
        .select()
        .from(siteSettings)
        .where(eq(siteSettings.id, 'main'))
        .limit(1);

      if (settings?.promoTitle) {
        await db.insert(promotions).values({
          kicker: settings.promoKicker || 'Promoción de la Semana',
          title: settings.promoTitle,
          subtitle: settings.promoSubtitle || '',
          highlight: settings.promoHighlight,
          imageUrl: settings.promoImageUrl,
          ctaLabel: 'Solicitar esta promoción',
          secondaryCtaLabel: 'Explorar catálogos',
          isActive: settings.promoActive !== false,
          sortOrder: 1,
        });
      }
    }

    seeded = true;
  } catch (error) {
    console.error('Failed ensuring initial database seed:', error);
    throw new Error('No se pudo inicializar el catálogo base.', { cause: error });
  }
}
