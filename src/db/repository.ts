import { and, asc, count, desc, eq, gte, ilike, isNull, lte, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  productImages,
  products,
  promotions,
  quoteRequests,
  quoteStatusHistory,
  siteSettings,
  uploadedMedia,
} from './schema.ts';
import { ensureInitialSeed } from './seed.ts';

export type QuoteStatusValue =
  | 'PENDIENTE'
  | 'CONTACTADO'
  | 'EN_REVISION'
  | 'COTIZADA'
  | 'CONFIRMADA'
  | 'FINALIZADA'
  | 'CANCELADA';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function getPublicHomeData() {
  try {
    await ensureInitialSeed();
    const now = new Date();

    const [settingsRows, activeCategories, publishedProducts, activePromotions] = await Promise.all([
      db.select().from(siteSettings).where(eq(siteSettings.id, 'main')).limit(1),
      db
        .select()
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(asc(categories.sortOrder), asc(categories.id)),
      db
        .select({
          id: products.id,
          name: products.name,
          description: products.description,
          isFeatured: products.isFeatured,
          categoryId: products.categoryId,
          createdAt: products.createdAt,
          updatedAt: products.updatedAt,
        })
        .from(products)
        .where(eq(products.isPublished, true))
        .orderBy(desc(products.createdAt)),
      db
        .select()
        .from(promotions)
        .where(
          and(
            eq(promotions.isActive, true),
            or(isNull(promotions.startsAt), lte(promotions.startsAt, now)),
            or(isNull(promotions.endsAt), gte(promotions.endsAt, now))
          )
        )
        .orderBy(asc(promotions.sortOrder), desc(promotions.createdAt)),
    ]);

    const allImages = await db
      .select({
        id: productImages.id,
        url: productImages.url,
        sortOrder: productImages.sortOrder,
        productId: productImages.productId,
      })
      .from(productImages)
      .orderBy(asc(productImages.sortOrder), asc(productImages.id));

    const imagesByProduct = new Map<number, Array<{ id: number; url: string }>>();
    for (const img of allImages) {
      const list = imagesByProduct.get(img.productId) ?? [];
      list.push({ id: img.id, url: img.url });
      imagesByProduct.set(img.productId, list);
    }

    const activeCategoryIds = new Set(activeCategories.map((c) => c.id));
    const categoryNameMap = new Map(activeCategories.map((c) => [c.id, c.name]));

    const categoriesWithProducts = activeCategories.map((cat) => ({
      id: cat.id,
      slug: cat.slug,
      name: cat.name,
      description: cat.description,
      coverImageUrl: cat.coverImageUrl,
      sortOrder: cat.sortOrder,
      products: publishedProducts
        .filter((p) => p.categoryId === cat.id)
        .map((p) => ({
          id: p.id,
          name: p.name,
          description: p.description,
          isFeatured: p.isFeatured,
          images: imagesByProduct.get(p.id) ?? [],
        })),
    }));

    const featuredProducts = publishedProducts
      .filter((p) => p.isFeatured && activeCategoryIds.has(p.categoryId))
      .slice(0, 8)
      .map((p) => ({
        id: p.id,
        name: p.name,
        description: p.description,
        categoryName: categoryNameMap.get(p.categoryId) ?? '',
        images: imagesByProduct.get(p.id) ?? [],
      }));

    const rawSettings = settingsRows[0] ?? null;
    const normalizedSettings = rawSettings
      ? {
          ...rawSettings,
          storyImages:
            Array.isArray(rawSettings.storyImages) && rawSettings.storyImages.length > 0
              ? rawSettings.storyImages
              : rawSettings.storyImageUrl
                ? [rawSettings.storyImageUrl]
                : [],
        }
      : null;

    return {
      settings: normalizedSettings,
      categories: categoriesWithProducts,
      featuredProducts,
      promotions: activePromotions,
    };
  } catch (error) {
    console.error('Database query failed in getPublicHomeData:', error);
    throw new Error('No se pudo cargar el catálogo público.', { cause: error });
  }
}

