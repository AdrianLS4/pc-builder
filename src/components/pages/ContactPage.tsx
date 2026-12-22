import React, { useState } from 'react';
import { ActivePage, BuildConfiguration, ComponentCategory } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';
import { getActiveSellerWhatsappNumber } from '../../utils/whatsappShare';

interface ContactPageProps {
  onNavigate: (page: ActivePage) => void;
  build: BuildConfiguration;
  context?: 'store' | 'builder';
  contactEmail?: string;
}

const BUILD_SLOT_LABELS: Record<ComponentCategory, string> = {
  cpu: 'Procesador',
  motherboard: 'Placa Madre',
  ram: 'Memoria RAM',
  gpu: 'Tarjeta Gráfica',
  storage: 'Almacenamiento',
  cooler: 'Refrigeración',
  psu: 'Fuente de Poder',
  case: 'Gabinete',
};

export const ContactPage: React.FC<ContactPageProps> = ({
  build,
  context = 'builder',
  contactEmail = 'mundo.ire@gmail.com',
}) => {
  const isStore = context === 'store';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState(
    isStore ? 'Consulta sobre disponibilidad de producto' : 'Asesoría para compra de ensamble',
  );
  const [message, setMessage] = useState('');
  const [attachCurrentBuild, setAttachCurrentBuild] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [lastMailtoUrl, setLastMailtoUrl] = useState<string>('');
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState<string>('');
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(null);

  const installedCount = Object.values(build).filter(Boolean).length;

  const buildFormattedInquiry = () => {
    const lines = [
      `Hola Mundo IRE, les escribo desde el formulario de contacto:`,
      '',
      `Nombre: ${name.trim()}`,
      `Correo: ${email.trim()}`,
      `Motivo: ${subject}`,
      '',
      `Mensaje:`,
      message.trim(),
    ];

    if (!isStore && attachCurrentBuild && installedCount > 0) {
      const slots = (Object.keys(BUILD_SLOT_LABELS) as ComponentCategory[])
        .map((cat) => {
          const item = build[cat];
          if (!item) return null;
          return `• ${BUILD_SLOT_LABELS[cat]}: ${item.name} ($${item.priceUSD})`;
        })
        .filter((line): line is string => Boolean(line));

      const total = Object.values(build).reduce((acc, c) => acc + (c?.priceUSD ?? 0), 0);
      if (slots.length > 0) {
        lines.push('', 'Ensamble adjunto:', ...slots, `Total estimado: $${total.toFixed(2)} USD`);
      }
    }

    return lines.join('\n');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const body = buildFormattedInquiry();
    const fullSubject = `[Mundo IRE] ${subject} — ${name.trim()}`;
    const mailtoUrl = `mailto:${encodeURIComponent(contactEmail)}?subject=${encodeURIComponent(
      fullSubject,
    )}&body=${encodeURIComponent(body)}`;
    const waUrl = `https://wa.me/${getActiveSellerWhatsappNumber()}?text=${encodeURIComponent(
      body,
    )}`;

    setLastMailtoUrl(mailtoUrl);
    setLastWhatsappUrl(waUrl);
    setSubmitted(true);
    soundEffects.playSuccessChime();

    if (typeof window !== 'undefined') {
      window.location.href = mailtoUrl;
    }
  };

  const contactFaqs = isStore
    ? [
        {
          q: '¿Cómo consulto stock o realizo un pedido?',
          a: 'Podés escribirnos por este formulario o directo por WhatsApp desde cualquier producto y nuestro equipo te confirma disponibilidad y entrega al instante.',
        },
        {
          q: '¿Qué métodos de pago aceptan?',
          a: 'Trabajamos con Pago Móvil, Binance y otras opciones que te confirmamos al momento de concretar tu compra.',
        },
        {
          q: '¿Los productos son nuevos y tienen garantía?',
          a: 'Sí, todos los periféricos y componentes de Mundo IRE son nuevos y cuentan con respaldo directo ante defectos de fábrica.',
        },
        {
          q: '¿Qué hago si busco un producto que no está en la tienda?',
          a: 'Escribinos el modelo exacto por aquí y verificamos disponibilidad o te enviamos una cotización a medida.',
        },
      ]
    : [
        {
          q: '¿La asesoría técnica tiene algún costo adicional?',
          a: 'No. La asesoría técnica y revisión de compatibilidad por parte de nuestros especialistas en hardware es 100% gratuita.',
        },
        {
          q: '¿Puedo solicitar que me envíen la computadora armada y testeada?',
          a: 'Sí. Podés marcar la opción de "Ensamble profesional y gestión térmica" en el resumen. Nuestros técnicos arman el equipo, actualizan la BIOS y realizan pruebas antes de entregarlo.',
        },
        {
          q: '¿Qué garantía tienen las piezas cotizadas?',
          a: 'Todos los componentes ofrecidos en la plataforma cuentan con garantía oficial de fábrica.',
        },
        {
          q: '¿Qué hago si quiero una pieza que no aparece en el catálogo?',
          a: 'Envianos un mensaje con el modelo exacto. Nuestro equipo validará la compatibilidad con tu ensamble actual y te enviará una cotización personalizada.',
        },
      ];

  const subjectOptions = isStore
    ? [
        'Consulta sobre disponibilidad de producto',
        'Recomendación de periféricos o componentes',
        'Cotización por volumen o empresas',
        'Producto no listado en la tienda',
        'Soporte y garantía',
      ]
    : [
        'Asesoría para compra de ensamble',
        'Consulta sobre compatibilidad de socket o fuente',
        'Cotización por volumen o empresas',
        'Sugerencia o pieza no listada en catálogo',
        'Soporte técnico y garantía',
      ];

  if (isStore) {
    return (
      <article className="w-full bg-white text-[#111111] py-14 md:py-20">
        <div className="max-w-[1040px] mx-auto px-6 sm:px-10">
          <div className="text-center max-w-2xl mx-auto space-y-3 mb-14">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#4c7a19]">
              Atención al Cliente · Mundo IRE
            </span>
            <h1 className="text-3xl sm:text-5xl font-semibold text-[#111111] tracking-tight">
              ¿En qué te podemos ayudar hoy?
            </h1>
            <p className="text-sm sm:text-base text-[#5e665c] leading-relaxed">
              Consultanos por stock, envíos, garantías o recomendaciones para tu escritorio.
            </p>
          </div>

          <div className="max-w-2xl mx-auto mb-20 rounded-2xl bg-[#f5f5f5] p-6 sm:p-9">
            <div className="mb-6 flex items-center gap-3.5 border-b border-[#e4e6e2] pb-5">
              <div className="w-10 h-10 rounded-xl bg-[#111111] flex items-center justify-center text-[#c5e964] shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#6d766b] block">
                  Correo directo
                </span>
                <a
                  href={`mailto:${contactEmail}`}
                  className="text-sm font-semibold text-[#111111] hover:underline break-all"
                >
                  {contactEmail}
                </a>
              </div>
            </div>

            {submitted ? (
              <div className="text-center py-8 space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#111111] text-[#c5e964] flex items-center justify-center mx-auto">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-2xl font-semibold text-[#111111]">
                  ¡Tu correo está listo para enviar!
                </h3>
                <p className="text-sm text-[#5c645a] max-w-sm mx-auto">
                  Abrimos tu app de correo con todo prellenado hacia{' '}
                  <span className="font-medium text-[#111111]">{contactEmail}</span>. Si no se abrió, usá los botones de abajo.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {lastMailtoUrl && (
                    <a
                      href={lastMailtoUrl}
                      className="px-5 py-2.5 rounded-full bg-[#111111] text-white text-xs font-semibold hover:bg-[#c5e964] hover:text-[#17200b] transition-colors"
                    >
                      Abrir correo de nuevo
                    </a>
                  )}
                  {lastWhatsappUrl && (
                    <a
                      href={lastWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2.5 rounded-full border border-[#d6dbd4] bg-white text-[#111111] text-xs font-semibold hover:border-[#111111] transition-colors"
                    >
                      Enviar por WhatsApp
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="px-5 py-2.5 rounded-full text-xs text-[#666f64] hover:text-[#111111] cursor-pointer"
                  >
                    Nueva consulta
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-[#3e453d] block mb-1">Nombre completo</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Sofía Hernández"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#dfe3dd] focus:border-[#111111] rounded-xl text-xs text-[#111111] focus:outline-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-[#3e453d] block mb-1">Correo electrónico</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="sofia@ejemplo.com"
                      className="w-full px-3.5 py-2.5 bg-white border border-[#dfe3dd] focus:border-[#111111] rounded-xl text-xs text-[#111111] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-[#3e453d] block mb-1">Motivo</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#dfe3dd] focus:border-[#111111] rounded-xl text-xs text-[#111111] focus:outline-none cursor-pointer"
                  >
                    {subjectOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-[#3e453d] block mb-1">Mensaje</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Contanos qué producto estás buscando o en qué podemos ayudarte..."
                    className="w-full px-3.5 py-2.5 bg-white border border-[#dfe3dd] focus:border-[#111111] rounded-xl text-xs text-[#111111] focus:outline-none transition-colors"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-full bg-[#111111] hover:bg-[#c5e964] text-white hover:text-[#17200b] font-semibold text-xs transition-colors cursor-pointer"
                >
                  Enviar mensaje
                </button>
              </form>
            )}
          </div>

          <section className="max-w-3xl mx-auto border-t border-[#e5e7e4] pt-14">
            <h2 className="text-2xl font-semibold tracking-tight text-[#111111]">
              Preguntas frecuentes
            </h2>
            <div className="mt-6 divide-y divide-[#e5e7e4] border-b border-[#e5e7e4]">
              {contactFaqs.map((faq, idx) => (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => {
                      setFaqOpenIndex(faqOpenIndex === idx ? null : idx);
                      soundEffects.playClick();
                    }}
                    className="w-full py-5 text-left flex items-center justify-between gap-4 text-sm font-medium text-[#111111] cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <svg
                      className={`w-4 h-4 text-[#6d766b] transition-transform ${
                        faqOpenIndex === idx ? 'rotate-180 text-[#111111]' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {faqOpenIndex === idx && (
                    <p className="pb-5 text-sm text-[#5c645a] leading-relaxed">
                      {faq.a}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </article>
    );
  }

  return (
    <div className="w-full py-12 md:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e]">
            Atención Directa y Especializada
          </span>
          <h1 className="text-3xl sm:text-5xl font-normal text-[#fafafa] tracking-tight">
            Estamos aquí para ayudarte a armar tu equipo perfecto
          </h1>
          <p className="text-sm sm:text-base text-[#b4b4b4] leading-relaxed">
            ¿Tenés dudas con algún socket, potencia de fuente o querés concretar la compra de tu ensamble? Comunicate con nuestros técnicos en hardware.
          </p>
        </div>

        <div className="max-w-2xl mx-auto mb-20">
          <div className="bg-[#181818]/60 backdrop-blur-md border border-[#2e2e2e] rounded-2xl p-6 md:p-8 shadow-xl shadow-black/20">
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#3ecf8e]/25 bg-[#121212]/60 px-4 py-3.5">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#1f4b37]/60 flex items-center justify-center text-[#3ecf8e] shrink-0">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="min-w-0">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-[#898989] block">
                    Correo Electrónico Directo
                  </span>
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-sm font-medium text-[#fafafa] hover:text-[#3ecf8e] transition-colors break-all"
                  >
                    {contactEmail}
                  </a>
                </div>
              </div>
            </div>

            {submitted ? (
              <div className="text-center py-10 space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#1f4b37] border border-[#3ecf8e] text-[#3ecf8e] flex items-center justify-center mx-auto">
                  <svg className="w-7 h-7 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-2xl font-normal text-[#fafafa]">
                  ¡Tu correo está listo para enviar!
                </h3>
                <p className="text-xs sm:text-sm text-[#b4b4b4] max-w-sm mx-auto">
                  Abrimos tu app de correo con el mensaje prellenado para{' '}
                  <span className="text-[#3ecf8e] font-medium">{contactEmail}</span>. Si no se abrió, usá los botones de abajo.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  {lastMailtoUrl && (
                    <a
                      href={lastMailtoUrl}
                      className="px-5 py-2 bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-xs font-semibold text-[#121212] rounded-full transition-colors"
                    >
                      Abrir correo de nuevo
                    </a>
                  )}
                  {lastWhatsappUrl && (
                    <a
                      href={lastWhatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-5 py-2 bg-[#242424] hover:bg-[#2e2e2e] text-xs text-[#fafafa] rounded-full border border-[#393939] transition-colors"
                    >
                      Enviar por WhatsApp
                    </a>
                  )}
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="px-4 py-2 text-xs text-[#9aa69a] hover:text-white transition-colors cursor-pointer"
                  >
                    Nueva consulta
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="text-center sm:text-left">
                  <h3 className="text-lg font-medium text-[#fafafa] mb-1">
                    Envíanos tu Consulta
                  </h3>
                  <p className="text-xs text-[#898989]">
                    Completa los campos a continuación para recibir asistencia técnica o una cotización formal.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs text-[#b4b4b4] block mb-1">Nombre Completo</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ej. Sofía Hernández"
                      className="w-full px-3.5 py-2.5 bg-[#121212]/70 border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-[#b4b4b4] block mb-1">Correo Electrónico</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="sofia@ejemplo.com"
                      className="w-full px-3.5 py-2.5 bg-[#121212]/70 border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs text-[#b4b4b4] block mb-1">Motivo / Asunto</label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#121212]/70 border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors cursor-pointer"
                  >
                    {subjectOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs text-[#b4b4b4] block mb-1">Mensaje o Detalles</label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Escribe aquí tus dudas sobre el ensamble, presupuesto disponible o requerimientos para tus juegos y programas..."
                    className="w-full px-3.5 py-2.5 bg-[#121212]/70 border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors"
                  />
                </div>

                {installedCount > 0 && (
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-[#b4b4b4]">
                    <input
                      type="checkbox"
                      checked={attachCurrentBuild}
                      onChange={(e) => setAttachCurrentBuild(e.target.checked)}
                      className="accent-[#3ecf8e]"
                    />
                    <span>Adjuntar automáticamente las especificaciones de mi ensamble actual ({installedCount} piezas)</span>
                  </label>
                )}

                <button
                  type="submit"
                  className="w-full py-3 bg-[#3ecf8e] text-[#121212] font-medium text-xs rounded-full cursor-pointer hover:bg-[#3ecf8e]/90 transition-all"
                >
                  Enviar Mensaje Directo
                </button>
              </form>
            )}
          </div>
        </div>

        <div className="max-w-3xl mx-auto pt-10 border-t border-[#2e2e2e]">
          <div className="text-center mb-8">
            <h2 className="text-xs font-medium text-[#3ecf8e] uppercase tracking-wider mb-2">
              Centro de Ayuda
            </h2>
            <h3 className="text-2xl font-normal text-[#fafafa]">
              Preguntas Frecuentes
            </h3>
          </div>

          <div className="space-y-3">
            {contactFaqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#181818]/60 border border-[#2e2e2e] rounded-xl overflow-hidden"
              >
                <button
                  onClick={() => {
                    setFaqOpenIndex(faqOpenIndex === idx ? null : idx);
                    soundEffects.playClick();
                  }}
                  className="w-full p-4 text-left flex items-center justify-between text-sm font-medium text-[#fafafa] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <svg
                    className={`w-4 h-4 text-[#898989] transition-transform ${
                      faqOpenIndex === idx ? 'rotate-180 text-[#3ecf8e]' : ''
                    }`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {faqOpenIndex === idx && (
                  <div className="px-4 pb-4 text-xs text-[#b4b4b4] leading-relaxed border-t border-[#2e2e2e] pt-3">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
