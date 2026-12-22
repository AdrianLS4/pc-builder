import React, { useRef, useState } from 'react';
import { FileSpreadsheet, Sparkles, Upload, X } from 'lucide-react';
import {
  DEFAULT_EXCEL_MAPPING,
  ExcelColumnMapping,
  ExcelGridPreview,
  previewExcelGrid,
  updateExcelColumnMapping,
} from '../../services/siteSettingsApi';
import { useNotifications } from '../../context/NotificationContext';
import { soundEffects } from '../../utils/soundEffects';

type MappingFieldKey = 'nameCol' | 'priceCol' | 'brandCol' | 'skuCol' | 'imageCol';

const FIELD_META: Record<
  MappingFieldKey,
  {
    label: string;
    required: boolean;
    pillActive: string;
    colHeader: string;
    colCell: string;
    badge: string;
  }
> = {
  nameCol: {
    label: 'Nombre',
    required: true,
    pillActive: 'border-lime-300 bg-lime-300/20 text-lime-200',
    colHeader: 'bg-lime-300/25 text-lime-200 border-lime-300/50',
    colCell: 'bg-lime-300/[0.06]',
    badge: 'bg-[#c5e964] text-[#17200b]',
  },
  priceCol: {
    label: 'Precio USD',
    required: true,
    pillActive: 'border-emerald-400 bg-emerald-400/20 text-emerald-200',
    colHeader: 'bg-emerald-400/25 text-emerald-200 border-emerald-400/50',
    colCell: 'bg-emerald-400/[0.07]',
    badge: 'bg-emerald-400 text-[#0c1d15]',
  },
  brandCol: {
    label: 'Marca',
    required: false,
    pillActive: 'border-sky-400 bg-sky-400/20 text-sky-200',
    colHeader: 'bg-sky-400/25 text-sky-200 border-sky-400/50',
    colCell: 'bg-sky-400/[0.06]',
    badge: 'bg-sky-400 text-[#0c1926]',
  },
  skuCol: {
    label: 'Código',
    required: false,
    pillActive: 'border-amber-300 bg-amber-300/20 text-amber-200',
    colHeader: 'bg-amber-300/25 text-amber-200 border-amber-300/50',
    colCell: 'bg-amber-300/[0.06]',
    badge: 'bg-amber-300 text-[#221908]',
  },
  imageCol: {
    label: 'Foto',
    required: false,
    pillActive: 'border-violet-400 bg-violet-400/20 text-violet-200',
    colHeader: 'bg-violet-400/25 text-violet-200 border-violet-400/50',
    colCell: 'bg-violet-400/[0.06]',
    badge: 'bg-violet-400 text-[#1b0f26]',
  },
};

const FIELD_ORDER: MappingFieldKey[] = ['nameCol', 'priceCol', 'brandCol', 'skuCol', 'imageCol'];

const SAMPLE_GRID: ExcelGridPreview = {
  columns: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  rows: [
    ['DESCRIPCIÓN', 'CÓDIGO', 'MARCA', 'PRECIO 1', 'PRECIO 2', 'STOCK', 'FOTO'],
    ['AMD Ryzen 5 7600X AM5', '100-100000593', 'AMD', '$185', '$210', '5', 'https://...'],
    ['ASUS RTX 4060 Dual 8GB', 'DUAL-RTX4060', 'ASUS', '$299', '$335', '3', 'https://...'],
    ['Monitor LG UltraGear 27"', '27GN65R', 'LG', '$219', '$249', '4', 'https://...'],
  ],
};

interface ExcelMappingConfiguratorProps {
  accessToken?: string;
  initialMapping?: ExcelColumnMapping;
  onSaved?: (next: ExcelColumnMapping) => void;
}