export async function createPublicQuoteRequest(input: {
  clientName: string;
  whatsapp: string;
  email: string | null;
  celebrationType: string;
  eventDate: Date;
  estimatedPortions: number | null;
  cakeSize: string | null;
  cakeShape: string | null;
  tiersCount: string | null;
  batterFlavor: string | null;
  fillingType: string | null;
  needsDelivery: boolean;
  deliveryAddress: string | null;
  privacyAccepted: boolean;
  cakeDescription: string | null;
  desiredTheme: string;
  referenceImageUrl: string | null;
}) {
  try {
    await ensureInitialSeed();

    const [{ maxId }] = await db
      .select({ maxId: sql<number>`coalesce(max(${quoteRequests.id}), 0)` })
      .from(quoteRequests);

    const year = new Date().getFullYear();
    const seq = Number(maxId) + 1;
    const referenceCode = `LVD-${year}-${String(seq).padStart(4, '0')}`;

    const created = await db.transaction(async (tx) => {
      const [quote] = await tx
        .insert(quoteRequests)
        .values({
          referenceCode,
          clientName: input.clientName,
          whatsapp: input.whatsapp,
          email: input.email,
          celebrationType: input.celebrationType,
          eventDate: input.eventDate,
          estimatedPortions: input.estimatedPortions,
          cakeSize: input.cakeSize,
          cakeShape: input.cakeShape,
          tiersCount: input.tiersCount,
          batterFlavor: input.batterFlavor,
          fillingType: input.fillingType,
          needsDelivery: input.needsDelivery,
          deliveryAddress: input.deliveryAddress,
          privacyAccepted: input.privacyAccepted,
          cakeDescription: input.cakeDescription,
          desiredTheme: input.desiredTheme,
          referenceImageUrl: input.referenceImageUrl,
          status: 'PENDIENTE',
        })
        .returning();

      await tx.insert(quoteStatusHistory).values({
        quoteId: quote.id,
        fromStatus: null,
        toStatus: 'PENDIENTE',
        note: 'Solicitud registrada desde el formulario web.',
      });

      return quote;
    });

    const [settings] = await db
      .select({ whatsappNumber: siteSettings.whatsappNumber })
      .from(siteSettings)
      .where(eq(siteSettings.id, 'main'))
      .limit(1);

    return {
      quote: created,
      businessWhatsapp: settings?.whatsappNumber ?? null,
    };
  } catch (error) {
    console.error('Database query failed in createPublicQuoteRequest:', error);
    throw new Error('No se pudo guardar la solicitud de cotización.', { cause: error });
  }
}

export async function getAdminDashboardData() {
  try {
    await ensureInitialSeed();
    const now = new Date();

    const [
      [{ totalProducts }],
      [{ totalCategories }],
      [{ totalPromotions }],
      [{ activePromotions }],
      [{ totalQuotes }],
      [{ pendingQuotes }],
      [{ confirmedQuotes }],
      latestQuotes,
    ] = await Promise.all([
      db.select({ totalProducts: count() }).from(products),
      db.select({ totalCategories: count() }).from(categories),
      db.select({ totalPromotions: count() }).from(promotions),
      db
        .select({ activePromotions: count() })
        .from(promotions)
        .where(
          and(
            eq(promotions.isActive, true),
            or(isNull(promotions.startsAt), lte(promotions.startsAt, now)),
            or(isNull(promotions.endsAt), gte(promotions.endsAt, now))
          )
        ),
      db.select({ totalQuotes: count() }).from(quoteRequests),
      db
        .select({ pendingQuotes: count() })
        .from(quoteRequests)
        .where(eq(quoteRequests.status, 'PENDIENTE')),
      db
        .select({ confirmedQuotes: count() })
        .from(quoteRequests)
        .where(eq(quoteRequests.status, 'CONFIRMADA')),
      db
        .select({
          id: quoteRequests.id,
          referenceCode: quoteRequests.referenceCode,
          clientName: quoteRequests.clientName,
          celebrationType: quoteRequests.celebrationType,
          eventDate: quoteRequests.eventDate,
          estimatedPortions: quoteRequests.estimatedPortions,
          status: quoteRequests.status,
          createdAt: quoteRequests.createdAt,
        })
        .from(quoteRequests)
        .orderBy(desc(quoteRequests.createdAt))
        .limit(6),
    ]);

    return {
      totalProducts: Number(totalProducts),
      totalCategories: Number(totalCategories),
      totalPromotions: Number(totalPromotions),
      activePromotions: Number(activePromotions),
      totalQuotes: Number(totalQuotes),
      pendingQuotes: Number(pendingQuotes),
      confirmedQuotes: Number(confirmedQuotes),
      latestQuotes,
    };
  } catch (error) {
    console.error('Database query failed in getAdminDashboardData:', error);
    throw new Error('No se pudo cargar el resumen del panel.', { cause: error });
  }
}

