import { ArrowLeft } from 'lucide-react';
import { Link } from '../lib/router';

export function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FDFBFA] text-[#3D241C] py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8 bg-white p-6 sm:p-10 rounded-2xl border border-[#C59B5F]/30 shadow-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#59463F] hover:text-[#3D241C]"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </Link>

        <header className="space-y-2 border-b border-[#C59B5F]/20 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#845D24]">
            PASTELERÍA LA VIÑA DULCE
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#3D241C]">
            Política de Privacidad
          </h1>
        </header>

        <div className="space-y-5 text-sm sm:text-base text-[#59463F] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">1. Responsable del tratamiento</h2>
            <p>
              PASTELERÍA LA VIÑA DULCE, ubicada en Loja (18 de Noviembre 211-11 y Mercadillo, junto a
              Farmacias Mía), correo de contacto{' '}
              <a href="mailto:lavinadulce16@gmail.com" className="underline text-[#3D241C]">
                lavinadulce16@gmail.com
              </a>
              , es responsable del tratamiento de los datos enviados a través del formulario de
              cotización.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">2. Datos recopilados y finalidad</h2>
            <p>
              Recopilamos tu nombre, número de WhatsApp, correo opcional, detalles del evento y
              fotografías de referencia con la única finalidad de elaborar tu cotización
              personalizada, coordinar sabores o diseños y gestionar tu pedido para retiro en
              nuestro local.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">3. Acceso restringido y confidencialidad</h2>
            <p>
              Las solicitudes enviadas y las fotografías adjuntas en el formulario se almacenan de
              forma protegida y solo pueden ser consultadas por la administración autorizada de
              PASTELERÍA LA VIÑA DULCE. No vendemos ni cedemos tus datos personales a terceros.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">4. Derechos del titular</h2>
            <p>
              Puedes solicitar en cualquier momento la actualización o eliminación de tu solicitud
              escribiendo a{' '}
              <a href="mailto:lavinadulce16@gmail.com" className="underline text-[#3D241C]">
                lavinadulce16@gmail.com
              </a>{' '}
              o por WhatsApp al +593 99 563 9050.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#FDFBFA] text-[#3D241C] py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto space-y-8 bg-white p-6 sm:p-10 rounded-2xl border border-[#C59B5F]/30 shadow-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#59463F] hover:text-[#3D241C]"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </Link>

        <header className="space-y-2 border-b border-[#C59B5F]/20 pb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#845D24]">
            PASTELERÍA LA VIÑA DULCE
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#3D241C]">
            Términos del Servicio
          </h1>
        </header>

        <div className="space-y-5 text-sm sm:text-base text-[#59463F] leading-relaxed">
          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">1. Cotizaciones personalizadas</h2>
            <p>
              Cada pastel artesanal se elabora bajo pedido. El envío del formulario registra una
              solicitud de cotización sujeta a confirmación de disponibilidad, diseño final y
              condiciones acordadas directamente por WhatsApp.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">2. Anticipación y reservas</h2>
            <p>
              Las fechas están sujetas a la anticipación mínima configurada en el calendario y a la
              confirmación expresa con el equipo de pastelería.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">3. Retiro exclusivo en local</h2>
            <p>
              Todos los pedidos se entregan únicamente en nuestro local ubicado en Loja (18 de
              Noviembre 211-11 y Mercadillo, junto a Farmacias Mía), en horario de lunes a domingo,
              08:00 a 20:30.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-2xl text-[#3D241C]">4. Imágenes de referencia</h2>
            <p>
              Las fotografías adjuntas por el cliente y las del catálogo sirven como guía creativa;
              cada pastel artesanal se adapta manualmente manteniendo armonía cromática y calidad.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
