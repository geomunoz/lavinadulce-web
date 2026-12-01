import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createServer as createViteServer } from 'vite';
import * as dotenv from 'dotenv';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  createCategory,
  createProduct,
  createPublicQuoteRequest,
  deleteCategory,
  deleteProduct,
  getAdminDashboardData,
  getPublicHomeData,
  getSiteSettings,
  listAdminCategories,
  listAdminProducts,
  listAdminQuotes,
  reorderCategories,
  updateAdminQuote,
  updateCategory,
  updateProduct,
  updateSiteSettings,
  type QuoteStatusValue,
} from './src/db/repository.ts';
import { updateAuthorizedAdminEmail } from './src/db/users.ts';
import { categorySchema, productSchema, publicQuoteSchema } from './src/lib/validation.ts';
import { buildQuoteWhatsAppMessage, buildWhatsAppUrl } from './src/lib/whatsapp.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const UPLOAD_ROOT = path.join(process.cwd(), 'public', 'uploads');
const ALLOWED_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const VALID_FOLDERS = new Set(['products', 'categories', 'quotes', 'brand']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME[file.mimetype]) {
      cb(new Error('Formato no permitido. Usa JPG, PNG o WebP.'));
      return;
    }
    cb(null, true);
  },
});

async function saveBufferImage(
  file: Express.Multer.File,
  folder: 'products' | 'categories' | 'quotes' | 'brand'
): Promise<string> {
  const ext = ALLOWED_MIME[file.mimetype];
  if (!ext) {
    throw new Error('Formato no permitido. Usa JPG, PNG o WebP.');
  }
  const targetDir = path.join(UPLOAD_ROOT, folder);
  await fs.promises.mkdir(targetDir, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomUUID()}.${ext}`;
  await fs.promises.writeFile(path.join(targetDir, filename), file.buffer);
  return `/uploads/${folder}/${filename}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  await fs.promises.mkdir(UPLOAD_ROOT, { recursive: true });
  app.use('/uploads', express.static(UPLOAD_ROOT));
  app.use('/assets', express.static(path.join(process.cwd(), 'public', 'assets')));

  // --- PUBLIC ROUTES ---

  app.get('/api/public/home', async (_req, res) => {
    try {
      const data = await getPublicHomeData();
      const mapsApiKey =
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
      res.json({ ...data, mapsApiKey });
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error cargando portada',
      });
    }
  });

  app.post('/api/public/quotes', upload.single('referenceImage'), async (req, res) => {
    try {
      const parsed = publicQuoteSchema.safeParse({
        clientName: req.body.clientName,
        whatsapp: req.body.whatsapp,
        email: req.body.email ?? '',
        celebrationType: req.body.celebrationType,
        eventDate: req.body.eventDate,
        estimatedPortions: req.body.estimatedPortions,
        cakeDescription: req.body.cakeDescription,
        desiredTheme: req.body.desiredTheme,
      });

      if (!parsed.success) {
        return res.status(400).json({
          error: parsed.error.issues[0]?.message ?? 'Datos de cotización inválidos.',
        });
      }

      let referenceImageUrl: string | null = null;
      if (req.file) {
        referenceImageUrl = await saveBufferImage(req.file, 'quotes');
      }

      const eventDate = new Date(parsed.data.eventDate);
      const { quote, businessWhatsapp } = await createPublicQuoteRequest({
        clientName: parsed.data.clientName,
        whatsapp: parsed.data.whatsapp,
        email: parsed.data.email || null,
        celebrationType: parsed.data.celebrationType,
        eventDate,
        estimatedPortions: parsed.data.estimatedPortions,
        cakeDescription: parsed.data.cakeDescription,
        desiredTheme: parsed.data.desiredTheme,
        referenceImageUrl,
      });

      const message = buildQuoteWhatsAppMessage({
        referenceCode: quote.referenceCode,
        clientName: quote.clientName,
        whatsapp: quote.whatsapp,
        email: quote.email,
        celebrationType: quote.celebrationType,
        eventDate: quote.eventDate.toISOString().slice(0, 10),
        estimatedPortions: quote.estimatedPortions,
        cakeDescription: quote.cakeDescription,
        desiredTheme: quote.desiredTheme,
        hasReferenceImage: Boolean(quote.referenceImageUrl),
      });

      const whatsappUrl = buildWhatsAppUrl(businessWhatsapp, message);

      return res.status(201).json({
        ok: true,
        referenceCode: quote.referenceCode,
        whatsappUrl,
        message,
      });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'No se pudo registrar la cotización.',
      });
    }
  });

  // --- ADMIN PROTECTED ROUTES ---

  app.get('/api/admin/me', requireAuth, (req: AuthRequest, res) => {
    res.json(req.adminUser);
  });

  app.get('/api/admin/dashboard', requireAuth, async (_req, res) => {
    try {
      const data = await getAdminDashboardData();
      res.json(data);
    } catch (error) {
      res.status(500).json({
        error: error instanceof Error ? error.message : 'Error cargando panel.',
      });
    }
  });

  app.post('/api/admin/upload', requireAuth, upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: 'Archivo de imagen requerido.' });
      }
      const rawFolder = String(req.body.folder || 'products');
      const folder = VALID_FOLDERS.has(rawFolder)
        ? (rawFolder as 'products' | 'categories' | 'quotes' | 'brand')
        : 'products';

      const url = await saveBufferImage(req.file, folder);
      return res.json({ url });
    } catch (error) {
      return res.status(400).json({
        error: error instanceof Error ? error.message : 'Error subiendo imagen.',
      });
    }
  });

  // Categories
  app.get('/api/admin/categories', requireAuth, async (_req, res) => {
    try {
      const rows = await listAdminCategories();
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.post('/api/admin/categories', requireAuth, async (req, res) => {
    try {
      const parsed = categorySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
      }
      const created = await createCategory(parsed.data);
      return res.status(201).json(created);
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.patch('/api/admin/categories/reorder', requireAuth, async (req, res) => {
    try {
      const orderedIds = Array.isArray(req.body.orderedIds)
        ? req.body.orderedIds.map((v: unknown) => Number(v)).filter((n: number) => Number.isInteger(n) && n > 0)
        : [];
      await reorderCategories(orderedIds);
      res.json({ ok: true });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.patch('/api/admin/categories/:id', requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID inválido.' });
      }
      const parsed = categorySchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
      }
      const updated = await updateCategory(id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Categoría no encontrada.' });
      return res.json(updated);
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID inválido.' });
      }
      const result = await deleteCategory(id);
      if (result.conflict) {
        return res.status(409).json({
          error: 'Mueve o elimina primero los productos asociados a esta categoría.',
        });
      }
      return res.json({ ok: true });
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  // Products
  app.get('/api/admin/products', requireAuth, async (_req, res) => {
    try {
      const rows = await listAdminProducts();
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.post('/api/admin/products', requireAuth, async (req, res) => {
    try {
      const parsed = productSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
      }
      const created = await createProduct(parsed.data);
      return res.status(201).json(created);
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.patch('/api/admin/products/:id', requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID inválido.' });
      }
      const parsed = productSchema.partial().safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Datos inválidos' });
      }
      const updated = await updateProduct(id, parsed.data);
      if (!updated) return res.status(404).json({ error: 'Producto no encontrado.' });
      return res.json(updated);
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.delete('/api/admin/products/:id', requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID inválido.' });
      }
      await deleteProduct(id);
      return res.json({ ok: true });
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  // Quotes
  app.get('/api/admin/quotes', requireAuth, async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : undefined;
      const status = typeof req.query.status === 'string' && req.query.status
        ? (req.query.status as QuoteStatusValue)
        : undefined;
      const from = typeof req.query.from === 'string' ? req.query.from : undefined;
      const to = typeof req.query.to === 'string' ? req.query.to : undefined;

      const rows = await listAdminQuotes({ q, status, from, to });
      res.json(rows);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.patch('/api/admin/quotes/:id', requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'ID inválido.' });
      }
      const { status, privateNotes, internalAmount, historyNote } = req.body;
      const updated = await updateAdminQuote(id, {
        status,
        privateNotes,
        internalAmount,
        historyNote,
      });
      if (!updated) return res.status(404).json({ error: 'Cotización no encontrada.' });
      return res.json(updated);
    } catch (error) {
      return res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  // Settings
  app.get('/api/admin/settings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const settings = await getSiteSettings();
      const mapsApiKey =
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
      res.json({
        ...settings,
        authorizedAdminEmail: req.adminUser?.email ?? null,
        mapsApiKey,
      });
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  app.post('/api/admin/geocode', requireAuth, async (req, res) => {
    try {
      const rawAddress = typeof req.body?.address === 'string' ? req.body.address.trim() : '';
      if (!rawAddress) {
        return res.status(400).json({ error: 'Ingresa una dirección para buscar en el mapa.' });
      }
      const apiKey =
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || '';
      if (!apiKey) {
        return res.status(400).json({ error: 'Falta la clave de Google Maps en el servidor.' });
      }

      // Geocoding API v4 (server-side proxy to avoid CORS)
      const v4Url = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(
        rawAddress
      )}?languageCode=es`;
      const v4Res = await fetch(v4Url, {
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'results.placeId,results.location,results.formattedAddress',
          'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
        },
      });

      if (v4Res.status === 429) {
        return res.status(429).json({
          error: 'Se alcanzó el límite de consultas de Google Maps.',
          quotaExceeded: true,
        });
      }

      if (v4Res.ok) {
        const v4Data = (await v4Res.json()) as {
          results?: Array<{
            placeId?: string;
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const first = v4Data.results?.[0];
        if (
          first?.location?.latitude !== undefined &&
          first?.location?.longitude !== undefined
        ) {
          return res.json({
            lat: first.location.latitude,
            lng: first.location.longitude,
            formattedAddress: first.formattedAddress ?? rawAddress,
            placeId: first.placeId ?? null,
          });
        }
      }

      // Fallback to Places API (New) searchText server-side if Geocoding v4 returned empty/unavailable
      const placesRes = await fetch('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'places.id,places.formattedAddress,places.location',
        },
        body: JSON.stringify({ textQuery: rawAddress, languageCode: 'es' }),
      });

      if (placesRes.status === 429) {
        return res.status(429).json({
          error: 'Se alcanzó el límite de consultas de Google Maps.',
          quotaExceeded: true,
        });
      }

      if (placesRes.ok) {
        const placesData = (await placesRes.json()) as {
          places?: Array<{
            id?: string;
            formattedAddress?: string;
            location?: { latitude?: number; longitude?: number };
          }>;
        };
        const firstPlace = placesData.places?.[0];
        if (
          firstPlace?.location?.latitude !== undefined &&
          firstPlace?.location?.longitude !== undefined
        ) {
          return res.json({
            lat: firstPlace.location.latitude,
            lng: firstPlace.location.longitude,
            formattedAddress: firstPlace.formattedAddress ?? rawAddress,
            placeId: firstPlace.id ?? null,
          });
        }
      }

      return res.status(404).json({
        error: 'No se encontraron coordenadas exactas para esa dirección. Puedes hacer clic directamente en el mapa.',
      });
    } catch (error) {
      return res.status(500).json({
        error: error instanceof Error ? error.message : 'Error consultando geocodificación.',
      });
    }
  });

  app.patch('/api/admin/settings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const stringFields = [
        'businessName',
        'logoUrl',
        'heroImageUrl',
        'heroTitle',
        'heroSubtitle',
        'promoKicker',
        'promoTitle',
        'promoSubtitle',
        'promoHighlight',
        'promoImageUrl',
        'storyTitle',
        'storyBody',
        'storyImageUrl',
        'ingredientsTitle',
        'ingredientsBody',
        'customDesignTitle',
        'customDesignBody',
        'otherLinesImageUrl',
        'whatsappNumber',
        'instagramUrl',
        'facebookUrl',
        'contactEmail',
        'address',
        'businessHours',
        'mapPlaceTitle',
        'mapAddress',
      ] as const;

      const payload: Record<string, string | number | boolean | string[] | null> = {};
      for (const key of stringFields) {
        if (key in req.body) {
          payload[key] =
            req.body[key] === '' || req.body[key] === null ? null : String(req.body[key]);
        }
      }

      if ('storyImages' in req.body && Array.isArray(req.body.storyImages)) {
        const cleanedImages = req.body.storyImages
          .map((item: unknown) => (typeof item === 'string' ? item.trim() : ''))
          .filter((item: string) => item.length > 0);
        payload.storyImages = cleanedImages;
        payload.storyImageUrl = cleanedImages[0] ?? null;
      }

      if ('promoActive' in req.body) {
        const raw = req.body.promoActive;
        payload.promoActive = raw === true || raw === 'true';
      }

      for (const coordKey of ['mapLat', 'mapLng'] as const) {
        if (coordKey in req.body) {
          const val = req.body[coordKey];
          if (val === '' || val === null || val === undefined) {
            payload[coordKey] = null;
          } else {
            const num = Number(val);
            payload[coordKey] = Number.isFinite(num) ? num : null;
          }
        }
      }

      const updated = await updateSiteSettings(payload);

      if (
        typeof req.body.authorizedAdminEmail === 'string' &&
        req.body.authorizedAdminEmail.includes('@') &&
        req.adminUser
      ) {
        await updateAuthorizedAdminEmail(req.adminUser.id, req.body.authorizedAdminEmail);
      }

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: error instanceof Error ? error.message : 'Error.' });
    }
  });

  // Multer / API error handler
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: 'La imagen excede el límite permitido de 5 MB.' });
    }
    if (err instanceof Error) {
      return res.status(400).json({ error: err.message });
    }
    next();
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LA VIÑA DULCE server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
