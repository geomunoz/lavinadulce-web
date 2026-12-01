export function sanitizePhoneForWa(raw?: string | null): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, '');
  return digits.length >= 8 ? digits : null;
}

export interface QuoteMessageInput {
  referenceCode: string;
  clientName: string;
  whatsapp: string;
  email?: string | null;
  celebrationType: string;
  eventDate: string;
  estimatedPortions: number;
  cakeDescription: string;
  desiredTheme: string;
  hasReferenceImage: boolean;
}

export function buildQuoteWhatsAppMessage(data: QuoteMessageInput): string {
  const lines = [
    'Hola *LA VIÑA DULCE*, acabo de registrar una solicitud de cotización:',
    '',
    `*Código:* ${data.referenceCode}`,
    `*Cliente:* ${data.clientName}`,
    `*WhatsApp:* ${data.whatsapp}`,
    data.email ? `*Correo:* ${data.email}` : null,
    `*Tipo de celebración:* ${data.celebrationType}`,
    `*Fecha del evento:* ${data.eventDate}`,
    `*Porciones aproximadas:* ${data.estimatedPortions}`,
    `*Diseño / temática:* ${data.desiredTheme}`,
    `*Descripción:* ${data.cakeDescription}`,
    data.hasReferenceImage ? '*Imagen de referencia:* Adjuntada en la plataforma' : null,
  ].filter(Boolean);

  return lines.join('\n');
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string | null {
  const clean = sanitizePhoneForWa(phone);
  if (!clean) return null;
  return `https://wa.me/${clean}?text=${encodeURIComponent(message)}`;
}
