import React from 'react';
import { ArrowLeft, Cookie, FileText, ShieldCheck } from 'lucide-react';
import { ActivePage } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';

export type LegalSection = 'privacy' | 'terms' | 'cookies';

interface LegalPageProps {
  section: LegalSection;
  contactEmail?: string;
  onNavigate: (page: ActivePage) => void;
  onOpenCookieSettings: () => void;
}

const LEGAL_TABS: { id: LegalSection; label: string; Icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { id: 'privacy', label: 'Política de Privacidad', Icon: ShieldCheck },
  { id: 'terms', label: 'Términos y Condiciones', Icon: FileText },
  { id: 'cookies', label: 'Política de Cookies', Icon: Cookie },
];

export const LegalPage: React.FC<LegalPageProps> = ({
  section,
  contactEmail = 'mundo.ire@gmail.com',
  onNavigate,
  onOpenCookieSettings,
}) => {
  const switchTab = (next: LegalSection) => {
    soundEffects.playClick();
    onNavigate(next);
  };

  return (
    <div className="w-full py-10 md:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              soundEffects.playClick();
              onNavigate('home');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#181818]/60 px-3.5 py-2 text-xs font-medium text-[#d8e1d6] transition-colors hover:border-lime-300/35 hover:text-white cursor-pointer"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Volver al inicio
          </button>

          <span className="text-[11px] font-mono uppercase tracking-wider text-[#9db086]">
            Última actualización · Diciembre 2026
          </span>
        </div>

        <nav className="flex flex-wrap gap-2" aria-label="Documentos legales">
          {LEGAL_TABS.map(({ id, label, Icon }) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => switchTab(id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'border-lime-300/45 bg-lime-300/[0.12] text-lime-200'
                    : 'border-white/10 bg-[#181818]/60 text-[#b7c1b3] hover:border-white/25 hover:text-white'
                }`}
              >
                <Icon size={14} aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        <article className="rounded-3xl border border-[#2e2e2e] bg-[#181818]/60 backdrop-blur-md p-6 sm:p-10 space-y-6 text-sm leading-relaxed text-[#c9d0c5]">
          {section === 'privacy' && (
            <>
              <header className="space-y-2 border-b border-white/10 pb-5">
                <span className="text-[11px] font-mono uppercase tracking-widest text-lime-300">
                  Protección de Datos
                </span>
                <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                  Política de Privacidad
                </h1>
                <p className="text-xs sm:text-sm text-[#9ca79a]">
                  En Mundo IRE tratamos tu información con transparencia, recopilando únicamente los datos necesarios para asesorarte y validar la compatibilidad de tu PC.
                </p>
              </header>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-white">1. Información que procesamos</h2>
                <p>
                  Cuando utilizás el armador manual, el asistente guiado o enviás una consulta desde Contacto, podemos procesar las especificaciones de hardware seleccionadas, enlaces compartidos (<code className="text-lime-200">/list/...</code>) y los datos de contacto que ingreses voluntariamente (nombre, correo electrónico y detalles de tu consulta).
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-white">2. Finalidad del tratamiento</h2>
                <ul className="list-disc pl-5 space-y-1.5 text-[#bcc4b8]">
                  <li>Calcular compatibilidad física, eléctrica y térmica entre componentes mediante nuestro motor técnico y asistencia IA.</li>
                  <li>Generar y recuperar configuraciones compartidas y presupuestos solicitados por el usuario.</li>
                  <li>Responder consultas técnicas o solicitudes de cotización enviadas por correo electrónico.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-white">3. Terceros y conservación</h2>
                <p>
                  No vendemos ni cedemos datos personales a terceros con fines publicitarios. Las configuraciones compartidas permanecen almacenadas para permitir el acceso mediante su enlace único, y podés solicitar la modificación o eliminación de datos asociados a una consulta escribiendo a{' '}
                  <a href={`mailto:${contactEmail}`} className="text-lime-300 hover:underline">
                    {contactEmail}
                  </a>
                  .
                </p>
              </section>
            </>
          )}

          {section === 'terms' && (
            <>
              <header className="space-y-2 border-b border-white/10 pb-5">
                <span className="text-[11px] font-mono uppercase tracking-widest text-lime-300">
                  Condiciones de Uso
                </span>
                <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                  Términos y Condiciones
                </h1>
                <p className="text-xs sm:text-sm text-[#9ca79a]">
                  Condiciones aplicables al uso del configurador interactivo de hardware, estimaciones de compatibilidad y solicitudes de cotización de Mundo IRE.
                </p>
              </header>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-white">1. Catálogo, stock y precios</h2>
                <p>
                  Los precios publicados en dólares estadounidenses (USD) y la disponibilidad de componentes son referenciales en tiempo real y quedan sujetos a verificación final de inventario al momento de confirmar la compra con un asesor.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-white">2. Análisis de compatibilidad</h2>
                <p>
                  Las alertas de socket, memoria RAM, dimensiones de gabinete y consumo energético («Ángel de la Guarda») se calculan a partir de las especificaciones técnicas del catálogo. Ante casos borde o requerimientos específicos, nuestro equipo revisa el ensamble final antes del despacho o armado.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="text-base font-semibold text-white">3. Garantías y servicio de armado</h2>
                <p>
                  Los componentes cuentan con garantía oficial del fabricante según su categoría. El servicio opcional de ensamblado profesional incluye montaje, gestión de cables, actualización básica de BIOS y pruebas térmicas antes de la entrega.
                </p>
              </section>
            </>
          )}

          {section === 'cookies' && (
            <>
              <header className="space-y-2 border-b border-white/10 pb-5">
                <span className="text-[11px] font-mono uppercase tracking-widest text-lime-300">
                  Transparencia Técnica
                </span>
                <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                  Política de Cookies y Almacenamiento Local
                </h1>
                <p className="text-xs sm:text-sm text-[#9ca79a]">
                  Explicamos de forma clara qué cookies y mecanismos de almacenamiento local utiliza este sitio y cómo podés gestionarlos.
                </p>
              </header>

              <section className="space-y-3">
                <h2 className="text-base font-semibold text-white">1. Categorías utilizadas</h2>
                <div className="space-y-2.5">
                  <div className="rounded-2xl border border-white/10 bg-[#121212]/60 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-lime-300">
                      Estrictamente necesarias
                    </h3>
                    <p className="mt-1 text-xs text-[#c6cebf]">
                      Permiten el funcionamiento básico de navegación, registro de consentimiento (<code className="text-white">mundo_ire_cookie_consent_v1</code>) y protección de sesiones administrativas.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#121212]/60 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-lime-300">
                      Preferencias y borrador del configurador
                    </h3>
                    <p className="mt-1 text-xs text-[#c6cebf]">
                      Guardan localmente en tu navegador el progreso de piezas seleccionadas, las propuestas del asistente guiado y el historial temporal reciente para que no pierdas tu ensamble al recargar.
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-[#121212]/60 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-lime-300">
                      Métricas de uso (opcionales)
                    </h3>
                    <p className="mt-1 text-xs text-[#c6cebf]">
                      Medición agregada orientada exclusivamente a mejorar la experiencia del armador. No utilizamos cookies de publicidad ni seguimiento entre sitios.
                    </p>
                  </div>
                </div>
              </section>

              <section className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10">
                <p className="text-xs text-[#9ca79a]">
                  Podés cambiar o revocar tu consentimiento en cualquier momento.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    onOpenCookieSettings();
                  }}
                  className="rounded-xl bg-[#c5e964] px-4 py-2 text-xs font-bold text-[#17200b] transition-colors hover:bg-[#d8f685] cursor-pointer"
                >
                  Configurar preferencias de cookies
                </button>
              </section>
            </>
          )}
        </article>
      </div>
    </div>
  );
};