export async function listAdminCategories() {
  try {
    await ensureInitialSeed();
    const [cats, prodCounts] = await Promise.all([
      db
        .select()
        .from(categories)
        .orderBy(asc(categories.sortOrder), asc(categories.id)),
      db
        .select({
          categoryId: products.categoryId,
          total: count(),
        })
        .from(products)
        .groupBy(products.categoryId),
    ]);

    const countMap = new Map<number, number>(
      prodCounts.map((row) => [row.categoryId, Number(row.total)])
    );

    return cats.map((c) => ({
      ...c,
      productCount: countMap.get(c.id) ?? 0,
    }));
  } catch (error) {
    console.error('Database query failed in listAdminCategories:', error);
    throw new Error('No se pudieron consultar las categorías.', { cause: error });
  }
}

export async function createCategory(data: {
  name: string;
  description?: string | null;
  coverImageUrl?: string | null;
  sortOrder: number;
  isActive: boolean;
}) {
  try {
    const slug = `${slugify(data.name)}-${Date.now().toString().slice(-4)}`;
    const [created] = await db
      .insert(categories)
      .values({
        slug,
        name: data.name,
        description: data.description ?? null,
        coverImageUrl: data.coverImageUrl ?? null,
        sortOrder: data.sortOrder,
        isActive: data.isActive,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database query failed in createCategory:', error);
    throw new Error('No se pudo crear la categoría.', { cause: error });
  }
}

export async function updateCategory(
  id: number,
  data: Partial<{
    name: string;
    description: string | null;
    coverImageUrl: string | null;
    sortOrder: number;
    isActive: boolean;
  }>
) {
  try {
    const [updated] = await db
      .update(categories)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database query failed in updateCategory:', error);
    throw new Error('No se pudo actualizar la categoría.', { cause: error });
  }
}

export async function reorderCategories(orderedIds: number[]) {
  try {
    await db.transaction(async (tx) => {
      for (let idx = 0; idx < orderedIds.length; idx += 1) {
        await tx
          .update(categories)
          .set({ sortOrder: idx + 1, updatedAt: new Date() })
          .where(eq(categories.id, orderedIds[idx]));
      }
    });
  } catch (error) {
    console.error('Database query failed in reorderCategories:', error);
    throw new Error('No se pudo reordenar las categorías.', { cause: error });
  }
}

export async function deleteCategory(id: number) {
  try {
    const [{ total }] = await db
      .select({ total: count() })
      .from(products)
      .where(eq(products.categoryId, id));

    if (Number(total) > 0) {
      return { conflict: true as const };
    }

    await db.delete(categories).where(eq(categories.id, id));
    return { conflict: false as const };
  } catch (error) {
    console.error('Database query failed in deleteCategory:', error);
    throw new Error('No se pudo eliminar la categoría.', { cause: error });
  }
}

export async function listAdminProducts() {
  try {
    const [prods, cats, imgs] = await Promise.all([
      db.select().from(products).orderBy(desc(products.createdAt)),
      db.select({ id: categories.id, name: categories.name }).from(categories),
      db
        .select()
        .from(productImages)
        .orderBy(asc(productImages.sortOrder), asc(productImages.id)),
    ]);

    const catMap = new Map(cats.map((c) => [c.id, c]));
    const imgMap = new Map<number, typeof imgs>();
    for (const img of imgs) {
      const list = imgMap.get(img.productId) ?? [];
      list.push(img);
      imgMap.set(img.productId, list);
    }

    return prods.map((p) => ({
      ...p,
      category: catMap.get(p.categoryId) ?? null,
      images: imgMap.get(p.id) ?? [],
    }));
  } catch (error) {
    console.error('Database query failed in listAdminProducts:', error);
    throw new Error('No se pudieron cargar los productos.', { cause: error });
  }
}

export async function createProduct(data: {
  name: string;
  description: string;
  categoryId: number;
  isPublished: boolean;
  isFeatured: boolean;
  imageUrls: string[];
}) {
  try {
    return await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          name: data.name,
          description: data.description,
          categoryId: data.categoryId,
          isPublished: data.isPublished,
          isFeatured: data.isFeatured,
        })
        .returning();

      if (data.imageUrls.length > 0) {
        await tx.insert(productImages).values(
          data.imageUrls.map((url, idx) => ({
            productId: created.id,
            url,
            sortOrder: idx,
          }))
        );
      }

      const images = await tx
        .select()
        .from(productImages)
        .where(eq(productImages.productId, created.id))
        .orderBy(asc(productImages.sortOrder));

      return { ...created, images };
    });
  } catch (error) {
    console.error('Database query failed in createProduct:', error);
    throw new Error('No se pudo crear el producto.', { cause: error });
  }
}

