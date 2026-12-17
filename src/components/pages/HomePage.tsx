import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, ChevronDown, Zap } from 'lucide-react';
import { ActivePage, BuildConfiguration } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';
import { AnnotationText } from '../annotation-text';

interface HomePageProps {
  onNavigate: (page: ActivePage) => void;
  build: BuildConfiguration;
  onLoadPreset: (presetId: string) => void;
}

// Sustituir estas fotos por las publicaciones autorizadas del cliente.
const showcases = [
  { title: 'Armado al detalle', tag: 'ENSAMBLE / RGB', image: '/hardware/case_home/case-violet.jpeg', tone: 'violet' },
  { title: 'Cables a medida', tag: 'ENSAMBLE / CUSTOM', image: '/hardware/case_home/case-lime.jpeg', tone: 'lime' },
  { title: 'Flujo de aire real', tag: 'GAMING / AIRFLOW', image: '/hardware/case_home/case-amber.jpeg', tone: 'amber' },
  { title: 'Vista panorámica', tag: 'CREATOR / SETUP', image: '/hardware/case_home/case-panoramic.jpeg', tone: 'lime' },
  { title: 'Probada en banco', tag: 'PC / PERFORMANCE', image: '/hardware/case_home/case-mesh.jpeg', tone: 'violet' },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [activeBuild, setActiveBuild] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const drag = useRef<{ pointerId: number; x: number; y: number; advanced: boolean } | null>(null);

  useEffect(() => {
    if (isDragging) return;
    const timer = window.setInterval(() => setActiveBuild((current) => (current + 1) % showcases.length), 5200);
    return () => window.clearInterval(timer);
  }, [activeBuild, isDragging]);

  const moveCarousel = (direction: number) => {
    setActiveBuild((current) => (current + direction + showcases.length) % showcases.length);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, advanced: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.pointerId !== event.pointerId || drag.current.advanced) return;
    const deltaX = event.clientX - drag.current.x;
    const deltaY = event.clientY - drag.current.y;
    if (Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY)) {
      drag.current.advanced = true;
      moveCarousel(deltaX < 0 ? 1 : -1);
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.current.x;
    const deltaY = event.clientY - drag.current.y;
    if (!drag.current.advanced && Math.abs(deltaX) > 55 && Math.abs(deltaX) > Math.abs(deltaY)) {
      moveCarousel(deltaX < 0 ? 1 : -1);
    }
    drag.current = null;
    setIsDragging(false);
  };

  const cancelDrag = () => {
    drag.current = null;
    setIsDragging(false);
  };

  const startBuilding = () => {
    soundEffects.playClick();
    onNavigate('builder');
  };

  const startWizard = () => {
    soundEffects.playClick();
    onNavigate('wizard');
  };

  return (
    <div className="welcome-page">
      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="welcome-grid" aria-hidden="true" />
        <div className="welcome-halo welcome-halo-left" aria-hidden="true" />
        <div className="welcome-halo welcome-halo-right" aria-hidden="true" />
        <div className="welcome-orbit welcome-orbit-one" aria-hidden="true" />
        <div className="welcome-orbit welcome-orbit-two" aria-hidden="true" />

        <div className="welcome-content">
          <div className="welcome-heading">
            <div className="welcome-eyebrow"><span className="welcome-eyebrow-line" /><span>ENSAMBLES A MEDIDA</span><span className="welcome-eyebrow-line" /></div>
            <h1 id="welcome-title">Arma tu propia<br /><em>bestia.</em></h1>
            <h2>Elige cada pieza. Domina cada partida.</h2>
          </div>

          <div className="welcome-gallery" role="region" aria-roledescription="carrusel" aria-label="Inspiración de ensambles">
            <div
              className={`welcome-track${isDragging ? ' is-dragging' : ''}`}
              tabIndex={0}
              aria-label="Desliza las tarjetas o usa las flechas del teclado para cambiar de ensamble"
              onKeyDown={(event) => {
                if (event.key === 'ArrowRight') { event.preventDefault(); moveCarousel(1); }
                if (event.key === 'ArrowLeft') { event.preventDefault(); moveCarousel(-1); }
              }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={cancelDrag}
              onLostPointerCapture={cancelDrag}
            >
              {showcases.map((item, index) => {
                const offset = (index - activeBuild + showcases.length) % showcases.length;
                const slot = offset > 2 ? offset - showcases.length : offset;
                return (
                  <article className={`welcome-card welcome-card-${item.tone}`} data-slot={slot} key={index} aria-hidden={slot === -2 || slot === 2}>
                    <div className="welcome-card-image">
                      <img src={item.image} alt={slot === -2 || slot === 2 ? '' : `PC ensamblada: ${item.title}`} loading="eager" />
                    </div>
                    <div className="welcome-card-caption">
                      <span>{item.tag}</span>
                      <h3>{item.title}</h3>
                    </div>
                    <span className="welcome-card-index">0{index + 1} / 05</span>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="welcome-action">
            <div className="welcome-cue"><span>EL TUYO ES EL SIGUIENTE</span><ChevronDown size={18} aria-hidden="true" /></div>
            <button className="welcome-cta od-focus" type="button" onClick={startBuilding}>
              <span className="welcome-cta-icon"><Zap size={20} fill="currentColor" aria-hidden="true" /></span>
              <span>CONFIGURAR MI PC</span>
              <span className="welcome-cta-arrow"><ArrowRight size={22} aria-hidden="true" /></span>
            </button>
            <div className="wizard-callout welcome-wizard-callout">
              <span>¿Sin experiencia en hardware?</span>
              <button
                className="wizard-link-word od-focus"
                type="button"
                aria-label="¿Sin experiencia en hardware? Usa el asistente guiado"
                onClick={startWizard}
              >
                <AnnotationText
                  type="box"
                  color="#c9ed66"
                  delay={0.35}
                  duration={0.65}
                  strokeWidth={2}
                  padding={6}
                >
                  Usa el asistente guiado
                </AnnotationText>
              </button>
            </div>
            <span className="welcome-action-note">⚡ 100% compatible · Envío seguro</span>
          </div>
        </div>

        <div className="welcome-scroll-hint" aria-hidden="true"><ArrowDown size={15} /> DESCUBRE MÁS</div>
      </section>
    </div>
  );
};
