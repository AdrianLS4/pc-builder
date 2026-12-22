import { z } from 'zod';

export const ComponentCategorySchema = z.enum([
  'CPU',
  'MOTHERBOARD',
  'RAM',
  'GPU',
  'STORAGE',
  'PSU',
  'CASE',
  'COOLER',
]);

export const CatalogQuerySchema = z.object({
  category: ComponentCategorySchema.optional(),
  brand: z.string().min(1).optional(),
  minPriceUsd: z.coerce.number().nonnegative().optional(),
  maxPriceUsd: z.coerce.number().positive().optional(),
  inStockOnly: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  includePeripherals: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
});

export const BuildSelectionRequestSchema = z.object({
  name: z.string().min(1).max(120).default('Custom PC Build'),
  includeAssemblyService: z.boolean().optional().default(false),
  priceBuildEnsamble: z.number().nullable().optional(),
  targetBudgetUsd: z.number().positive().nullable().optional(),
  cpuId: z.string().min(1).optional(),
  motherboardId: z.string().min(1).optional(),
  ramIds: z.array(z.string().min(1)).max(8).optional(),
  gpuId: z.string().min(1).optional(),
  storageIds: z.array(z.string().min(1)).max(10).optional(),
  psuId: z.string().min(1).optional(),
  caseId: z.string().min(1).optional(),
  coolerId: z.string().min(1).optional(),
});

export const UpdateBuildRequestSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  priceBuildEnsamble: z.number().nullable().optional(),
  includeAssemblyService: z.boolean().optional(),
  targetBudgetUsd: z.number().positive().nullable().optional(),
  cpuId: z.string().nullable().optional(),
  motherboardId: z.string().nullable().optional(),
  ramIds: z.array(z.string().min(1)).max(8).optional(),
  gpuId: z.string().nullable().optional(),
  storageIds: z.array(z.string().min(1)).max(10).optional(),
  psuId: z.string().nullable().optional(),
  caseId: z.string().nullable().optional(),
  coolerId: z.string().nullable().optional(),
});

export const WizardTitlesRequestSchema = z.object({
  userAnswers: z
    .object({
      primaryUsage: z.string(),
      budgetMaxUsd: z.number().nonnegative(),
      specificWorkloads: z.array(z.string()),
      sizePreference: z.string(),
      cpuBrandPreference: z.string(),
      assemblyService: z.boolean(),
    })
    .optional(),
  builds: z
    .array(
      z.object({
        id: z.string().min(1),
        tier: z.enum(['budget', 'balanced', 'formula1']).optional(),
        cpu: z.string().optional(),
        motherboard: z.string().optional(),
        gpu: z.string().optional(),
        ram: z.string().optional(),
        storage: z.string().optional(),
        psu: z.string().optional(),
        cooler: z.string().optional(),
        pcCase: z.string().optional(),
        priceUsd: z.number().nonnegative(),
      }),
    )
    .min(1)
    .max(25),
});
