import { z } from 'zod';

export const publicQuoteSchema = z.object({
  clientName: z.string().trim().min(2, 'Ingresa tu nombre').max(120),
  whatsapp: z.string().trim().min(7, 'Ingresa un número de WhatsApp válido').max(30),
  email: z.string().trim().email('Correo inválido').optional().or(z.literal('')),
  celebrationType: z.string().trim().min(2, 'Selecciona el tipo de celebración').max(100),
  eventDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Fecha del evento inválida'),
  estimatedPortions: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? null : v),
    z.coerce
      .number()
      .int()
      .min(5, 'Mínimo 5 porciones')
      .max(2000, 'Máximo 2000 porciones')
      .nullable()
  ),
  cakeSize: z.string().trim().max(100).optional().or(z.literal('')),
  cakeShape: z.string().trim().max(100).optional().or(z.literal('')),
  tiersCount: z.string().trim().max(60).optional().or(z.literal('')),
  batterFlavor: z.string().trim().max(120).optional().or(z.literal('')),
  fillingType: z.string().trim().max(120).optional().or(z.literal('')),
  needsDelivery: z.preprocess((v) => v === true || v === 'true' || v === 'on', z.boolean().default(false)),
  deliveryAddress: z.string().trim().max(300).optional().or(z.literal('')),
  privacyAccepted: z.preprocess(
    (v) => (v === undefined || v === '' ? true : v === true || v === 'true' || v === 'on'),
    z.boolean().refine((val) => val === true, {
      message: 'Debes aceptar el tratamiento de tus datos según la Política de Privacidad.',
    })
  ),
  cakeDescription: z.string().trim().max(2000).optional().or(z.literal('')),
  desiredTheme: z.string().trim().max(500).optional().or(z.literal('')),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nombre requerido').max(100),
  description: z.string().trim().max(500).optional().nullable(),
  coverImageUrl: z.string().trim().optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Nombre requerido').max(120),
  description: z.string().trim().min(5, 'Descripción requerida').max(2000),
  categoryId: z.coerce.number().int().positive('Categoría inválida'),
  isPublished: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  imageUrls: z.array(z.string().min(1)).default([]),
});

export const promotionSchema = z.object({
  kicker: z.string().trim().min(2, 'Etiqueta requerida').max(80).default('Promoción de la Semana'),
  title: z.string().trim().min(3, 'Titular requerido').max(200),
  subtitle: z.string().trim().min(5, 'Descripción requerida').max(1000),
  highlight: z.string().trim().max(120).optional().nullable(),
  imageUrl: z.string().trim().optional().nullable(),
  ctaLabel: z.string().trim().min(2, 'Texto de botón requerido').max(60).default('Solicitar esta promoción'),
  secondaryCtaLabel: z.string().trim().max(60).optional().nullable(),
  startsAt: z.string().optional().nullable(),
  endsAt: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
});
