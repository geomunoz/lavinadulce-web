import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const quoteStatusEnum = pgEnum('quote_status', [
  'PENDIENTE',
  'EN_REVISION',
  'COTIZADA',
  'CONFIRMADA',
  'FINALIZADA',
  'CANCELADA',
]);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  displayName: text('display_name'),
  role: text('role').notNull().default('OWNER_ADMIN'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: text('id').primaryKey(),
  businessName: text('business_name').notNull().default('LA VIÑA DULCE'),
  logoUrl: text('logo_url'),
  heroImageUrl: text('hero_image_url'),
  heroTitle: text('hero_title')
    .notNull()
    .default('Momentos especiales, creaciones inolvidables'),
  heroSubtitle: text('hero_subtitle')
    .notNull()
    .default('Creamos pasteles únicos para celebrar los momentos que merecen ser recordados'),
  promoActive: boolean('promo_active').notNull().default(true),
  promoKicker: text('promo_kicker').notNull().default('Promoción de la Semana'),
  promoTitle: text('promo_title')
    .notNull()
    .default('Edición especial de temporada para tu celebración'),
  promoSubtitle: text('promo_subtitle')
    .notNull()
    .default(
      'Reserva tu pastel personalizado esta semana y recibe un detalle especial en la decoración artesanal de tu evento.'
    ),
  promoHighlight: text('promo_highlight').default('Válido reservando durante esta semana'),
  promoImageUrl: text('promo_image_url'),
  storyTitle: text('story_title').notNull().default('Nuestra Historia y Esencia'),
  storyBody: text('story_body')
    .notNull()
    .default(
      'Pastelería artesanal dedicada a transformar tus celebraciones en piezas comestibles irrepetibles.'
    ),
  storyImageUrl: text('story_image_url'),
  storyImages: jsonb('story_images').$type<string[]>().notNull().default([]),
  ingredientsTitle: text('ingredients_title').notNull().default('Calidad en cada detalle'),
  ingredientsBody: text('ingredients_body')
    .notNull()
    .default(
      'Trabajamos con ingredientes seleccionados y técnicas artesanales para garantizar sabor y presentación impecables.'
    ),
  customDesignTitle: text('custom_design_title')
    .notNull()
    .default('Diseños 100% Personalizados'),
  customDesignBody: text('custom_design_body')
    .notNull()
    .default(
      'Cada pastel nace de una conversación contigo, adaptado a la temática, paleta y número de invitados de tu evento.'
    ),
  otherLinesImageUrl: text('other_lines_image_url'),
  whatsappNumber: text('whatsapp_number'),
  instagramUrl: text('instagram_url'),
  facebookUrl: text('facebook_url'),
  contactEmail: text('contact_email'),
  address: text('address'),
  businessHours: text('business_hours'),
  mapPlaceTitle: text('map_place_title').notNull().default('Visítanos en nuestro taller'),
  mapAddress: text('map_address'),
  mapLat: doublePrecision('map_lat'),
  mapLng: doublePrecision('map_lng'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  description: text('description'),
  coverImageUrl: text('cover_image_url'),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  isPublished: boolean('is_published').notNull().default(true),
  isFeatured: boolean('is_featured').notNull().default(false),
  categoryId: integer('category_id')
    .notNull()
    .references(() => categories.id, { onDelete: 'restrict' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const productImages = pgTable('product_images', {
  id: serial('id').primaryKey(),
  url: text('url').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  productId: integer('product_id')
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const quoteRequests = pgTable('quote_requests', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  clientName: text('client_name').notNull(),
  whatsapp: text('whatsapp').notNull(),
  email: text('email'),
  celebrationType: text('celebration_type').notNull(),
  eventDate: timestamp('event_date').notNull(),
  estimatedPortions: integer('estimated_portions').notNull(),
  cakeDescription: text('cake_description').notNull(),
  desiredTheme: text('desired_theme').notNull(),
  referenceImageUrl: text('reference_image_url'),
  status: quoteStatusEnum('status').notNull().default('PENDIENTE'),
  privateNotes: text('private_notes'),
  internalAmount: numeric('internal_amount', { precision: 12, scale: 2 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const quoteStatusHistory = pgTable('quote_status_history', {
  id: serial('id').primaryKey(),
  quoteId: integer('quote_id')
    .notNull()
    .references(() => quoteRequests.id, { onDelete: 'cascade' }),
  fromStatus: quoteStatusEnum('from_status'),
  toStatus: quoteStatusEnum('to_status').notNull(),
  note: text('note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  images: many(productImages),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
}));

export const quoteRequestsRelations = relations(quoteRequests, ({ many }) => ({
  history: many(quoteStatusHistory),
}));

export const quoteStatusHistoryRelations = relations(quoteStatusHistory, ({ one }) => ({
  quote: one(quoteRequests, {
    fields: [quoteStatusHistory.quoteId],
    references: [quoteRequests.id],
  }),
}));
