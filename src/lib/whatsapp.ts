export function sanitizePhoneForWa(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 ? digits : null;
}

export function normalizeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(withProto);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export interface QuoteMessageInput {
  referenceCode: string;
  clientName: string;
  whatsapp: string;
  email?: string | null;
  celebrationType: string;
  eventDate: string;
  estimatedPortions?: number | null;
  cakeSize?: string | null;
  cakeShape?: string | null;
  tiersCount?: string | null;
  batterFlavor?: string | null;
  fillingType?: string | null;
  needsDelivery?: boolean;
  deliveryAddress?: string | null;
  cakeDescription?: string | null;
  desiredTheme: string;
  hasReferenceImage: boolean;
}

export function buildQuoteWhatsAppMessage(data: QuoteMessageInput): string {
  const lines = [
    'Hola *PASTELERÍA LA VIÑA DULCE*, acabo de registrar una solicitud de cotización:',
    '',
    `*Código:* ${data.referenceCode}`,
    `*Cliente:* ${data.clientName}`,
    `*WhatsApp:* ${data.whatsapp}`,
    data.email ? `*Correo:* ${data.email}` : null,
    `*Tipo de celebración:* ${data.celebrationType}`,
    `*Fecha del evento:* ${data.eventDate}`,
    data.estimatedPortions ? `*Porciones aproximadas:* ${data.estimatedPortions}` : null,
    data.cakeSize ? `*Tamaño / diámetro:* ${data.cakeSize}` : null,
    data.cakeShape ? `*Forma:* ${data.cakeShape}` : null,
    data.tiersCount ? `*Número de pisos:* ${data.tiersCount}` : null,
    data.batterFlavor ? `*Sabor / masa:* ${data.batterFlavor}` : null,
    data.fillingType ? `*Relleno:* ${data.fillingType}` : null,
    '*Retiro:* En nuestro local',
    `*Diseño / temática:* ${data.desiredTheme}`,
    data.cakeDescription ? `*Descripción:* ${data.cakeDescription}` : null,
    data.hasReferenceImage ? '*Imagen de referencia:* Adjuntada en la plataforma' : null,
  ].filter(Boolean);

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null {
  const clean = sanitizePhoneForWa(phone);
  if (!clean) return null;
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
