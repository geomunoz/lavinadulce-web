import { MessageCircle } from 'lucide-react';
import { sanitizePhoneForWa } from '../../lib/whatsapp';

export function FloatingWhatsApp({ whatsappNumber }: { whatsappNumber?: string | null }) {
  const clean = sanitizePhoneForWa(whatsappNumber);
  if (!clean) return null;

  return (
    <a
      href={`https://wa.me/${clean}?text=${encodeURIComponent(
        'Hola LA VIÑA DULCE, quisiera información sobre un pastel personalizado.'
      )}`}
      target="_blank"
      rel="noreferrer"
      aria-label="Escribir por WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-3 rounded-lg bg-[#25D366] text-white shadow-md hover:opacity-95 transition-opacity"
    >
      <MessageCircle className="w-5 h-5" />
      <span className="hidden sm:inline text-xs tracking-wider uppercase font-semibold">
        WhatsApp
      </span>
    </a>
  );
}