export async function updateProduct(
  id: number,
  data: Partial<{
    name: string;
    description: string;
    categoryId: number;
    isPublished: boolean;
    isFeatured: boolean;
    imageUrls: string[];
  }>
) {
  try {
    return await db.transaction(async (tx) => {
      const { imageUrls, ...fields } = data;

      if (Array.isArray(imageUrls)) {
        await tx.delete(productImages).where(eq(productImages.productId, id));
        if (imageUrls.length > 0) {
          await tx.insert(productImages).values(
            imageUrls.map((url, idx) => ({
              productId: id,
              url,
              sortOrder: idx,
            }))
          );
        }
      }

      const [updated] = await tx
        .update(products)
        .set({
          ...fields,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated) return null;

      const images = await tx
        .select()
        .from(productImages)
        .where(eq(productImages.productId, id))
        .orderBy(asc(productImages.sortOrder));

      return { ...updated, images };
    });
  } catch (error) {
    console.error('Database query failed in updateProduct:', error);
    throw new Error('No se pudo actualizar el producto.', { cause: error });
  }
}

export async function deleteProduct(id: number) {
  try {
    await db.delete(products).where(eq(products.id, id));
  } catch (error) {
    console.error('Database query failed in deleteProduct:', error);
    throw new Error('No se pudo eliminar el producto.', { cause: error });
  }
}

export async function listAdminQuotes(filters: {
  q?: string;
  status?: QuoteStatusValue;
  from?: string;
  to?: string;
}) {
  try {
    const conditions = [];

    if (filters.status) {
      conditions.push(eq(quoteRequests.status, filters.status));
    }

    if (filters.q) {
      const pattern = `%${filters.q}%`;
      conditions.push(
        or(
          ilike(quoteRequests.clientName, pattern),
          ilike(quoteRequests.whatsapp, pattern),
          ilike(quoteRequests.referenceCode, pattern)
        )
      );
    }

    if (filters.from) {
      const fromDate = new Date(filters.from);
      if (!Number.isNaN(fromDate.getTime())) {
        conditions.push(gte(quoteRequests.eventDate, fromDate));
      }
    }

    if (filters.to) {
      const toDate = new Date(filters.to);
      if (!Number.isNaN(toDate.getTime())) {
        toDate.setHours(23, 59, 59, 999);
        conditions.push(lte(quoteRequests.eventDate, toDate));
      }
    }

    const rows = await db
      .select()
      .from(quoteRequests)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(quoteRequests.createdAt));

    const histories = await db
      .select()
      .from(quoteStatusHistory)
      .orderBy(desc(quoteStatusHistory.createdAt));

    const historyMap = new Map<number, typeof histories>();
    for (const h of histories) {
      const list = historyMap.get(h.quoteId) ?? [];
      list.push(h);
      historyMap.set(h.quoteId, list);
    }

    return rows.map((row) => ({
      ...row,
      history: historyMap.get(row.id) ?? [],
    }));
  } catch (error) {
    console.error('Database query failed in listAdminQuotes:', error);
    throw new Error('No se pudieron cargar las cotizaciones.', { cause: error });
  }
}

