import { z } from 'zod';

export const publicQuoteSchema = z.object({
  clientName: z.string().trim().min(2, 'Ingresa tu nombre').max(120),
  whatsapp: z.string().trim().min(7, 'Ingresa un número de WhatsApp válido').max(30),
  email: z.string().trim().email('Correo inválido').optional().or(z.literal('')),
  celebrationType: z.string().trim().min(2, 'Selecciona el tipo de celebración').max(100),
  eventDate: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Fecha del evento inválida'),
  estimatedPortions: z.coerce.number().int().min(5, 'Mínimo 5 porciones').max(2000),
  cakeDescription: z.string().trim().min(5, 'Describe brevemente el pastel').max(2000),
  desiredTheme: z.string().trim().min(2, 'Indica el diseño o temática deseada').max(500),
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
