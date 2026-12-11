import type { HardwareComponent } from '../entities.ts';

export type CatalogDiffStatus = 'NEW' | 'MODIFIED' | 'UNCHANGED';

export interface ComponentFieldDiff {
  readonly priceUsd?: { readonly old: number; readonly new: number };
  readonly name?: { readonly old: string; readonly new: string };
  readonly imageUrl?: { readonly old: string | null; readonly new: string | null };
  readonly brand?: { readonly old: string; readonly new: string };
}

export interface StagedCatalogItem {
  readonly status: CatalogDiffStatus;
  readonly component: HardwareComponent;
  readonly existingComponent?: HardwareComponent;
  readonly diff?: ComponentFieldDiff;
}

export interface CatalogDiffSummary {
  readonly totalAnalyzed: number;
  readonly newCount: number;
  readonly modifiedCount: number;
  readonly unchangedCount: number;
  readonly inFileDuplicatesSkipped: number;
}

export interface CatalogDiffReport {
  readonly items: readonly StagedCatalogItem[];
  readonly summary: CatalogDiffSummary;
}

function normalizeKey(value: string): string {
  return value.trim().toUpperCase().replace(/\s+/g, ' ');
}

/**
 * Pure domain service that computes a staged diff between incoming extracted
 * catalog items and the persisted hardware catalog, deduplicating within the batch.
 */
export class CatalogDiffValidator {
  public static validate(
    incoming: readonly HardwareComponent[],
    existing: readonly HardwareComponent[],
  ): CatalogDiffReport {
    const existingBySku = new Map<string, HardwareComponent>();
    const existingByName = new Map<string, HardwareComponent>();

    for (const item of existing) {
      if (item.sku) {
        existingBySku.set(normalizeKey(item.sku), item);
      }
      if (item.name) {
        existingByName.set(normalizeKey(item.name), item);
      }
    }

    const seenInFileSkus = new Set<string>();
    const seenInFileNames = new Set<string>();

    const stagedItems: StagedCatalogItem[] = [];
    let newCount = 0;
    let modifiedCount = 0;
    let unchangedCount = 0;
    let inFileDuplicatesSkipped = 0;

    for (const rawItem of incoming) {
      const skuKey = normalizeKey(rawItem.sku);
      const nameKey = normalizeKey(rawItem.name);

      if ((skuKey && seenInFileSkus.has(skuKey)) || (nameKey && seenInFileNames.has(nameKey))) {
        inFileDuplicatesSkipped += 1;
        continue;
      }

      if (skuKey) seenInFileSkus.add(skuKey);
      if (nameKey) seenInFileNames.add(nameKey);

      const existingMatch = existingBySku.get(skuKey) ?? existingByName.get(nameKey);

      if (!existingMatch) {
        newCount += 1;
        stagedItems.push({
          status: 'NEW',
          component: rawItem,
        });
        continue;
      }

      const nextPrice = Number(rawItem.priceUsd.toFixed(2));
      const oldPrice = Number(existingMatch.priceUsd.toFixed(2));
      const nextBrand = rawItem.brand.trim();
      const oldBrand = existingMatch.brand.trim();
      const nextName = rawItem.name.trim();
      const oldName = existingMatch.name.trim();
      const nextImage = rawItem.imageUrl?.trim() || existingMatch.imageUrl?.trim() || undefined;
      const oldImage = existingMatch.imageUrl?.trim() || null;

      const diff: {
        priceUsd?: { readonly old: number; readonly new: number };
        name?: { readonly old: string; readonly new: string };
        imageUrl?: { readonly old: string | null; readonly new: string | null };
        brand?: { readonly old: string; readonly new: string };
      } = {};

      if (oldPrice !== nextPrice) {
        diff.priceUsd = { old: oldPrice, new: nextPrice };
      }
      if (normalizeKey(oldName) !== normalizeKey(nextName)) {
        diff.name = { old: oldName, new: nextName };
      }
      if (normalizeKey(oldBrand) !== normalizeKey(nextBrand)) {
        diff.brand = { old: oldBrand, new: nextBrand };
      }
      if (rawItem.imageUrl && rawItem.imageUrl.trim() !== (oldImage ?? '')) {
        diff.imageUrl = { old: oldImage, new: rawItem.imageUrl.trim() };
      }

      const mergedComponent: HardwareComponent = {
        ...rawItem,
        id: existingMatch.id,
        sku: existingMatch.sku,
        ...(nextImage ? { imageUrl: nextImage } : {}),
      };

      const hasDiff = Object.keys(diff).length > 0;
      if (hasDiff) {
        modifiedCount += 1;
        stagedItems.push({
          status: 'MODIFIED',
          component: mergedComponent,
          existingComponent: existingMatch,
          diff,
        });
      } else {
        unchangedCount += 1;
        stagedItems.push({
          status: 'UNCHANGED',
          component: mergedComponent,
          existingComponent: existingMatch,
        });
      }
    }

    return {
      items: stagedItems,
      summary: {
        totalAnalyzed: stagedItems.length,
        newCount,
        modifiedCount,
        unchangedCount,
        inFileDuplicatesSkipped,
      },
    };
  }
}
