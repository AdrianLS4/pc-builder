import React from 'react';
import { ActivePage } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';

interface FooterProps {
  onNavigate: (page: ActivePage) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="w-full bg-[#121212] border-t border-[#2e2e2e] pt-16 pb-12 text-sm text-[#898989]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand Info */}
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#181818] border border-[#2e2e2e] flex items-center justify-center">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                </svg>
              </div>
              <span className="font-medium text-sm text-[#fafafa]">RigBuilder 3D</span>
            </div>
            <p className="text-xs text-[#898989] leading-relaxed">
              Plataforma interactiva para armar computadoras en 3D en tiempo real con motor de compatibilidad "Ángel de la Guarda" y cotización instantánea.
            </p>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#181818] border border-[#2e2e2e] text-[11px] text-[#3ecf8e]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#3ecf8e]" />
              <span>Garantía de compatibilidad 100%</span>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-xs font-medium text-[#fafafa] uppercase tracking-wider mb-4">Plataforma</h4>
            <ul className="space-y-2.5 text-xs text-[#b4b4b4]">
              <li>
                <button
                  onClick={() => {
                    onNavigate('home');
                    soundEffects.playClick();
                  }}
                  className="hover:text-[#3ecf8e] transition-colors"
                >
                  Inicio
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('how-it-works');
                    soundEffects.playClick();
                  }}
                  className="hover:text-[#3ecf8e] transition-colors"
                >
                  Cómo Funciona
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('builder');
                    soundEffects.playClick();
                  }}
                  className="hover:text-[#3ecf8e] transition-colors"
                >
                  Armar mi PC
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('guide');
                    soundEffects.playClick();
                  }}
                  className="hover:text-[#3ecf8e] transition-colors"
                >
                  Guía de ensamble paso a paso
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    onNavigate('summary');
                    soundEffects.playClick();
                  }}
                  className="hover:text-[#3ecf8e] transition-colors"
                >
                  Resumen y Cotización
                </button>
              </li>
            </ul>
          </div>

          {/* Hardware Checks */}
          <div>
            <h4 className="text-xs font-medium text-[#fafafa] uppercase tracking-wider mb-4">Ángel de la Guarda</h4>
            <ul className="space-y-2.5 text-xs text-[#898989]">
              <li className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Sockets CPU (LGA1700, AM5, AM4)</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Memorias RAM DDR4 vs DDR5</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Consumo Eléctrico y Vatios PSU</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Factor de Forma ATX / mATX</span>
              </li>
              <li className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-[#3ecf8e] shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                <span>Espacio Físico GPU en Gabinete</span>
              </li>
            </ul>
          </div>

          {/* Support & Contact */}
          <div>
            <h4 className="text-xs font-medium text-[#fafafa] uppercase tracking-wider mb-4">Soporte Técnico</h4>
            <p className="text-xs text-[#898989] mb-3">
              ¿Dudas con tu configuración o necesitas que un técnico profesional ensamble tu equipo?
            </p>
            <button
              onClick={() => {
                onNavigate('contact');
                soundEffects.playClick();
              }}
              className="px-4 py-2 bg-[#181818] hover:bg-[#242424] text-[#fafafa] border border-[#393939] hover:border-[#4d4d4d] text-xs rounded-full transition-colors cursor-pointer"
            >
              Contactar Asesor
            </button>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-[#2e2e2e] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <p>© {new Date().getFullYear()} RigBuilder 3D. Eliminando el miedo a la incompatibilidad de hardware.</p>
          <div className="flex items-center gap-6 text-[#898989]">
            <span className="hover:text-[#fafafa] cursor-pointer">Términos de Servicio</span>
            <span className="hover:text-[#fafafa] cursor-pointer">Privacidad</span>
            <span className="hover:text-[#fafafa] cursor-pointer">Especificaciones Técnicas</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