export const ExcelMappingConfigurator: React.FC<ExcelMappingConfiguratorProps> = ({
  accessToken,
  initialMapping = DEFAULT_EXCEL_MAPPING,
  onSaved,
}) => {
  const { notify } = useNotifications();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [mapping, setMapping] = useState<ExcelColumnMapping>(initialMapping);
  const [activeField, setActiveField] = useState<MappingFieldKey>('priceCol');
  const [grid, setGrid] = useState<ExcelGridPreview>(SAMPLE_GRID);
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const getAssignedFieldForColumn = (colLetter: string): MappingFieldKey | null => {
    for (const key of FIELD_ORDER) {
      if (mapping[key] === colLetter) return key;
    }
    return null;
  };

  const handleAssignColumn = (colLetter: string) => {
    soundEffects.playClick();
    setMapping((prev) => {
      const next: ExcelColumnMapping = { ...prev, mode: 'manual' };
      // Si otra columna ya tenía asignada esta letra (y no es el mismo campo), limpiarla si es opcional
      for (const key of FIELD_ORDER) {
        if (key !== activeField && next[key] === colLetter) {
          if (FIELD_META[key].required) {
            // Intercambiar columnas si ambas son obligatorias
            next[key] = prev[activeField] || next[key];
          } else {
            next[key] = '';
          }
        }
      }
      next[activeField] = colLetter;
      return next;
    });
  };

  const handleClearOptionalField = (field: MappingFieldKey) => {
    if (FIELD_META[field].required) return;
    soundEffects.playClick();
    setMapping((prev) => ({ ...prev, mode: 'manual', [field]: '' }));
  };

  const handleUploadSampleExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !accessToken) return;

    setIsPreviewLoading(true);
    soundEffects.playClick();
    try {
      const preview = await previewExcelGrid(accessToken, file);
      if (preview.columns.length > 0) {
        setGrid(preview);
        setLoadedFileName(file.name);
        soundEffects.playSuccessChime();
        notify({
          role: 'settings',
          variant: 'info',
          title: 'Vista previa cargada',
          description: `Tocá las columnas de "${file.name}" para elegir qué leer.`,
        });
      }
    } catch (err) {
      notify({
        role: 'settings',
        variant: 'error',
        title: 'No se pudo leer el Excel',
        description: err instanceof Error ? err.message : 'Probá con otro archivo .xlsx',
      });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  const handleSave = async () => {
    if (!accessToken) return;
    if (mapping.nameCol === mapping.priceCol) {
      notify({
        role: 'settings',
        variant: 'warning',
        title: 'Columnas repetidas',
        description: 'El nombre y el precio deben estar en columnas distintas.',
      });
      return;
    }

    setIsSaving(true);
    try {
      const saved = await updateExcelColumnMapping(accessToken, mapping);
      setMapping(saved);
      onSaved?.(saved);
      soundEffects.playSuccessChime();
      notify({
        role: 'settings',
        variant: 'success',
        title: 'Columnas de Excel guardadas',
        description:
          saved.mode === 'auto'
            ? 'Modo automático activo (siempre toma la 1ª columna de precio).'
            : `Nombre en ${saved.nameCol} · Precio en ${saved.priceCol}.`,
      });
    } catch (err) {
      notify({
        role: 'settings',
        variant: 'error',
        title: 'No se pudo guardar',
        description: err instanceof Error ? err.message : 'Intentá de nuevo.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-[#262626] flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#fafafa]">Columnas del Excel</h2>
          <p className="text-xs text-[#8f9b8e] mt-1">
            Elegí qué columna de tu archivo de Excel contiene cada dato para futuras actualizaciones.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleUploadSampleExcel}
          className="hidden"
        />
        <button
          type="button"
          disabled={isPreviewLoading}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-lime-300/30 bg-lime-300/10 px-3 py-2 text-xs font-semibold text-lime-200 hover:bg-lime-300/20 disabled:opacity-45 cursor-pointer"
        >
          <Upload size={14} />
          {isPreviewLoading ? 'Leyendo Excel...' : 'Cargar mi Excel de prueba'}
        </button>
      </div>

      {/* Selector de modo: Automático (1ra columna de precio) vs Manual */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            setMapping((prev) => ({ ...prev, mode: 'auto' }));
          }}
          className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
            mapping.mode === 'auto'
              ? 'border-lime-300/50 bg-lime-300/10'
              : 'border-[#2a2a2a] bg-[#111] hover:border-[#3c3c3c]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#fafafa]">
            <Sparkles size={14} className="text-lime-300" />
            Automático (recomendado)
          </div>
          <p className="mt-1 text-[11px] text-[#8f9b8e]">
            Detecta los encabezados solo y toma siempre la <strong className="text-[#fafafa]">primera columna de precio</strong>.
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEffects.playClick();
            setMapping((prev) => ({ ...prev, mode: 'manual' }));
          }}
          className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
            mapping.mode === 'manual'
              ? 'border-lime-300/50 bg-lime-300/10'
              : 'border-[#2a2a2a] bg-[#111] hover:border-[#3c3c3c]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#fafafa]">
            <FileSpreadsheet size={14} className="text-lime-300" />
            Elegir columnas a mano
          </div>
          <p className="mt-1 text-[11px] text-[#8f9b8e]">
            Tocá un dato abajo y luego hacé clic en su columna en la tabla de Excel.
          </p>
        </button>
      </div>

      {/* Selector de campo activo para pintar columnas */}
      <div className="space-y-2">
        <span className="block text-[11px] text-[#9aa69a]">
          1. Elegí qué dato querés asignar y luego tocá su columna en la tabla:
        </span>
        <div className="flex flex-wrap gap-2">
          {FIELD_ORDER.map((key) => {
            const meta = FIELD_META[key];
            const isActive = activeField === key;
            const currentLetter = mapping[key];
            return (
              <div key={key} className="inline-flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    soundEffects.playClick();
                    setActiveField(key);
                  }}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all cursor-pointer ${
                    isActive
                      ? meta.pillActive
                      : 'border-[#2e2e2e] bg-[#111] text-[#b4beb3] hover:border-[#444]'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[10px]">
                    {currentLetter || '—'}
                  </span>
                </button>
                {!meta.required && currentLetter && (
                  <button
                    type="button"
                    onClick={() => handleClearOptionalField(key)}
                    title={`No leer ${meta.label}`}
                    className="ml-1 rounded-lg p-1 text-[#788477] hover:bg-white/10 hover:text-red-300 cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabla visual estilo Excel */}
      <div className="overflow-hidden rounded-2xl border border-[#2d322c] bg-[#0f120f]">
        <div className="flex items-center justify-between border-b border-[#252a24] bg-[#151914] px-3.5 py-2 text-[11px] text-[#9aa69a]">
          <span className="inline-flex items-center gap-1.5 font-mono">
            <FileSpreadsheet size={13} className="text-lime-300" />
            {loadedFileName ? loadedFileName : 'Vista previa de ejemplo (hoja 1)'}
          </span>
          <span className="text-[10px] text-[#7f8c7e]">
            Clic en una columna para asignar <strong className="text-white">{FIELD_META[activeField].label}</strong>
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-[11px]">
            <thead>
              <tr>
                <th className="w-9 border-b border-r border-[#242923] bg-[#131712] px-2 py-2 text-center font-mono text-[10px] text-[#6d786c]">
                  #
                </th>
                {grid.columns.map((colLetter) => {
                  const assigned = getAssignedFieldForColumn(colLetter);
                  const meta = assigned ? FIELD_META[assigned] : null;
                  return (
                    <th
                      key={colLetter}
                      onClick={() => handleAssignColumn(colLetter)}
                      className={`min-w-[115px] cursor-pointer border-b border-r border-[#242923] px-2.5 py-2 transition-colors hover:bg-white/[0.06] ${
                        meta ? meta.colHeader : 'bg-[#141813] text-[#a3aea0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-mono text-xs font-bold">{colLetter}</span>
                        {meta ? (
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${meta.badge}`}
                          >
                            {meta.label}
                          </span>
                        ) : (
                          <span className="text-[9px] text-[#667165]">Ignorada</span>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {grid.rows.map((rowCells, rIdx) => (
                <tr key={rIdx} className="border-b border-[#1d221c] last:border-b-0">
                  <td className="border-r border-[#242923] bg-[#131712] px-2 py-2 text-center font-mono text-[10px] text-[#6d786c]">
                    {rIdx + 1}
                  </td>
                  {grid.columns.map((colLetter, cIdx) => {
                    const assigned = getAssignedFieldForColumn(colLetter);
                    const meta = assigned ? FIELD_META[assigned] : null;
                    const cellText = rowCells[cIdx] ?? '';
                    return (
                      <td
                        key={`${rIdx}-${colLetter}`}
                        onClick={() => handleAssignColumn(colLetter)}
                        className={`max-w-[180px] cursor-pointer truncate border-r border-[#1f241e] px-2.5 py-2 transition-colors hover:bg-white/[0.04] ${
                          meta ? meta.colCell : ''
                        } ${rIdx === 0 ? 'font-semibold text-[#e6ece4]' : 'text-[#b5bfb4]'}`}
                        title={cellText}
                      >
                        {cellText || <span className="text-[#4a5249]">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex items-center justify-end pt-1">
        <button
          type="button"
          disabled={isSaving}
          onClick={() => void handleSave()}
          className="px-5 py-2.5 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] disabled:opacity-50 text-[#17200b] text-xs font-bold transition-colors cursor-pointer"
        >
          {isSaving ? 'Guardando...' : 'Guardar columnas'}
        </button>
      </div>
    </div>
  );
};
