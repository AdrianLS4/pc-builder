import type { SupabaseClient } from '@supabase/supabase-js';
import type { ComponentSpecs, HardwareComponent, PCBuild, SharedBuild } from '../../domain/entities.ts';
import type { CatalogFilter, HardwareRepositoryPort } from '../../domain/ports.ts';
import type { BuildAiEvaluation } from '../../domain/value-objects.ts';

interface ComponentRow {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  price_usd: number;
  stock: number;
  image_url: string | null;
  specs: ComponentSpecs;
}

type PersistedBuildSnapshot = PCBuild & {
  readonly __aiEvaluation?: BuildAiEvaluation;
};

interface SharedBuildRow {
  share_code: string;
  build_snapshot: PersistedBuildSnapshot;
  total_price_usd: number;
  price_build_ensamble?: number | null;
  is_compatible: boolean;
  created_at: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class SupabaseHardwareRepository implements HardwareRepositoryPort {
  public constructor(private readonly supabase: SupabaseClient) {}

  public async findCatalog(filter?: CatalogFilter): Promise<readonly HardwareComponent[]> {
    let query = this.supabase.from('hardware_components').select('*');

    if (filter?.category) {
      query = query.eq('category', filter.category);
    } else if (!filter?.includePeripherals) {
      query = query.neq('category', 'PERIPHERAL');
    }
    if (filter?.brand) {
      query = query.ilike('brand', filter.brand);
    }
    if (filter?.minPriceUsd !== undefined) {
      query = query.gte('price_usd', filter.minPriceUsd);
    }
    if (filter?.maxPriceUsd !== undefined) {
      query = query.lte('price_usd', filter.maxPriceUsd);
    }
    if (filter?.inStockOnly) {
      query = query.gt('stock', 0);
    }

    const { data, error } = await query.order('price_usd', { ascending: true });
    if (error) {
      throw new Error(`Error al consultar catálogo en Supabase: ${error.message}`);
    }

    return ((data as ComponentRow[] | null) ?? []).map((row) => this.mapRowToEntity(row));
  }

  public async findByIds(ids: readonly string[]): Promise<readonly HardwareComponent[]> {
    const validUuids = ids.filter((id) => UUID_REGEX.test(id));
    const nonUuids = ids.filter((id) => !UUID_REGEX.test(id));

    const results: ComponentRow[] = [];

    if (validUuids.length > 0) {
      const { data, error } = await this.supabase
        .from('hardware_components')
        .select('*')
        .in('id', validUuids);

      if (error) {
        throw new Error(`Error al buscar componentes por IDs: ${error.message}`);
      }
      if (data) results.push(...(data as ComponentRow[]));
    }

    if (nonUuids.length > 0) {
      const { data } = await this.supabase
        .from('hardware_components')
        .select('*')
        .in('sku', nonUuids);
      if (data) results.push(...(data as ComponentRow[]));
    }

    return results.map((row) => this.mapRowToEntity(row));
  }

  public async upsertManyComponents(
    components: readonly HardwareComponent[],
  ): Promise<{ upsertedCount: number }> {
    const rows = components.map((c) => ({
      id: c.id,
      sku: c.sku,
      name: c.name,
      brand: c.brand,
      category: c.specs.category,
      price_usd: c.priceUsd,
      stock: c.stock,
      image_url: c.imageUrl ?? null,
      specs: c.specs,
    }));

    const { data, error } = await this.supabase
      .from('hardware_components')
      .upsert(rows, { onConflict: 'sku' })
      .select('id');

    if (error) {
      throw new Error(`Error al hacer upsert de componentes: ${error.message}`);
    }

    return { upsertedCount: data?.length ?? 0 };
  }

  public async saveSharedBuild(sharedBuild: SharedBuild): Promise<SharedBuild> {
    const assemblyFee =
      sharedBuild.priceBuildEnsamble !== undefined
        ? sharedBuild.priceBuildEnsamble
        : sharedBuild.build.includeAssemblyService
          ? 10
          : null;

    const snapshotWithAi: PersistedBuildSnapshot = {
      ...sharedBuild.build,
      ...(assemblyFee !== undefined ? { priceBuildEnsamble: assemblyFee } : {}),
      ...(sharedBuild.aiEvaluation ? { __aiEvaluation: sharedBuild.aiEvaluation } : {}),
    };

    const payload: Record<string, unknown> = {
      share_code: sharedBuild.shareCode,
      build_snapshot: snapshotWithAi,
      total_price_usd: sharedBuild.totalPriceUsd,
      is_compatible: sharedBuild.isCompatible,
      created_at: sharedBuild.createdAt.toISOString(),
      price_build_ensamble: assemblyFee,
    };

    let { error } = await this.supabase.from('shared_builds').insert(payload);
    if (error && error.message.includes('price_build_ensamble')) {
      delete payload.price_build_ensamble;
      const retry = await this.supabase.from('shared_builds').insert(payload);
      error = retry.error;
    }

    if (error) {
      throw new Error(`Error al guardar el ensamble compartido: ${error.message}`);
    }

    return sharedBuild;
  }

  public async updateSharedBuild(
    shareCode: string,
    updates: {
      name?: string;
      build?: PCBuild;
      priceBuildEnsamble?: number | null;
      includeAssemblyService?: boolean;
      totalPriceUsd?: number;
      isCompatible?: boolean;
      aiEvaluation?: BuildAiEvaluation;
    },
  ): Promise<SharedBuild | null> {
    const current = await this.findSharedBuildByCode(shareCode);
    if (!current) return null;

    const assemblyPrice =
      updates.priceBuildEnsamble !== undefined
        ? updates.priceBuildEnsamble
        : updates.includeAssemblyService !== undefined
          ? (updates.includeAssemblyService ? 10 : null)
          : current.priceBuildEnsamble ?? (current.build.includeAssemblyService ? 10 : null);

    const includeAssemblyService =
      typeof updates.includeAssemblyService === 'boolean'
        ? updates.includeAssemblyService
        : assemblyPrice != null && assemblyPrice > 0;

    const buildToSave = updates.build ?? current.build;
    const aiEvaluationToSave =
      updates.aiEvaluation !== undefined ? updates.aiEvaluation : current.aiEvaluation;

    const updatedSnapshot: PersistedBuildSnapshot = {
      ...buildToSave,
      ...(updates.name ? { name: updates.name } : {}),
      includeAssemblyService,
      priceBuildEnsamble: assemblyPrice,
      ...(aiEvaluationToSave ? { __aiEvaluation: aiEvaluationToSave } : {}),
    };

    const payload: Record<string, unknown> = {
      build_snapshot: updatedSnapshot,
      ...(updates.totalPriceUsd !== undefined ? { total_price_usd: updates.totalPriceUsd } : {}),
      ...(updates.isCompatible !== undefined ? { is_compatible: updates.isCompatible } : {}),
      price_build_ensamble: assemblyPrice,
    };

    let { data, error } = await this.supabase
      .from('shared_builds')
      .update(payload)
      .eq('share_code', shareCode)
      .select('*')
      .maybeSingle();

    if (error && error.message.includes('price_build_ensamble')) {
      delete payload.price_build_ensamble;
      const retry = await this.supabase
        .from('shared_builds')
        .update(payload)
        .eq('share_code', shareCode)
        .select('*')
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      throw new Error(`Error al actualizar ensamble compartido: ${error.message}`);
    }
    if (!data) return null;

    return this.mapSharedBuildRow(data as SharedBuildRow);
  }

  public async findSharedBuildByCode(shareCode: string): Promise<SharedBuild | null> {
    const { data, error } = await this.supabase
      .from('shared_builds')
      .select('*')
      .eq('share_code', shareCode)
      .maybeSingle();

    if (error) {
      throw new Error(`Error al buscar ensamble compartido: ${error.message}`);
    }
    if (!data) {
      return null;
    }

    return this.mapSharedBuildRow(data as SharedBuildRow);
  }

  public async updateComponentImage(idOrSku: string, imageUrl: string): Promise<boolean> {
    const column = UUID_REGEX.test(idOrSku) ? 'id' : 'sku';
    const { data, error } = await this.supabase
      .from('hardware_components')
      .update({ image_url: imageUrl })
      .eq(column, idOrSku)
      .select('id');

    if (error) {
      throw new Error(`Error al actualizar la imagen en Supabase: ${error.message}`);
    }

    return (data?.length ?? 0) > 0;
  }

  public async createComponent(
    component: Omit<HardwareComponent, 'id'>,
  ): Promise<HardwareComponent> {
    const { data, error } = await this.supabase
      .from('hardware_components')
      .insert({
        sku: component.sku,
        name: component.name,
        brand: component.brand,
        category: component.specs.category,
        price_usd: component.priceUsd,
        stock: component.stock,
        image_url: component.imageUrl ?? null,
        specs: component.specs,
      })
      .select('*')
      .single();

    if (error) {
      throw new Error(`Error al crear artículo en Supabase: ${error.message}`);
    }

    return this.mapRowToEntity(data as ComponentRow);
  }

  public async updateComponent(
    idOrSku: string,
    updates: Partial<Omit<HardwareComponent, 'id'>>,
  ): Promise<HardwareComponent | null> {
    const column = UUID_REGEX.test(idOrSku) ? 'id' : 'sku';
    const payload: Record<string, unknown> = {};

    if (updates.sku !== undefined) payload.sku = updates.sku;
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.brand !== undefined) payload.brand = updates.brand;
    if (updates.priceUsd !== undefined) payload.price_usd = updates.priceUsd;
    if (updates.stock !== undefined) payload.stock = updates.stock;
    if (updates.imageUrl !== undefined) payload.image_url = updates.imageUrl || null;
    if (updates.specs !== undefined) {
      payload.category = updates.specs.category;
      payload.specs = updates.specs;
    }

    const { data, error } = await this.supabase
      .from('hardware_components')
      .update(payload)
      .eq(column, idOrSku)
      .select('*')
      .maybeSingle();

    if (error) {
      throw new Error(`Error al actualizar artículo en Supabase: ${error.message}`);
    }

    return data ? this.mapRowToEntity(data as ComponentRow) : null;
  }

