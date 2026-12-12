import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, ChevronRight, Search, ShieldCheck, TriangleAlert } from 'lucide-react';
import type { ActivePage, BuildConfiguration, CompatibilityReport, ComponentCategory, ComponentItem } from '../../types/pcBuilder';
import { CATEGORY_INFO } from '../../data/componentsData';
import { checkComponentCompatibility } from '../../utils/compatibilityEngine';
import { RecentBuildsDropdown } from '../common/RecentBuildsDropdown';
import { BuildCaseCanvas } from './BuildCaseCanvas';
import './BuildCaseCanvas.css';
import './BuilderWorkspace.css';

const order: ComponentCategory[] = ['case', 'cpu', 'motherboard', 'ram', 'gpu', 'storage', 'cooler', 'psu'];

interface BuilderWorkspaceProps {
  build: BuildConfiguration;
  catalog: ComponentItem[];
  activeCategory: ComponentCategory;
  report: CompatibilityReport;
  installedCount: number;
  buildProgress: number;
  formattedTotalPrice: string;
  isAiLoading: boolean;
  remoteShareCode: string | null;
  onPickCategory: (category: ComponentCategory) => void;
  onSelect: (item: ComponentItem) => void;
  onRemove: (category: ComponentCategory) => void;
  onAutoFix: () => void;
  onReview: () => void;
  onNavigate: (page: ActivePage) => void;
  onLoadRecentBuild: (code: string) => void;
}

