import type { BuildConfiguration, ComponentCategory } from '../types/pcBuilder';
import { getGraphicsCapability } from '../../BACKEND/src/hardware/domain/graphics-capability';

export const REQUIRED_BUILDER_CATEGORIES: ComponentCategory[] = [
  'cpu',
  'cooler',
  'motherboard',
  'ram',
  'storage',
  'case',
  'psu',
];

export const isCategoryRequired = (category: ComponentCategory): boolean =>
  REQUIRED_BUILDER_CATEGORIES.includes(category);

export const cpuNeedsDedicatedGpu = (build: BuildConfiguration): boolean =>
  Boolean(build.cpu && getGraphicsCapability(build.cpu.name, build.cpu.specs.hasIntegratedGraphics) !== 'integrated');

export const getMissingRequiredCategories = (build: BuildConfiguration): ComponentCategory[] =>
  [...REQUIRED_BUILDER_CATEGORIES, ...(cpuNeedsDedicatedGpu(build) ? ['gpu' as const] : [])]
    .filter((category) => !build[category]);
