import React, { useState, useEffect } from 'react';
import { recentBuildsStorage, RecentBuildItem } from '../../utils/recentBuildsStorage';
import { soundEffects } from '../../utils/soundEffects';

interface RecentBuildsDropdownProps {
  currentShareCode?: string | null;
  onSelectShareCode: (shareCode: string) => void;
}

function formatTimeAgo(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return 'Hace unos segundos';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Hace ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours === 1) return 'Hace 1 hora';
  return `Hace ${diffHours} horas`;
}

export const RecentBuildsDropdown: React.FC<RecentBuildsDropdownProps> = ({
  currentShareCode,
  onSelectShareCode,
}) => {
  const [recentBuilds, setRecentBuilds] = useState<RecentBuildItem[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadRecent = () => {
    const list = recentBuildsStorage.getWithinHours(5);
    setRecentBuilds(list);
    if (list.length > 0 && !selectedCode) {
      // Si el código actual está en la lista, seleccionarlo; si no, el primero
      const match = currentShareCode && list.find((b) => b.shareCode === currentShareCode);
      setSelectedCode(match ? match.shareCode : list[0].shareCode);
    }
  };

  useEffect(() => {
    loadRecent();
    const interval = setInterval(loadRecent, 30000); // Refrescar tiempos cada 30s
    return () => clearInterval(interval);
  }, [currentShareCode]);

  const activeBuild = recentBuilds.find((b) => b.shareCode === selectedCode);

  const handleCopyLink = async (code: string) => {
    soundEffects.playClick();
    const url = `${window.location.origin}/list/${code}`;
    await navigator.clipboard.writeText(url);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleLoad = (code: string) => {
    soundEffects.playClick();
    onSelectShareCode(code);
  };

  return (
    <div className="w-full mt-10 p-5 rounded-2xl bg-[#141414] border border-[#2e2e2e] shadow-lg">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-[#242424]">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#1f1f1f] border border-[#2e2e2e] flex items-center justify-center text-[#3ecf8e]">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-[#fafafa]">
              Ensambles creados en las últimas 5 horas
            </h4>
            <p className="text-[11px] text-[#898989]">
              Historial guardado en tu sesión local para no perder ningún resumen ni cotización.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-[#181818] border border-[#2e2e2e] text-[#3ecf8e]">
            {recentBuilds.length} {recentBuilds.length === 1 ? 'ensamble' : 'ensambles'}
          </span>
        </div>
      </div>

      {recentBuilds.length === 0 ? (
        <div className="py-6 text-center text-xs text-[#898989] font-mono">
          No hay ensambles creados en las últimas 5 horas. Cuando generes o compartas un ensamble aparecerá aquí automáticamente.
        </div>
      ) : (
        <div className="space-y-4">
          {/* Selector / Dropdown */}
          <div className="relative">
            <label className="block text-[11px] font-mono uppercase text-[#898989] mb-1.5">
              Seleccionar ensamble guardado:
            </label>
            <select
              value={selectedCode}
              onChange={(e) => {
                setSelectedCode(e.target.value);
                soundEffects.playClick();
              }}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#181818] border border-[#2e2e2e] text-xs text-[#fafafa] font-medium focus:outline-none focus:border-[#3ecf8e] cursor-pointer"
            >
              {recentBuilds.map((b) => (
                <option key={b.shareCode} value={b.shareCode} className="bg-[#181818] text-[#fafafa]">
                  {b.name} — ${b.totalPriceUsd.toFixed(2)} USD ({formatTimeAgo(b.timestamp)}) [{b.shareCode}]
                </option>
              ))}
            </select>
          </div>

          {/* Tarjeta de detalles del ensamble seleccionado */}
          {activeBuild && (
            <div className="p-3.5 rounded-xl bg-[#181818] border border-[#262626] flex flex-col md:flex-row md:items-center justify-between gap-3 animate-fade-in">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-[#fafafa]">
                    {activeBuild.name}
                  </span>
                  <span className="text-[10px] font-mono text-[#3ecf8e] bg-[#3ecf8e]/10 px-1.5 py-0.5 rounded border border-[#3ecf8e]/30">
                    {activeBuild.shareCode}
                  </span>
                  {currentShareCode === activeBuild.shareCode && (
                    <span className="text-[10px] font-mono text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded">
                      En pantalla
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-[#898989] font-mono flex items-center gap-3">
                  <span>Total: <strong className="text-[#fafafa]">${activeBuild.totalPriceUsd.toFixed(2)} USD</strong></span>
                  <span>•</span>
                  <span>{activeBuild.itemCount} componentes</span>
                  <span>•</span>
                  <span className="text-[#3ecf8e]">{formatTimeAgo(activeBuild.timestamp)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end md:self-auto">
                <button
                  type="button"
                  onClick={() => handleCopyLink(activeBuild.shareCode)}
                  className="px-3 py-1.5 rounded-lg bg-[#242424] hover:bg-[#2e2e2e] text-xs text-[#fafafa] font-medium transition-colors cursor-pointer flex items-center gap-1.5"
                  title="Copiar enlace directo"
                >
                  <svg className="w-3.5 h-3.5 text-[#898989]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                  <span>{copiedCode === activeBuild.shareCode ? '¡Copiado!' : 'Copiar Link'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleLoad(activeBuild.shareCode)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-xs text-[#121212] font-semibold transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                  </svg>
                  <span>Cargar Ensamble</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
