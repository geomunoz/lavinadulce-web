import { db } from './index.ts';
import { categories, siteSettings } from './schema.ts';

const INITIAL_CATEGORIES = [
  {
    slug: 'pasteles-de-cumpleanos',
    name: 'Pasteles de cumpleaños',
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
    name: 'Tortas de matrimonio',
    description: 'Elegancia atemporal y acabados de alta pastelería para tu gran día.',
    sortOrder: 3,
  },
  {
    slug: 'quinceaneras',
    name: 'Quinceañeras',
    description: 'Piezas centrales sofisticadas diseñadas para una noche inolvidable.',
    sortOrder: 4,
  },
  {
    slug: 'bautizos',
    name: 'Bautizos',
    description: 'Tonos suaves y detalles delicados para recibir un nuevo comienzo.',
    sortOrder: 5,
  },
  {
    slug: 'primeras-comuniones',
    name: 'Primeras comuniones',
    description: 'Diseños serenos y refinados para celebraciones familiares.',
    sortOrder: 6,
  },
  {
    slug: 'pasteles-personalizados',
    name: 'Pasteles personalizados',
    description: 'Propuestas únicas creadas desde cero según tu inspiración.',
    sortOrder: 7,
  },
  {
    slug: 'eventos-especiales',
    name: 'Eventos especiales',
    description: 'Aniversarios, grados, eventos corporativos y celebraciones a medida.',
    sortOrder: 8,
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
    seeded = true;
  } catch (error) {
    console.error('Failed ensuring initial database seed:', error);
    throw new Error('No se pudo inicializar el catálogo base.', { cause: error });
  }
}
