import React, { useState } from 'react';
import { ActivePage, BuildConfiguration } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';

interface ContactPageProps {
  onNavigate: (page: ActivePage) => void;
  build: BuildConfiguration;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onNavigate, build }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Asesoría para compra de ensamble');
  const [message, setMessage] = useState('');
  const [attachCurrentBuild, setAttachCurrentBuild] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(null);

  const installedCount = Object.values(build).filter(Boolean).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    soundEffects.playSuccessChime();
  };

  const contactFaqs = [
    {
      q: '¿La asesoría técnica tiene algún costo adicional?',
      a: 'No. La asesoría técnica y revisión de compatibilidad por parte de nuestros especialistas en hardware es 100% gratuita.',
    },
    {
      q: '¿Puedo solicitar que me envíen la computadora armada y testeada?',
      a: 'Sí. Puedes marcar la opción de "Ensamble profesional y gestión térmica" en el resumen. Nuestros técnicos arman el equipo, aplican pasta térmica de alta conductividad, actualizan la BIOS y realizan pruebas de estrés antes del envío.',
    },
    {
      q: '¿Qué garantía tienen las piezas cotizadas?',
      a: 'Todos los componentes ofrecidos en la plataforma cuentan con garantía oficial de fábrica que va desde 1 año hasta 10 años (en el caso de fuentes Seasonic o memorias Corsair).',
    },
    {
      q: '¿Qué hago si quiero una pieza que no aparece en el catálogo?',
      a: 'Envíanos un mensaje a través de este formulario con el modelo exacto. Nuestro equipo validará la compatibilidad con tu ensamble actual y te enviará una cotización personalizada.',
    },
  ];

  return (
    <div className="w-full py-12 md:py-20">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        {/* SECCIÓN DE ENCABEZADO */}
        <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
          <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e]">
            Atención Directa y Especializada
          </span>
          <h1 className="text-3xl sm:text-5xl font-normal text-[#fafafa] tracking-tight">
            Estamos aquí para ayudarte a armar tu equipo perfecto
          </h1>
          <p className="text-sm sm:text-base text-[#b4b4b4] leading-relaxed">
            ¿Tienes dudas con algún socket, potencia de fuente o quieres concretar la compra de tu ensamble? Comunícate con nuestros técnicos en hardware.
          </p>
        </div>

        {/* CANALES DE CONTACTO & FORMULARIO (GRID) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-20">
          {/* SECCIÓN DE CANALES DE CONTACTO (LEFT) */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 space-y-6">
              <h3 className="text-base font-medium text-[#fafafa] pb-3 border-b border-[#2e2e2e]">
                Canales de Atención Directa
              </h3>

              <div className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                  </div>
                  <div>
                    <span className="text-xs text-[#898989] block">Correo Electrónico</span>
                    <a href="mailto:soporte@rigbuilder3d.com" className="text-sm text-[#fafafa] hover:text-[#3ecf8e] transition-colors">
                      soporte@rigbuilder3d.com
                    </a>
                    <p className="text-[11px] text-[#898989] mt-0.5">Respuesta en menos de 2 horas hábiles</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                  </div>
                  <div>
                    <span className="text-xs text-[#898989] block">WhatsApp Soporte y Cotizaciones</span>
                    <span className="text-sm text-[#fafafa] font-mono">+1 (800) 555-RIGS</span>
                    <p className="text-[11px] text-[#898989] mt-0.5">Lunes a Sábado de 09:00 a 20:00 hrs</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-full bg-[#181818] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e] shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                  </div>
                  <div>
                    <span className="text-xs text-[#898989] block">Taller y Laboratorio de Ensamblado</span>
                    <span className="text-sm text-[#fafafa]">Centro Tecnológico de Hardware</span>
                    <p className="text-[11px] text-[#898989] mt-0.5">Pruebas térmicas, cable management y benchmark</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Status of current user build */}
            <div className="p-5 rounded-2xl bg-[#181818] border border-[#2e2e2e] space-y-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e]">
                Tu Ensamble Activo
              </span>
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#b4b4b4]">{installedCount} de 8 componentes seleccionados</span>
                <button
                  onClick={() => {
                    onNavigate('summary');
                    soundEffects.playClick();
                  }}
                  className="text-[#3ecf8e] hover:underline"
                >
                  Ver resumen →
                </button>
              </div>
            </div>
          </div>

          {/* SECCIÓN DE FORMULARIO DE CONTACTO (RIGHT) */}
          <div className="lg:col-span-7">
            <div className="bg-[#121212] border border-[#2e2e2e] rounded-2xl p-6 md:p-8">
              {submitted ? (
                <div className="text-center py-12 space-y-4">
                  <div className="w-14 h-14 rounded-full bg-[#1f4b37] border border-[#3ecf8e] text-[#3ecf8e] flex items-center justify-center mx-auto">
                    <svg className="w-7 h-7 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-2xl font-normal text-[#fafafa]">
                    ¡Mensaje Enviado con Éxito!
                  </h3>
                  <p className="text-xs sm:text-sm text-[#b4b4b4] max-w-sm mx-auto">
                    Gracias por comunicarte, <span className="text-[#fafafa] font-medium">{name}</span>. Un especialista en ensambles revisará tu consulta y te responderá a <span className="text-[#3ecf8e]">{email}</span> a la brevedad.
                  </p>
                  <button
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="px-5 py-2 bg-[#242424] hover:bg-[#2e2e2e] text-xs text-[#fafafa] rounded-full border border-[#393939] transition-colors cursor-pointer mt-4"
                  >
                    Enviar otra consulta
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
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
                        className="w-full px-3.5 py-2.5 bg-[#181818] border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors"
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
                        className="w-full px-3.5 py-2.5 bg-[#181818] border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs text-[#b4b4b4] block mb-1">Motivo / Asunto</label>
                    <select
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-[#181818] border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors cursor-pointer"
                    >
                      <option value="Asesoría para compra de ensamble">Asesoría para compra de ensamble</option>
                      <option value="Consulta sobre compatibilidad de socket o fuente">Consulta sobre compatibilidad de socket o fuente</option>
                      <option value="Cotización por volumen o empresas">Cotización por volumen o empresas</option>
                      <option value="Sugerencia o pieza no listada en catálogo">Sugerencia o pieza no listada en catálogo</option>
                      <option value="Soporte técnico y garantía">Soporte técnico y garantía</option>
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
                      className="w-full px-3.5 py-2.5 bg-[#181818] border border-[#393939] focus:border-[#3ecf8e] rounded-lg text-xs text-[#fafafa] focus:outline-none transition-colors"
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
        </div>

        {/* SECCIÓN DE PREGUNTAS FRECUENTES (FAQ) */}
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
                className="bg-[#121212] border border-[#2e2e2e] rounded-xl overflow-hidden"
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