  public async deleteComponent(idOrSku: string): Promise<boolean> {
    const column = UUID_REGEX.test(idOrSku) ? 'id' : 'sku';
    const { data, error } = await this.supabase
      .from('hardware_components')
      .delete()
      .eq(column, idOrSku)
      .select('id');

    if (error) {
      throw new Error(`Error al eliminar artículo en Supabase: ${error.message}`);
    }

    return (data?.length ?? 0) > 0;
  }

  private mapSharedBuildRow(row: SharedBuildRow): SharedBuild {
    const { __aiEvaluation, ...cleanBuild } = row.build_snapshot;
    const effectiveAssemblyPrice =
      row.price_build_ensamble !== undefined
        ? (row.price_build_ensamble != null ? Number(row.price_build_ensamble) : null)
        : (cleanBuild.priceBuildEnsamble ?? (cleanBuild.includeAssemblyService ? 10 : null));

    return {
      shareCode: row.share_code,
      build: {
        ...cleanBuild,
        name: cleanBuild.name,
        includeAssemblyService:
          cleanBuild.includeAssemblyService ??
          (effectiveAssemblyPrice != null && effectiveAssemblyPrice > 0),
        priceBuildEnsamble: effectiveAssemblyPrice,
      },
      totalPriceUsd: Number(row.total_price_usd),
      priceBuildEnsamble: effectiveAssemblyPrice,
      isCompatible: row.is_compatible,
      ...(__aiEvaluation ? { aiEvaluation: __aiEvaluation } : {}),
      createdAt: new Date(row.created_at),
    };
  }

  private mapRowToEntity(row: ComponentRow): HardwareComponent {
    return {
      id: row.id,
      sku: row.sku,
      name: row.name,
      brand: row.brand,
      priceUsd: Number(row.price_usd),
      stock: row.stock,
      ...(row.image_url ? { imageUrl: row.image_url } : {}),
      specs: row.specs,
    };
  }
}
