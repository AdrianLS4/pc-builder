import { BuildConfiguration, ComponentCategory } from '../types/pcBuilder';

export const OPTIONAL_BUILDER_CATEGORIES: ReadonlySet<ComponentCategory> = new Set([
  'gpu',
]);

export const REQUIRED_BUILDER_CATEGORIES: readonly ComponentCategory[] = [
  'cpu',
  'cooler',
  'motherboard',
  'ram',
  'storage',
  'case',
  'psu',
];

export const isCategoryRequired = (category: ComponentCategory): boolean =>
  !OPTIONAL_BUILDER_CATEGORIES.has(category);

export const getMissingRequiredCategories = (
  build: BuildConfiguration,
): ComponentCategory[] =>
  REQUIRED_BUILDER_CATEGORIES.filter((category) => !build[category]);

export const isBuildReadyForReview = (build: BuildConfiguration): boolean =>
  getMissingRequiredCategories(build).length === 0;
