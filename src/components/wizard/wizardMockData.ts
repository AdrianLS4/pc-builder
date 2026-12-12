import { COMPONENTS_CATALOG } from '../../data/componentsData';
import { BuildConfiguration, ComponentItem } from '../../types/pcBuilder';
import { calculateEstimatedWattage } from '../../utils/compatibilityEngine';
import { getGraphicsCapability } from '../../../BACKEND/src/hardware/domain/graphics-capability';
import { ProposalTier, WizardAnswers, WizardBuildProposal } from './wizardTypes';

const DEFAULT_WIZARD_ANSWERS: WizardAnswers = {
  primaryUsage: 'gaming',
  budgetMaxUsd: 1300,
  specificWorkloads: ['1080p_competitive'],
  sizePreference: 'standard',
  cpuBrandPreference: 'any',
  assemblyService: true,
};

function isGamingApu(cpu: ComponentItem): boolean {
  const n = cpu.name.toUpperCase();
  return /\b(?:5600G|5700G|8500G|8600G|8700G)\b/.test(n);
}

function cpuHasIntegratedGraphics(cpu: ComponentItem): boolean {
  return getGraphicsCapability(cpu.name, cpu.specs.hasIntegratedGraphics) === 'integrated';
}

function normalizeChipName(item: ComponentItem | null | undefined): string {
  if (!item) return '';
  return item.name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function calcTotal(build: BuildConfiguration): number {
  const sum = Object.values(build).reduce((acc, part) => acc + (part?.priceUSD ?? 0), 0);
  return Number(sum.toFixed(2));
}

function isValidDesktopRam(ram: ComponentItem, mb: ComponentItem): boolean {
  if (ram.category !== 'ram') return false;
  if (/SODIMM|LAPTOP/i.test(ram.name)) return false;
  const mbRam = mb.specs.ramType;
  const ramType = ram.specs.ramType;
  if (mbRam && ramType && mbRam !== ramType) return false;
  return true;
}

function pickMotherboard(
  compatMbs: ComponentItem[],
  cpu: ComponentItem,
  gpu: ComponentItem | null,
  tier: ProposalTier,
  maxPrice: number,
  sizePreference: WizardAnswers['sizePreference'] = 'standard',
): ComponentItem | undefined {
  const socketMatches = compatMbs.filter(
    (m) => m.category === 'motherboard' && m.specs.socket === cpu.specs.socket,
  );
  if (socketMatches.length === 0) return undefined;

  const sorted = [...socketMatches].sort((a, b) => a.priceUSD - b.priceUSD);
  const sizePreferred =
    sizePreference === 'compact'
      ? sorted.filter((m) => m.specs.formFactor === 'Micro-ATX' || m.specs.formFactor === 'Mini-ITX')
      : sorted;

  const pool = sizePreferred.length > 0 ? sizePreferred : sorted;

  if (tier === 'budget') {
    return pool[0];
  }
  if (tier === 'formula1') {
    const budgetCap = maxPrice * 0.25;
    const midHigh = pool.filter((m) => m.priceUSD <= budgetCap);
    return midHigh[midHigh.length - 1] ?? pool[0];
  }
  const midIdx = Math.min(pool.length - 1, Math.floor(pool.length / 2));
  const candidate = pool[midIdx] ?? pool[0];
  if (gpu && candidate && candidate.priceUSD > maxPrice * 0.3) {
    return pool[0];
  }
  return candidate;
}

function pickAccessories(
  catalog: ComponentItem[],
  cpu: ComponentItem,
  mb: ComponentItem,
  gpu: ComponentItem | null,
  tier: ProposalTier,
  _maxPrice: number,
  sizePreference: WizardAnswers['sizePreference'],
): {
  storage: ComponentItem | null;
  psu: ComponentItem | null;
  caseItem: ComponentItem | null;
  cooler: ComponentItem | null;
} {
  const storages = catalog
    .filter((c) => c.category === 'storage')
    .sort((a, b) => a.priceUSD - b.priceUSD);
  const storage =
    tier === 'budget'
      ? storages[0] ?? null
      : tier === 'balanced'
        ? storages.find((s) => (s.specs.capacityGB ?? 0) >= 1000) ?? storages[0] ?? null
        : storages.find((s) => (s.specs.capacityGB ?? 0) >= 2000) ??
          storages[storages.length - 1] ??
          null;

  const { recommendedPsuWattage } = calculateEstimatedWattage({
    cpu,
    motherboard: mb,
    gpu,
    ram: null,
    storage,
    cooler: null,
    psu: null,
    case: null,
  });

  const psus = catalog
    .filter((c) => c.category === 'psu' && (c.specs.wattage ?? 0) >= recommendedPsuWattage)
    .sort((a, b) => a.priceUSD - b.priceUSD);
  const allPsus = catalog.filter((c) => c.category === 'psu').sort((a, b) => a.priceUSD - b.priceUSD);
  const psu =
    (tier === 'formula1'
      ? psus.find((p) => (p.specs.wattage ?? 0) >= 850) ?? psus[psus.length - 1]
      : psus[0]) ??
    allPsus[allPsus.length - 1] ??
    null;

  const mbForm = mb.specs.formFactor ?? 'ATX';
  const gpuLen = gpu?.specs.gpuLengthMm ?? 240;
  const cases = catalog
    .filter((c) => {
      if (c.category !== 'case') return false;
      const formsOk = !c.specs.supportedFormFactors || c.specs.supportedFormFactors.includes(mbForm);
      const lenOk = !c.specs.maxGpuLengthMm || c.specs.maxGpuLengthMm >= gpuLen;
      return formsOk && lenOk;
    })
    .sort((a, b) => a.priceUSD - b.priceUSD);
  const compactFiltered =
    sizePreference === 'compact'
      ? cases.filter((c) => c.specs.supportedFormFactors?.includes('Micro-ATX'))
      : cases;
  const casePool = compactFiltered.length > 0 ? compactFiltered : cases;
  const caseItem =
    tier === 'formula1'
      ? casePool[casePool.length - 1] ?? null
      : casePool[0] ?? catalog.find((c) => c.category === 'case') ?? null;

  const coolers = catalog
    .filter((c) => c.category === 'cooler')
    .sort((a, b) => a.priceUSD - b.priceUSD);
  const cooler =
    tier === 'formula1'
      ? coolers.find((c) => c.specs.coolerType?.includes('Liquid')) ??
        coolers[coolers.length - 1] ??
        null
      : coolers[0] ?? null;

  return { storage, psu, caseItem, cooler };
}

function buildCopyForProposal(
  build: BuildConfiguration,
  tier: ProposalTier,
  answers: WizardAnswers,
  idx: number,
): {
  title: string;
  subtitle: string;
  badge: string;
  performanceTarget: string;
  highlights: string[];
  aiExplanation: string;
} {
  const cpuName = build.cpu?.name ?? 'Procesador optimizado';
  const gpuName = build.gpu?.name ?? 'Gráficos Integrados';
  const suffix = idx > 0 ? ` #${idx + 1}` : '';

  if (tier === 'budget') {
    return {
      title: `Línea Esencial — Fluidez Total${suffix}`,
      subtitle: 'Pensada para responder rápido en tus tareas diarias cuidando cada dólar.',
      badge: 'USO DIARIO RÁPIDO',
      performanceTarget:
        answers.primaryUsage === 'gaming' ? 'Gaming 1080p Fluido' : 'Productividad Ágil',
      highlights: [cpuName, gpuName, build.ram?.name ?? 'RAM DDR4/DDR5'],
      aiExplanation: `Combinación equilibrada con ${cpuName} para evitar gastos innecesarios sin sacrificar fluidez.`,
    };
  }

  if (tier === 'balanced') {
    return {
      title: `Serie Pro — Alto Rendimiento${suffix}`,
      subtitle: 'El punto justo entre potencia real para jugar o crear y precio inteligente.',
      badge: 'ALTO RENDIMIENTO',
      performanceTarget: '1440p Ultra / Multitarea',
      highlights: [cpuName, gpuName, build.ram?.name ?? 'RAM Alta Frecuencia'],
      aiExplanation: `La dupla ${cpuName} + ${gpuName} entrega un rendimiento sostenido sin cuellos de botella.`,
    };
  }

  return {
    title: `Serie Titan — Máximo Poder${suffix}`,
    subtitle: 'Potencia de sobra para gaming extremo, creación 4K y años sin actualizar.',
    badge: 'POTENCIA EXTREMA',
    performanceTarget: '4K Ultra / Render & IA',
    highlights: [cpuName, gpuName, build.ram?.name ?? 'RAM Pro'],
    aiExplanation: `Configuración tope de gama con ${gpuName} y plataforma actualizable a largo plazo.`,
  };
}

export function generateWizardProposals(
  catalog: ComponentItem[] = COMPONENTS_CATALOG,
  answers?: WizardAnswers,
): WizardBuildProposal[] {
  const effectiveAnswers = answers ?? DEFAULT_WIZARD_ANSWERS;
  const maxBudget = effectiveAnswers.budgetMaxUsd || 1300;
  const activeCatalog = catalog.length > 0 ? catalog : COMPONENTS_CATALOG;

  const allCpus = activeCatalog
    .filter((c) => c.category === 'cpu')
    .filter((c) => {
      if (effectiveAnswers.cpuBrandPreference === 'amd') {
        return c.brand.toLowerCase().includes('amd');
      }
      if (effectiveAnswers.cpuBrandPreference === 'intel') {
        return c.brand.toLowerCase().includes('intel');
      }
      return true;
    })
    .sort((a, b) => a.priceUSD - b.priceUSD);

  const compatMbs = activeCatalog.filter((c) => c.category === 'motherboard');
  const allRams = activeCatalog.filter((c) => c.category === 'ram').sort((a, b) => a.priceUSD - b.priceUSD);
  const allGpus = activeCatalog.filter((c) => c.category === 'gpu').sort((a, b) => a.priceUSD - b.priceUSD);

  function buildTierCandidates(
    tier: ProposalTier,
    minPrice: number,
    maxPrice: number,
  ): WizardBuildProposal[] {
    const candidates: Array<{ build: BuildConfiguration; total: number; score: number }> = [];
    const seenSignatures = new Set<string>();

    for (const cpu of allCpus) {
      if (tier === 'budget') {
        if (cpuHasIntegratedGraphics(cpu) && maxPrice <= 650) {
          const mb = pickMotherboard(
            compatMbs,
            cpu,
            null,
            tier,
            maxPrice,
            effectiveAnswers.sizePreference,
          );
          if (mb) {
            const compatRams = allRams.filter((r) => isValidDesktopRam(r, mb));
            const ram = compatRams[0];
            if (ram) {
              const acc = pickAccessories(
                activeCatalog,
                cpu,
                mb,
                null,
                tier,
                maxPrice,
                effectiveAnswers.sizePreference,
              );
              const build: BuildConfiguration = {
                cpu,
                motherboard: mb,
                gpu: null,
                ram,
                storage: acc.storage,
                psu: acc.psu,
                case: acc.caseItem,
                cooler: acc.cooler,
              };
              const total = calcTotal(build);
              const sig = `${normalizeChipName(cpu)}|IGPU`;
              if (total >= minPrice && total <= maxPrice && !seenSignatures.has(sig)) {
                seenSignatures.add(sig);
                candidates.push({ build, total, score: total });
              }
            }
          }
        }

        const budgetGpus = allGpus.filter((g) => g.priceUSD <= maxPrice * 0.45);
        for (const gpu of budgetGpus) {
          const mb = pickMotherboard(
            compatMbs,
            cpu,
            gpu,
            tier,
            maxPrice,
            effectiveAnswers.sizePreference,
          );
          if (!mb) continue;
          const compatRams = allRams.filter((r) => isValidDesktopRam(r, mb));
          const ram = compatRams[0];
          if (!ram) continue;

          const acc = pickAccessories(
            activeCatalog,
            cpu,
            mb,
            gpu,
            tier,
            maxPrice,
            effectiveAnswers.sizePreference,
          );
          const build: BuildConfiguration = {
            cpu,
            motherboard: mb,
            gpu,
            ram,
            storage: acc.storage,
            psu: acc.psu,
            case: acc.caseItem,
            cooler: acc.cooler,
          };
          const total = calcTotal(build);
          const sig = `${normalizeChipName(cpu)}|${normalizeChipName(gpu)}`;

          if (total >= minPrice && total <= maxPrice && !seenSignatures.has(sig)) {
            seenSignatures.add(sig);
            candidates.push({ build, total, score: total + gpu.priceUSD });
            break;
          }
        }
      } else {
        if (isGamingApu(cpu)) continue;

        const gpuCandidates =
          tier === 'balanced'
            ? allGpus.filter((g) => g.priceUSD >= 140 && g.priceUSD <= maxPrice * 0.58)
            : allGpus.filter((g) => g.priceUSD >= 350);

        for (const gpu of gpuCandidates) {
          if (gpu.priceUSD > 700 && cpu.priceUSD < 180) continue;
          if (cpu.priceUSD > 350 && gpu.priceUSD < 300) continue;

          const mb = pickMotherboard(
            compatMbs,
            cpu,
            gpu,
            tier,
            maxPrice,
            effectiveAnswers.sizePreference,
          );
          if (!mb) continue;

          const compatRams = allRams.filter((r) => isValidDesktopRam(r, mb));
          if (compatRams.length === 0) continue;

          const ram =
            tier === 'balanced'
              ? compatRams.find((r) => (r.specs.capacityGB || 0) >= 16 && r.priceUSD <= 150) ||
                compatRams[0]
              : compatRams.find((r) => (r.specs.capacityGB || 0) >= 32 && r.priceUSD <= 300) ||
                compatRams[0];

          const acc = pickAccessories(
            activeCatalog,
            cpu,
            mb,
            gpu,
            tier,
            maxPrice,
            effectiveAnswers.sizePreference,
          );
          const build: BuildConfiguration = {
            cpu,
            motherboard: mb,
            gpu,
            ram,
            storage: acc.storage,
            psu: acc.psu,
            case: acc.caseItem,
            cooler: acc.cooler,
          };
          const total = calcTotal(build);
          const sig = `${normalizeChipName(cpu)}|${normalizeChipName(gpu)}`;

          if (total >= minPrice && total <= maxPrice && !seenSignatures.has(sig)) {
            seenSignatures.add(sig);
            const score = gpu.priceUSD * 1.5 + cpu.priceUSD + mb.priceUSD * 0.5;
            candidates.push({ build, total, score });
          }
        }
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    const selected: Array<{ build: BuildConfiguration; total: number }> = [];
    const cpuCount = new Map<string, number>();

    for (const cand of candidates) {
      if (selected.length >= 5) break;
      const cKey = normalizeChipName(cand.build.cpu);
      const count = cpuCount.get(cKey) ?? 0;
      if (count >= 2) continue;
      cpuCount.set(cKey, count + 1);
      selected.push({ build: cand.build, total: cand.total });
    }

    selected.sort((a, b) => a.total - b.total);

    const tierLabel =
      tier === 'budget'
        ? 'Protege tu bolsillo'
        : tier === 'balanced'
          ? 'Alto Rendimiento'
          : 'Fórmula 1 — Máxima Potencia';

    return selected.map((item, idx) => {
      const copy = buildCopyForProposal(item.build, tier, effectiveAnswers, idx);
      return {
        id: `prop-${tier}-${idx + 1}`,
        tier,
        tierLabel,
        title: copy.title,
        subtitle: copy.subtitle,
        badge: copy.badge,
        totalPriceUsd: item.total,
        performanceTarget: copy.performanceTarget,
        highlights: copy.highlights,
        build: item.build,
        aiExplanation: copy.aiExplanation,
      };
    });
  }

  if (maxBudget <= 550) {
    return buildTierCandidates('budget', 200, 550);
  }

  if (maxBudget <= 850) {
    const budgetProps = buildTierCandidates('budget', 250, 630);
    const balancedProps = buildTierCandidates('balanced', 580, 850);
    return [...budgetProps, ...balancedProps];
  }

  if (maxBudget <= 1300) {
    const budgetProps = buildTierCandidates('budget', 300, 750);
    const balancedProps = buildTierCandidates('balanced', 750, 1300);
    return [...budgetProps, ...balancedProps];
  }

  if (maxBudget <= 2000) {
    const balancedProps = buildTierCandidates('balanced', 850, 1380);
    const f1Props = buildTierCandidates('formula1', 1380, 2000);
    return [...balancedProps, ...f1Props];
  }

  const balancedProps = buildTierCandidates('balanced', 1000, 1650);
  const f1Props = buildTierCandidates('formula1', 1650, maxBudget);
  return [...balancedProps, ...f1Props];
}

export const MOCK_WIZARD_PROPOSALS: WizardBuildProposal[] = generateWizardProposals();