export async function updateAdminQuote(
  id: number,
  patch: {
    status?: QuoteStatusValue;
    privateNotes?: string | null;
    internalAmount?: string | number | null;
    historyNote?: string;
  }
) {
  try {
    return await db.transaction(async (tx) => {
      const [current] = await tx
        .select()
        .from(quoteRequests)
        .where(eq(quoteRequests.id, id))
        .limit(1);

      if (!current) return null;

      const updateFields: Partial<typeof quoteRequests.$inferInsert> = {
        updatedAt: new Date(),
      };

      if (patch.status) {
        updateFields.status = patch.status;
      }
      if (patch.privateNotes !== undefined) {
        updateFields.privateNotes = patch.privateNotes === '' ? null : patch.privateNotes;
      }
      if (patch.internalAmount !== undefined) {
        if (patch.internalAmount === '' || patch.internalAmount === null) {
          updateFields.internalAmount = null;
        } else {
          const parsed = Number(patch.internalAmount);
          if (!Number.isNaN(parsed)) {
            updateFields.internalAmount = parsed.toFixed(2);
          }
        }
      }

      const [updated] = await tx
        .update(quoteRequests)
        .set(updateFields)
        .where(eq(quoteRequests.id, id))
        .returning();

      if (patch.status && patch.status !== current.status) {
        await tx.insert(quoteStatusHistory).values({
          quoteId: id,
          fromStatus: current.status,
          toStatus: patch.status,
          note: patch.historyNote || `Estado actualizado a ${patch.status}`,
        });
      }

      const history = await tx
        .select()
        .from(quoteStatusHistory)
        .where(eq(quoteStatusHistory.quoteId, id))
        .orderBy(desc(quoteStatusHistory.createdAt));

      return { ...updated, history };
    });
  } catch (error) {
    console.error('Database query failed in updateAdminQuote:', error);
    throw new Error('No se pudo actualizar la cotización.', { cause: error });
  }
}

export async function getSiteSettings() {
  try {
    await ensureInitialSeed();
    const [row] = await db
      .select()
      .from(siteSettings)
      .where(eq(siteSettings.id, 'main'))
      .limit(1);
    if (!row) return null;
    return {
      ...row,
      storyImages:
        Array.isArray(row.storyImages) && row.storyImages.length > 0
          ? row.storyImages
          : row.storyImageUrl
            ? [row.storyImageUrl]
            : [],
    };
  } catch (error) {
    console.error('Database query failed in getSiteSettings:', error);
    throw new Error('No se pudo leer la configuración del sitio.', { cause: error });
  }
}

