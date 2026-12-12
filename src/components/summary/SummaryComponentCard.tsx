import { useState } from 'react';
import {
  Box, CircuitBoard, Cpu, Fan, Gauge, HardDrive, Layers3,
  MemoryStick, Monitor, Ruler, Zap, type LucideIcon,
} from 'lucide-react';
import type { ComponentCategory, ComponentItem } from '../../types/pcBuilder';
import { CATEGORY_INFO } from '../../data/componentsData';

const ICONS: Record<ComponentCategory, LucideIcon> = {
  cpu: Cpu, motherboard: CircuitBoard, ram: MemoryStick, gpu: Monitor,
  storage: HardDrive, cooler: Fan, psu: Zap, case: Box,
};

function features(item: ComponentItem): Array<{ label: string; Icon: LucideIcon }> {
  const specs = item.specs;
  const entries: Array<{ label: string; Icon: LucideIcon }> = [];
  if (specs.socket) entries.push({ label: `Socket ${specs.socket}`, Icon: Cpu });
  if (specs.ramType) entries.push({ label: specs.ramType, Icon: MemoryStick });
  if (specs.capacityGB) entries.push({ label: `${specs.capacityGB} GB`, Icon: HardDrive });
  if (specs.vramGB) entries.push({ label: `${specs.vramGB} GB VRAM`, Icon: Monitor });
  if (specs.wattage) entries.push({ label: `${specs.wattage} W`, Icon: Zap });
  if (specs.tdpWatts) entries.push({ label: `${specs.tdpWatts} W TDP`, Icon: Gauge });
  if (specs.formFactor) entries.push({ label: specs.formFactor, Icon: Layers3 });
  if (specs.gpuLengthMm) entries.push({ label: `${specs.gpuLengthMm} mm`, Icon: Ruler });
  return entries.slice(0, 4);
}

interface SummaryComponentCardProps {
  category: ComponentCategory;
  item: ComponentItem | null;
  onChange: () => void;
  onExpand: (image: { src: string; alt: string; categoryName: string; priceUsd?: number }) => void;
}

export function SummaryComponentCard({ category, item, onChange, onExpand }: SummaryComponentCardProps) {
  const Icon = ICONS[category];
  const [imageFailed, setImageFailed] = useState(false);
  const [alternateFailed, setAlternateFailed] = useState(false);
  const image = item?.stillImage?.trim();
  const alternate = item?.alternateImage?.trim();
  const details = item ? features(item) : [];

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-2xl bg-[#121212]/60 transition-colors hover:bg-[#181818]/60">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/20">
        {image && !imageFailed ? (
          <button
            type="button"
            onClick={() => onExpand({ src: image, alt: item?.name ?? '', categoryName: CATEGORY_INFO[category].name, priceUsd: item?.priceUSD })}
            aria-label={`Ampliar imagen de ${item?.name}`}
            className="relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime-300"
          >
            <img src={image} alt={item?.name ?? ''} loading="lazy" referrerPolicy="no-referrer" onError={() => setImageFailed(true)} className="h-full w-full object-contain p-4 transition-transform duration-500 group-hover:scale-[1.03]" />
            {alternate && !alternateFailed && (
              <img src={alternate} alt="" aria-hidden="true" loading="lazy" referrerPolicy="no-referrer" onError={() => setAlternateFailed(true)} className="absolute inset-0 h-full w-full object-contain bg-[#121212] p-4 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100" />
            )}
          </button>
        ) : (
          <div className="flex h-full items-center justify-center text-lime-300/55" aria-label="Sin imagen del componente">
            <Icon size={52} strokeWidth={1.1} aria-hidden="true" />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col items-center px-4 pb-5 pt-4 text-center">
        <Icon size={22} strokeWidth={1.5} className="text-lime-300" aria-label={CATEGORY_INFO[category].name} />
        <h4 className="mt-3 line-clamp-3 min-h-[3.75rem] text-sm font-medium leading-5 text-[#f5f7f2]">
          {item?.name ?? 'Pieza no seleccionada'}
        </h4>
        <div className="mt-3 grid min-h-[3.75rem] w-full grid-cols-2 content-start gap-x-2 gap-y-2 text-[10px] text-[#c5d0c2]">
          {details.map(({ label, Icon: FeatureIcon }) => (
            <span key={label} className="flex min-w-0 items-center justify-center gap-1.5" title={label}>
              <FeatureIcon size={13} strokeWidth={1.5} className="shrink-0 text-lime-300" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </span>
          ))}
        </div>
        <div className="mt-auto pt-4">
          <p className="font-mono text-lg font-semibold text-white">
            {item ? `$${item.priceUSD.toLocaleString('en-US', { maximumFractionDigits: 2 })}` : '$0'}
          </p>
          <button type="button" onClick={onChange} className="mt-3 rounded-full bg-lime-300 px-5 py-2 text-xs font-semibold text-[#17200c] transition-colors hover:bg-lime-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#121212]">
            {item ? 'Cambiar' : 'Agregar'}
          </button>
        </div>
      </div>
    </article>
  );
}
