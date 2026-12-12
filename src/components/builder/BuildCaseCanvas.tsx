import React from 'react';
import { Check, Plus } from 'lucide-react';
import type { BuildConfiguration, ComponentCategory } from '../../types/pcBuilder';

type InternalCategory = Exclude<ComponentCategory, 'case'>;

const zones: Array<{ category: InternalCategory; label: string; code: string }> = [
  { category: 'motherboard', label: 'Placa madre', code: 'MB' },
  { category: 'cooler', label: 'Disipador', code: 'FAN' },
  { category: 'cpu', label: 'Procesador', code: 'CPU' },
  { category: 'ram', label: 'Memoria RAM', code: 'RAM' },
  { category: 'storage', label: 'Almacenamiento', code: 'SSD' },
  { category: 'gpu', label: 'Tarjeta gráfica', code: 'GPU' },
  { category: 'psu', label: 'Fuente', code: 'PSU' },
];

interface BuildCaseCanvasProps {
  build: BuildConfiguration;
  activeCategory: ComponentCategory;
  onPickCategory: (category: ComponentCategory) => void;
}

export const BuildCaseCanvas: React.FC<BuildCaseCanvasProps> = ({ build, activeCategory, onPickCategory }) => (
  <div className="builder-visual" aria-label="Mapa abierto de tu ensamble">
    <div className="builder-visual-heading">
      <div>
        <span className="builder-kicker">TU ENSAMBLE EN 2D</span>
        <h2>Dentro de tu PC</h2>
      </div>
      <span className="builder-visual-count">{Object.values(build).filter(Boolean).length}/8</span>
    </div>

    <button
      type="button"
      className={`builder-case-choice${activeCategory === 'case' ? ' is-active' : ''}`}
      onClick={() => onPickCategory('case')}
      aria-label={build.case ? `Cambiar gabinete: ${build.case.name}` : 'Elegir gabinete'}
    >
      <span className="builder-case-choice-text">
        <small>GABINETE</small>
        <strong>{build.case?.name ?? 'Elige el gabinete para empezar'}</strong>
      </span>
      <span className="builder-case-choice-action">{build.case ? 'Cambiar' : 'Elegir'} <span aria-hidden="true">→</span></span>
    </button>

    <div className="builder-case-stage">
      <div className="builder-case-frame" aria-hidden="true">
        <span className="builder-case-rail builder-case-rail-top" />
        <span className="builder-case-rail builder-case-rail-bottom" />
        <div className="builder-case-fans"><i /><i /><i /></div>
      </div>
      <div className="builder-case-interior">
        {zones.map(({ category, label, code }) => {
          const item = build[category];
          return (
            <button
              key={category}
              type="button"
              className={`builder-case-zone builder-case-zone--${category}${item ? ' is-filled' : ''}${activeCategory === category ? ' is-active' : ''}`}
              onClick={() => onPickCategory(category)}
              aria-label={`${label}: ${item?.name ?? 'sin elegir'}. ${item ? 'Cambiar' : 'Elegir'} pieza`}
              title={item?.name ?? `Elegir ${label}`}
            >
              <span className="builder-case-zone-code">{code}</span>
              <span className="builder-case-zone-name">{label}</span>
              <span className="builder-case-zone-status" aria-hidden="true">{item ? <Check size={12} /> : <Plus size={12} />}</span>
            </button>
          );
        })}
      </div>
    </div>
    <p className="builder-visual-note">Esquema orientativo. Toca una zona para elegir o cambiar su pieza.</p>
  </div>
);