export async function updateSiteSettings(
  payload: Record<string, unknown>
) {
  try {
    await ensureInitialSeed();
    const [updated] = await db
      .update(siteSettings)
      .set({
        ...payload,
        updatedAt: new Date(),
      })
      .where(eq(siteSettings.id, 'main'))
      .returning();
    if (!updated) return null;
    return {
      ...updated,
      storyImages:
        Array.isArray(updated.storyImages) && updated.storyImages.length > 0
          ? updated.storyImages
          : updated.storyImageUrl
            ? [updated.storyImageUrl]
            : [],
    };
  } catch (error) {
    console.error('Database query failed in updateSiteSettings:', error);
    throw new Error('No se pudo guardar la configuración del sitio.', { cause: error });
  }
}

export async function saveUploadedMedia(input: {
  folder: string;
  filename: string;
  mimeType: string;
  buffer: Buffer;
}) {
  try {
    await db.insert(uploadedMedia).values({
      folder: input.folder,
      filename: input.filename,
      mimeType: input.mimeType,
      dataBase64: input.buffer.toString('base64'),
      sizeBytes: input.buffer.length,
    });
    return `/api/media/${input.folder}/${input.filename}`;
  } catch (error) {
    console.error('Database query failed in saveUploadedMedia:', error);
    throw new Error('No se pudo almacenar la imagen.', { cause: error });
  }
}

export async function getUploadedMedia(folder: string, filename: string) {
  try {
    const [row] = await db
      .select({
        mimeType: uploadedMedia.mimeType,
        dataBase64: uploadedMedia.dataBase64,
        sizeBytes: uploadedMedia.sizeBytes,
      })
      .from(uploadedMedia)
      .where(and(eq(uploadedMedia.folder, folder), eq(uploadedMedia.filename, filename)))
      .limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database query failed in getUploadedMedia:', error);
    return null;
  }
}

export async function listAdminPromotions() {
  try {
    await ensureInitialSeed();
    return await db
      .select()
      .from(promotions)
      .orderBy(asc(promotions.sortOrder), desc(promotions.createdAt));
  } catch (error) {
    console.error('Database query failed in listAdminPromotions:', error);
    throw new Error('No se pudieron consultar las promociones.', { cause: error });
  }
}

export async function createPromotion(data: {
  kicker: string;
  title: string;
  subtitle: string;
  highlight?: string | null;
  imageUrl?: string | null;
  ctaLabel: string;
  secondaryCtaLabel?: string | null;
  startsAt?: Date | null;
  endsAt?: Date | null;
  isActive: boolean;
  sortOrder: number;
}) {
  try {
    const [created] = await db
      .insert(promotions)
      .values({
        kicker: data.kicker,
        title: data.title,
        subtitle: data.subtitle,
        highlight: data.highlight ?? null,
        imageUrl: data.imageUrl ?? null,
        ctaLabel: data.ctaLabel,
        secondaryCtaLabel: data.secondaryCtaLabel ?? null,
        startsAt: data.startsAt ?? null,
        endsAt: data.endsAt ?? null,
        isActive: data.isActive,
        sortOrder: data.sortOrder,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database query failed in createPromotion:', error);
    throw new Error('No se pudo crear la promoción.', { cause: error });
  }
}

export async function updatePromotion(
  id: number,
  data: Partial<{
    kicker: string;
    title: string;
    subtitle: string;
    highlight: string | null;
    imageUrl: string | null;
    ctaLabel: string;
    secondaryCtaLabel: string | null;
    startsAt: Date | null;
    endsAt: Date | null;
    isActive: boolean;
    sortOrder: number;
  }>
) {
  try {
    const [updated] = await db
      .update(promotions)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(promotions.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database query failed in updatePromotion:', error);
    throw new Error('No se pudo actualizar la promoción.', { cause: error });
  }
}

export async function deletePromotion(id: number) {
  try {
    await db.delete(promotions).where(eq(promotions.id, id));
  } catch (error) {
    console.error('Database query failed in deletePromotion:', error);
    throw new Error('No se pudo eliminar la promoción.', { cause: error });
  }
}
