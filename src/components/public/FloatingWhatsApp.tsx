import { MessageCircle } from 'lucide-react';
import { sanitizePhoneForWa } from '../../lib/whatsapp';

export function FloatingWhatsApp({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const clean = sanitizePhoneForWa(whatsappNumber) ?? '593995639050';
  const href = `https://wa.me/${clean}?text=${encodeURIComponent(
    'Hola La Viña Dulce, quiero cotizar un pastel'
  )}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Cotizar pastel por WhatsApp"
      className="fixed bottom-20 md:bottom-5 right-4 sm:right-5 z-40 flex items-center gap-2 px-4 py-3 min-h-[46px] rounded-lg bg-[#25D366] text-white shadow-md hover:opacity-95 transition-opacity"
    >
      <MessageCircle className="w-5 h-5 shrink-0" />
      <span className="hidden sm:inline text-xs tracking-wider uppercase font-semibold">
        WhatsApp
      </span>
    </a>
  );
}