export const BuilderWorkspace: React.FC<BuilderWorkspaceProps> = ({
  build, catalog, activeCategory, report, installedCount, buildProgress, formattedTotalPrice,
  isAiLoading, remoteShareCode, onPickCategory, onSelect, onRemove, onAutoFix,
  onReview, onNavigate, onLoadRecentBuild,
}) => {
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => { setShowAll(false); setQuery(''); }, [activeCategory]);

  const choices = catalog.filter((item) => item.category === activeCategory);
  const assess = (item: ComponentItem) => {
    const check = checkComponentCompatibility(item, build);
    if (check.isCompatible && item.category === 'cpu' && !build.motherboard) {
      const hasMatchingBoard = catalog.some((board) =>
        board.category === 'motherboard' &&
        board.specs.socket === item.specs.socket &&
        checkComponentCompatibility(board, { ...build, cpu: item }).isCompatible
      );
      if (!hasMatchingBoard) {
        return { isCompatible: false, reason: 'No hay una tarjeta madre compatible con este procesador en el catálogo actual.' };
      }
    }
    return check;
  };
  const compatible = choices
    .filter((item) => assess(item).isCompatible)
    .sort((a, b) => a.priceUSD - b.priceUSD);
  const selected = build[activeCategory];
  const pool = compatible;
  const spread = pool.length <= 3
    ? pool
    : [pool[Math.floor((pool.length - 1) * .2)], pool[Math.floor((pool.length - 1) * .5)], pool[Math.floor((pool.length - 1) * .8)]];
  const featured = [...(selected ? [selected] : []), ...spread]
    .filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, 3);
  const visible = showAll
    ? choices.filter((item) => `${item.brand} ${item.name} ${item.description}`.toLowerCase().includes(query.toLowerCase()))
    : featured;

  const statusText = installedCount === 0
    ? 'Elige una pieza para empezar la revisión de compatibilidad.'
    : report.hasErrors
      ? report.issues.find((issue) => issue.severity === 'error')?.message ?? 'Hay una incompatibilidad por revisar.'
      : report.hasWarnings
        ? report.issues.find((issue) => issue.severity === 'warning')?.message ?? 'Hay una advertencia por revisar.'
        : 'No se detectaron conflictos entre las piezas elegidas hasta ahora.';

  return (
    <div className="builder-page">
      {isAiLoading && (
        <div className="builder-loading" role="status" aria-live="polite">
          <span className="builder-loading-spinner" />
          <strong>Preparando tu ensamble...</strong>
          <span>Guardando piezas y revisando compatibilidad.</span>
        </div>
      )}

      <div className="builder-layout">
        <header className="builder-intro">
          <div>
            <span className="builder-kicker">ENSAMBLE A TU MEDIDA · PIEZA {order.indexOf(activeCategory) + 1} DE 8</span>
            <h1>Arma tu propia <em>bestia.</em></h1>
            <p>Elige una pieza a la vez. Tu PC toma forma aquí mismo.</p>
          </div>
          <button className="builder-guide-link" type="button" onClick={() => onNavigate('guide')}>Guía de ensamble <ArrowRight size={16} /></button>
        </header>

        <div className="builder-main">
          <section className="builder-choice-panel" aria-labelledby="builder-category-title">
            <div className="builder-choice-header">
              <span className="builder-kicker">ELIGE TU SIGUIENTE PIEZA</span>
              <h2 id="builder-category-title">{CATEGORY_INFO[activeCategory].name}</h2>
              <p>{CATEGORY_INFO[activeCategory].description}</p>
            </div>

            {showAll && (
              <label className="builder-search">
                <Search size={17} aria-hidden="true" />
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar marca o modelo" aria-label="Buscar componentes" />
              </label>
            )}

            <div className="builder-options">
              {visible.map((item) => {
                const check = assess(item);
                const isSelected = selected?.id === item.id;
                return (
                  <article className={`builder-option${isSelected ? ' is-selected' : ''}${!check.isCompatible ? ' is-incompatible' : ''}`} key={item.id}>
                    <div className="builder-option-image">
                      {item.stillImage ? <img src={item.stillImage} alt="" loading="lazy" /> : <span>{item.brand.slice(0, 2).toUpperCase()}</span>}
                    </div>
                    <div className="builder-option-info">
                      <span className="builder-option-brand">{item.brand}{item.badge ? ` · ${item.badge}` : ''}</span>
                      <h3>{item.name}</h3>
                      <p>{check.isCompatible ? item.description : check.reason}</p>
                      <span className={`builder-option-status${check.isCompatible ? '' : ' is-error'}`}>
                        {check.isCompatible ? <ShieldCheck size={13} /> : <TriangleAlert size={13} />}
                        {check.isCompatible ? 'Sin conflictos detectados' : 'No compatible'}
                      </span>
                    </div>
                    <div className="builder-option-action">
                      <strong>${item.priceUSD}</strong>
                      <button type="button" disabled={!check.isCompatible || isSelected} onClick={() => onSelect(item)}>
                        {isSelected ? 'Elegida' : 'Elegir'} {isSelected ? <Check size={14} /> : <ArrowRight size={14} />}
                      </button>
                    </div>
                  </article>
                );
              })}
              {visible.length === 0 && <p className="builder-empty">No encontramos piezas con esa búsqueda.</p>}
            </div>

            {compatible.length === 0 && choices.length > 0 && !showAll && (
              <div className="builder-no-match">
                <TriangleAlert size={21} aria-hidden="true" />
                <div>
                  <strong>No hay opciones compatibles con lo elegido</strong>
                  <p>Revisa una pieza anterior o consulta todos los modelos para ver el motivo.</p>
                  {build.cpu && activeCategory === 'motherboard' && (
                    <button type="button" onClick={() => onPickCategory('cpu')}>Cambiar procesador <ArrowRight size={14} /></button>
                  )}
                </div>
              </div>
            )}

            <button type="button" className="builder-show-all" onClick={() => { setShowAll((value) => !value); setQuery(''); }}>
              {showAll ? 'Ver opciones destacadas' : `Ver todos los modelos (${choices.length})`}
              <ChevronRight size={16} className={showAll ? 'is-open' : ''} />
            </button>

            <div className="builder-parts-list">
              <div className="builder-parts-heading"><span className="builder-kicker">TUS PIEZAS</span><span>{installedCount} de 8</span></div>
              <div className="builder-parts-grid">
                {order.map((category) => (
                  <button key={category} type="button" className={`builder-part-button${activeCategory === category ? ' is-active' : ''}${build[category] ? ' is-filled' : ''}`} onClick={() => onPickCategory(category)}>
                    <span className="builder-part-dot">{build[category] ? <Check size={11} /> : '+'}</span>
                    <span><strong>{CATEGORY_INFO[category].shortName}</strong><small>{build[category]?.name ?? 'Sin elegir'}</small></span>
                  </button>
                ))}
              </div>
              {selected && (
                <button type="button" className="builder-remove" onClick={() => onRemove(activeCategory)}>Quitar {CATEGORY_INFO[activeCategory].shortName}</button>
              )}
            </div>
          </section>

          <aside className="builder-preview">
            <BuildCaseCanvas build={build} activeCategory={activeCategory} onPickCategory={onPickCategory} />
            <div className={`builder-compatibility${report.hasErrors ? ' has-error' : report.hasWarnings ? ' has-warning' : ''}`}>
              {report.hasErrors || report.hasWarnings ? <TriangleAlert size={19} /> : <ShieldCheck size={19} />}
              <div><strong>{report.hasErrors ? 'Hay una pieza incompatible' : report.hasWarnings ? 'Revisa esta advertencia' : installedCount ? 'Vamos bien' : 'Compatibilidad paso a paso'}</strong><p>{statusText}</p></div>
              {report.hasErrors && <button type="button" onClick={onAutoFix}>Corregir</button>}
            </div>
            <div className="builder-total">
              <div><span>Total de piezas</span><strong>${formattedTotalPrice} <small>USD</small></strong></div>
              <span>{buildProgress}% completo{installedCount > 0 ? ` · ~${report.estimatedWattage} W estimados` : ''}</span>
              <button type="button" onClick={onReview} disabled={installedCount === 0 || isAiLoading}>Revisar mi ensamble <ArrowRight size={17} /></button>
            </div>
          </aside>
        </div>

        <RecentBuildsDropdown currentShareCode={remoteShareCode} onSelectShareCode={onLoadRecentBuild} />
      </div>

      <div className="builder-mobile-total">
        <span><small>{installedCount}/8 PIEZAS</small><strong>${formattedTotalPrice} USD</strong></span>
        <button type="button" onClick={onReview} disabled={installedCount === 0 || isAiLoading}>Revisar <ArrowRight size={16} /></button>
      </div>
    </div>
  );
};
