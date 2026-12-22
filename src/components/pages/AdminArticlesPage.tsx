import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileSpreadsheet, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { useLoadingOverlay } from '../../context/LoadingOverlayContext';
import { supabase } from '../../services/supabaseClient';
import { ComponentItem } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';
import { API_BASE_URL } from '../../services/apiConfig';
import {
  AdminArticleMutationPayload,
  AdminArticleRecord,
  AdminCategory,
  CATEGORY_SPEC_DEFAULTS,
} from '../admin/articleFormSchema';
import { ArticlesDataTable } from '../admin/ArticlesDataTable';
import { ArticleEditorView } from '../admin/ArticleEditorView';
import { DeleteArticleDialog } from '../admin/DeleteArticleDialog';

interface AdminArticlesPageProps {
  catalog: ComponentItem[];
  onRefreshCatalog: () => Promise<void>;
}

type CatalogDiffStatus = 'NEW' | 'MODIFIED' | 'UNCHANGED';

interface ComponentFieldDiff {
  priceUsd?: { old: number; new: number };
  name?: { old: string; new: string };
  imageUrl?: { old: string | null; new: string | null };
  brand?: { old: string; new: string };
}

interface BackendHardwareComponent {
  id: string;
  sku: string;
  name: string;
  brand: string;
  priceUsd: number;
  stock: number;
  imageUrl?: string;
  specs: Record<string, unknown> & { category: string };
}

interface StagedCatalogItem {
  status: CatalogDiffStatus;
  component: BackendHardwareComponent;
  existingComponent?: BackendHardwareComponent;
  diff?: ComponentFieldDiff;
}

interface AnalyzeCatalogResult {
  items: StagedCatalogItem[];
  summary: {
    totalAnalyzed: number;
    newCount: number;
    modifiedCount: number;
    unchangedCount: number;
    inFileDuplicatesSkipped: number;
  };
  totalRowsScanned: number;
  totalRawItemsExtracted: number;
}

const SPEC_LABELS: Record<string, string> = {
  category: 'Categoría',
  socket: 'Socket',
  tdpWatts: 'Consumo TDP (W)',
  supportedRam: 'RAM Soportada',
  includesCooler: 'Incluye Cooler',
  hasIntegratedGraphics: 'Gráficos Integrados',
  formFactor: 'Factor de Forma',
  ramStandard: 'Estándar RAM',
  ramSlots: 'Ranuras RAM',
  maxRamGb: 'RAM Máxima (GB)',
  m2Slots: 'Puertos M.2',
  sataPorts: 'Puertos SATA',
  standard: 'Estándar',
  modulesCount: 'Cantidad de Módulos',
  capacityPerModuleGb: 'Capacidad por Módulo (GB)',
  speedMhz: 'Frecuencia (MHz)',
  vramGb: 'Memoria VRAM (GB)',
  lengthMm: 'Longitud Física (mm)',
  recommendedPsuWatts: 'Fuente Recomendada (W)',
  interfaceType: 'Interfaz de Almacenamiento',
  capacityGb: 'Capacidad Total (GB)',
  wattage: 'Potencia (Watts)',
  efficiencyRating: 'Certificación 80+',
  modular: 'Cableado Modular',
  supportedFormFactors: 'Motherboards Soportadas',
  maxGpuLengthMm: 'Largo Máx. GPU (mm)',
  maxCoolerHeightMm: 'Alto Máx. Cooler (mm)',
  supportedSockets: 'Sockets Compatibles',
  heightMm: 'Altura / Radiador (mm)',
  maxTdpCapacityWatts: 'Disipación Máx. TDP (W)',
  isLiquidAio: 'Refrigeración Líquida AIO',
};

function formatSpecValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.join(', ');
  if (value === null || value === undefined) return '-';
  return String(value);
}

export const AdminArticlesPage: React.FC<AdminArticlesPageProps> = ({
  catalog,
  onRefreshCatalog,
}) => {
  const { session } = useAuth();
  const { notify } = useNotifications();
  const { runWithLoader } = useLoadingOverlay();
  const [adminArticles, setAdminArticles] = useState<AdminArticleRecord[]>([]);
  const [isLoadingArticles, setIsLoadingArticles] = useState<boolean>(true);
  const [showImportSection, setShowImportSection] = useState<boolean>(false);
  const [excelFile, setExcelFile] = useState<File | null>(null);

  // Estados de CRUD (Crear / Editar en vista dedicada / Eliminar / Stock rápido)
  const [activeView, setActiveView] = useState<'list' | 'editor'>('list');
  const [editingArticle, setEditingArticle] = useState<AdminArticleRecord | null>(null);
  const [isSavingArticle, setIsSavingArticle] = useState<boolean>(false);
  const [formServerError, setFormServerError] = useState<string | null>(null);
  const [deletingArticle, setDeletingArticle] = useState<AdminArticleRecord | null>(null);
  const [isDeletingArticle, setIsDeletingArticle] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [updatingStockId, setUpdatingStockId] = useState<string | null>(null);

  // Estados de Análisis y Staging
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isCommitting, setIsCommitting] = useState<boolean>(false);
  const [analysisResult, setAnalysisResult] = useState<AnalyzeCatalogResult | null>(null);
  const [stagingFilter, setStagingFilter] = useState<'ALL' | 'ACTIONABLE' | 'NEW' | 'MODIFIED' | 'UNCHANGED'>('ACTIONABLE');
  const [expandedSkus, setExpandedSkus] = useState<Record<string, boolean>>({});

  // Modales de Seguridad
  const [showConfirmSaveModal, setShowConfirmSaveModal] = useState<boolean>(false);
  const [showConfirmCancelModal, setShowConfirmCancelModal] = useState<boolean>(false);

  // Estados para Edición de Imagen de Componentes
  const [editingImageItem, setEditingImageItem] = useState<AdminArticleRecord | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [directImageUrl, setDirectImageUrl] = useState<string>('');
  const [imageMode, setImageMode] = useState<'upload' | 'url'>('upload');
  const [isSavingImage, setIsSavingImage] = useState<boolean>(false);
  const [imageActionError, setImageActionError] = useState<string | null>(null);
  const imageFileInputRef = useRef<HTMLInputElement | null>(null);

  const fallbackArticles = useMemo<AdminArticleRecord[]>(
    () =>
      catalog.map((item) => {
        const upperCategory = item.category.toUpperCase() as AdminCategory;
        return {
          id: item.id,
          sku: item.id,
          name: item.name,
          brand: item.brand,
          priceUsd: item.priceUSD,
          stock: 1,
          ...(item.stillImage ? { imageUrl: item.stillImage } : {}),
          specs: {
            ...CATEGORY_SPEC_DEFAULTS[upperCategory],
            category: upperCategory,
          },
        };
      }),
    [catalog],
  );

  const fallbackArticlesRef = useRef<AdminArticleRecord[]>(fallbackArticles);
  fallbackArticlesRef.current = fallbackArticles;

  const loadAdminArticles = useCallback(async (withOverlay = false) => {
    setIsLoadingArticles(true);
    const executeFetch = async () => {
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 6000);
      try {
        if (session?.access_token) {
          const res = await fetch(`${API_BASE_URL}/admin/catalog/components`, {
            headers: { Authorization: `Bearer ${session.access_token}` },
            signal: controller.signal,
          });
          if (res.ok) {
            const json = (await res.json()) as { data?: AdminArticleRecord[] };
            if (Array.isArray(json.data)) {
              setAdminArticles(json.data);
              return;
            }
          }
        }
        setAdminArticles(fallbackArticlesRef.current);
      } catch {
        setAdminArticles(fallbackArticlesRef.current);
      } finally {
        window.clearTimeout(timeoutId);
        setIsLoadingArticles(false);
      }
    };

    if (withOverlay) {
      await runWithLoader(executeFetch, {
        label: 'Cargando productos del catálogo...',
        minDurationMs: 1050,
      });
    } else {
      await executeFetch();
    }
  }, [session?.access_token, runWithLoader]);

  useEffect(() => {
    void loadAdminArticles(true);
  }, [loadAdminArticles]);

  const displayedArticles = adminArticles.length > 0 ? adminArticles : fallbackArticles;

  const inventoryMetrics = useMemo(() => {
    const total = displayedArticles.length;
    const inStock = displayedArticles.filter((a) => a.stock > 0).length;
    const outOfStock = total - inStock;
    const totalValue = displayedArticles.reduce((acc, a) => acc + a.priceUsd * a.stock, 0);
    return { total, inStock, outOfStock, totalValue };
  }, [displayedArticles]);

  const handleOpenCreateModal = () => {
    soundEffects.playClick();
    setEditingArticle(null);
    setFormServerError(null);
    setActiveView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEditModal = (article: AdminArticleRecord) => {
    soundEffects.playClick();
    setEditingArticle(article);
    setFormServerError(null);
    setActiveView('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveArticle = async (
    payload: AdminArticleMutationPayload,
    editingId: string | null,
  ) => {
    if (!session?.access_token) {
      setFormServerError('Tu sesión expiró. Volvé a iniciar sesión.');
      return;
    }

    setIsSavingArticle(true);
    setFormServerError(null);

    try {
      await runWithLoader(
        async () => {
          const endpoint = editingId
            ? `${API_BASE_URL}/admin/catalog/components/${editingId}`
            : `${API_BASE_URL}/admin/catalog/components`;
          const method = editingId ? 'PATCH' : 'POST';

          const response = await fetch(endpoint, {
            method,
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${session.access_token}`,
            },
            body: JSON.stringify(payload),
          });

          const json = (await response.json().catch(() => ({}))) as { error?: string };
          if (!response.ok) {
            throw new Error(json.error || 'No se pudo guardar el artículo.');
          }

          await Promise.all([loadAdminArticles(), onRefreshCatalog()]);
        },
        {
          label: editingId ? 'Guardando cambios...' : 'Guardando nuevo artículo...',
          minDurationMs: 1150,
        },
      );

      soundEffects.playSuccessChime();
      setActiveView('list');
      setEditingArticle(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      notify({
        role: 'catalog',
        variant: 'success',
        title: editingId ? 'Artículo actualizado' : 'Artículo creado',
        description: `"${payload.name}" guardado en el catálogo.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al guardar el artículo.';
      setFormServerError(msg);
      notify({
        role: 'catalog',
        variant: 'error',
        title: 'No se pudo guardar',
        description: msg,
      });
    } finally {
      setIsSavingArticle(false);
    }
  };

  const handleAdjustStock = async (article: AdminArticleRecord, delta: number) => {
    if (!session?.access_token) return;
    const nextStock = Math.max(0, article.stock + delta);
    if (nextStock === article.stock) return;

    setUpdatingStockId(article.id);
    soundEffects.playClick();
    try {
      const response = await fetch(`${API_BASE_URL}/admin/catalog/components/${article.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ stock: nextStock }),
      });

      if (!response.ok) return;
      setAdminArticles((prev) =>
        prev.map((item) => (item.id === article.id ? { ...item, stock: nextStock } : item)),
      );
      await onRefreshCatalog();
    } finally {
      setUpdatingStockId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingArticle || !session?.access_token) return;
    setIsDeletingArticle(true);
    setDeleteError(null);

    try {
      const deletedName = deletingArticle.name;
      const targetId = deletingArticle.id;
      await runWithLoader(
        async () => {
          const response = await fetch(
            `${API_BASE_URL}/admin/catalog/components/${targetId}`,
            {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${session.access_token}` },
            },
          );
          const json = (await response.json().catch(() => ({}))) as { error?: string };
          if (!response.ok) {
            throw new Error(json.error || 'No se pudo eliminar el artículo.');
          }

          setAdminArticles((prev) => prev.filter((item) => item.id !== targetId));
          setDeletingArticle(null);
          await Promise.all([loadAdminArticles(false), onRefreshCatalog()]);
        },
        {
          label: 'Eliminando artículo...',
          minDurationMs: 1100,
        },
      );

      soundEffects.playClick();
      setDeletingArticle(null);
      notify({
        role: 'catalog',
        variant: 'info',
        title: 'Artículo eliminado',
        description: `"${deletedName}" fue quitado del catálogo.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al eliminar el artículo.';
      setDeleteError(msg);
      notify({
        role: 'catalog',
        variant: 'error',
        title: 'No se pudo eliminar',
        description: msg,
      });
    } finally {
      setIsDeletingArticle(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setExcelFile(e.target.files[0]);
    }
  };

  const toggleExpandRow = (sku: string) => {
    setExpandedSkus((prev) => ({
      ...prev,
      [sku]: !prev[sku],
    }));
  };

  const handleAnalyzeExcel = async () => {
    if (!excelFile || !session?.access_token) return;

    setIsAnalyzing(true);
    setAnalysisResult(null);
    setExpandedSkus({});
    soundEffects.playClick();

    const formData = new FormData();
    formData.append('file', excelFile);

    try {
      const json = await runWithLoader(
        async () => {
          const controller = new AbortController();
          const timeoutId = window.setTimeout(() => controller.abort(), 60_000);
          try {
            const response = await fetch(`${API_BASE_URL}/admin/catalog/analyze-excel`, {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${session.access_token}`,
              },
              body: formData,
              signal: controller.signal,
            });

            const parsed = await response.json();
            if (!response.ok) {
              throw new Error(parsed.error || 'Error al analizar el archivo Excel.');
            }
            return parsed;
          } finally {
            window.clearTimeout(timeoutId);
          }
        },
        {
          label: 'Analizando tu archivo de Excel...',
          minDurationMs: 1100,
        },
      );

      setAnalysisResult(json.data);
      const hasActionable =
        (json.data?.summary?.newCount ?? 0) + (json.data?.summary?.modifiedCount ?? 0) > 0;
      setStagingFilter(hasActionable ? 'ACTIONABLE' : 'ALL');
      soundEffects.playSuccessChime();
      notify({
        role: 'catalog',
        variant: 'info',
        title: 'Excel analizado',
        description: `${json.data?.summary?.newCount ?? 0} nuevos y ${json.data?.summary?.modifiedCount ?? 0} modificados listos para revisar.`,
      });
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      notify({
        role: 'catalog',
        variant: 'error',
        title: isAbort ? 'El análisis tardó demasiado' : 'Error al analizar Excel',
        description: isAbort
          ? 'Intentá nuevamente. Si el archivo es muy grande, probá dividirlo en dos hojas.'
          : err instanceof Error
            ? err.message
            : 'Error desconocido al analizar el Excel.',
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirmSaveImport = async () => {
    if (!analysisResult || !session?.access_token) return;

    const actionableComponents = analysisResult.items
      .filter((item) => item.status === 'NEW' || item.status === 'MODIFIED')
      .map((item) => item.component);

    setIsCommitting(true);
    soundEffects.playClick();

    try {
      const response = await fetch(`${API_BASE_URL}/admin/catalog/commit-import`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ components: actionableComponents }),
      });

      const json = await response.json();
      if (!response.ok) {
        throw new Error(json.error || 'Error al guardar los artículos en la base de datos.');
      }

      setShowConfirmSaveModal(false);
      setAnalysisResult(null);
      setExcelFile(null);
      soundEffects.playSuccessChime();
      await Promise.all([loadAdminArticles(), onRefreshCatalog()]);
      notify({
        role: 'catalog',
        variant: 'success',
        title: 'Importación completada',
        description: `${json.data.upsertedCount} actualizados (${json.data.newCount} nuevos, ${json.data.modifiedCount} modificados, ${json.data.skippedUnchangedCount} sin cambios).`,
      });
    } catch (err) {
      setShowConfirmSaveModal(false);
      notify({
        role: 'catalog',
        variant: 'error',
        title: 'Error al confirmar importación',
        description:
          err instanceof Error ? err.message : 'Error desconocido al confirmar la importación.',
      });
    } finally {
      setIsCommitting(false);
    }
  };

  const handleConfirmCancelImport = () => {
    soundEffects.playClick();
    setShowConfirmCancelModal(false);
    setAnalysisResult(null);
    setExcelFile(null);
    setExpandedSkus({});
  };

  const handleOpenImageEdit = (item: AdminArticleRecord) => {
    soundEffects.playClick();
    setEditingImageItem(item);
    setImageFile(null);
    setImagePreviewUrl(item.imageUrl || null);
    setDirectImageUrl(item.imageUrl || '');
    setImageMode('upload');
    setImageActionError(null);
  };

  const handleSelectImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      setImagePreviewUrl(URL.createObjectURL(file));
      setImageActionError(null);
    }
  };

  const handleSaveImage = async () => {
    if (!editingImageItem) return;
    setIsSavingImage(true);
    setImageActionError(null);
    soundEffects.playClick();

    try {
      let finalImageUrl = '';

      if (imageMode === 'upload') {
        if (!imageFile) {
          throw new Error('Seleccioná un archivo de imagen para subir.');
        }

        const ext = imageFile.name.split('.').pop()?.toLowerCase() || 'png';
        const cleanSku = (editingImageItem.id || 'comp').replace(/[^a-zA-Z0-9_-]/g, '_');
        const fileName = `${cleanSku}-${Date.now()}.${ext}`;

        const { error: uploadErr } = await supabase.storage
          .from('hardware-images')
          .upload(fileName, imageFile, {
            cacheControl: '3600',
            upsert: true,
          });

        if (uploadErr) {
          throw new Error('No pudimos subir la foto. Intentá de nuevo.');
        }

        const { data: publicUrlData } = supabase.storage
          .from('hardware-images')
          .getPublicUrl(fileName);

        if (!publicUrlData?.publicUrl) {
          throw new Error('No se pudo obtener la URL pública de la imagen.');
        }

        finalImageUrl = publicUrlData.publicUrl;
      } else {
        if (!directImageUrl.trim()) {
          throw new Error('Ingresá una URL de imagen válida.');
        }
        finalImageUrl = directImageUrl.trim();
      }

      let updatedViaBackend = false;
      if (session?.access_token) {
        try {
          const res = await fetch(
            `${API_BASE_URL}/admin/catalog/components/${editingImageItem.id}/image`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${session.access_token}`,
              },
              body: JSON.stringify({ imageUrl: finalImageUrl }),
            },
          );
          if (res.ok) {
            updatedViaBackend = true;
          }
        } catch {
          // Fallback a Supabase si no responde el backend
        }
      }

      if (!updatedViaBackend) {
        const { error: dbError } = await supabase
          .from('hardware_components')
          .update({ image_url: finalImageUrl })
          .eq('id', editingImageItem.id);

        if (dbError) {
          throw new Error(`Error al actualizar en la base de datos: ${dbError.message}`);
        }
      }

      soundEffects.playSuccessChime();
      setEditingImageItem(null);
      await Promise.all([loadAdminArticles(), onRefreshCatalog()]);
    } catch (err) {
      setImageActionError(
        err instanceof Error ? err.message : 'Error al guardar la imagen del componente.',
      );
    } finally {
      setIsSavingImage(false);
    }
  };

  const stagedItems = analysisResult
    ? analysisResult.items.filter((item) => {
        if (stagingFilter === 'ALL') return true;
        if (stagingFilter === 'ACTIONABLE') {
          return item.status === 'NEW' || item.status === 'MODIFIED';
        }
        return item.status === stagingFilter;
      })
    : [];

  const catalogBrands = useMemo(
    () => displayedArticles.map((a) => a.brand).filter(Boolean),
    [displayedArticles],
  );

  const brandImages = useMemo(() => {
    const map: Record<string, string> = {};
    for (const art of displayedArticles) {
      const key = art.brand.trim().toLowerCase();
      if (key && art.imageUrl && !map[key]) {
        map[key] = art.imageUrl;
      }
    }
    return map;
  }, [displayedArticles]);

  if (activeView === 'editor') {
    return (
      <ArticleEditorView
        article={editingArticle}
        catalogBrands={catalogBrands}
        brandImages={brandImages}
        isSubmitting={isSavingArticle}
        serverError={formServerError}
        onCancel={() => {
          if (!isSavingArticle) {
            soundEffects.playClick();
            setActiveView('list');
            setEditingArticle(null);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onSubmitPayload={handleSaveArticle}
      />
    );
  }

  return (
    <div className="w-full py-8 md:py-12">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Cabecera */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#2e2e2e]">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-lime-300">
              Panel de Administración · Mundo IRE
            </span>
            <h1 className="text-2xl sm:text-3xl font-medium text-[#fafafa] tracking-tight mt-1">
              Gestión de Artículos ({inventoryMetrics.total})
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="px-4 py-2.5 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] text-[#17200b] font-bold text-xs transition-all cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus size={15} />
              <span>Nuevo Artículo</span>
            </button>
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setShowImportSection((prev) => !prev);
              }}
              className="px-4 py-2.5 rounded-xl border border-[#333] bg-[#1c1c1c] hover:border-lime-300/40 text-[#e5eee1] font-medium text-xs transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <FileSpreadsheet size={14} className="text-lime-300" />
              <span>{showImportSection ? 'Cerrar Importador' : 'Importar Excel'}</span>
            </button>
          </div>
        </div>

        {/* KPIs de Inventario */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[#262626] bg-[#161616]/80 p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#898989]">
              Total artículos
            </span>
            <p className="mt-1 font-mono text-xl font-semibold text-[#fafafa]">
              {inventoryMetrics.total}
            </p>
          </div>
          <div className="rounded-2xl border border-[#262626] bg-[#161616]/80 p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#898989]">
              Disponibles
            </span>
            <p className="mt-1 font-mono text-xl font-semibold text-emerald-300">
              {inventoryMetrics.inStock}
            </p>
          </div>
          <div className="rounded-2xl border border-[#262626] bg-[#161616]/80 p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#898989]">
              Agotados
            </span>
            <p className="mt-1 font-mono text-xl font-semibold text-amber-300">
              {inventoryMetrics.outOfStock}
            </p>
          </div>
          {/* <div className="rounded-2xl border border-[#262626] bg-[#161616]/80 p-4">
            <span className="text-[10px] font-mono uppercase tracking-wider text-[#898989]">
              Valor stock USD
            </span>
            <p className="mt-1 font-mono text-xl font-semibold text-lime-200">
              ${inventoryMetrics.totalValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}
            </p>
          </div> */}
        </div>

        {/* Sección de Importación Excel con IA */}
        {showImportSection && (
          <div className="rounded-2xl bg-[#161616] border border-[#2e2e2e] p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-medium text-[#fafafa]">
                  Sincronización Masiva desde Excel (.xlsx)
                </h2>
                <p className="text-xs text-[#898989] mt-1">
                  Subí tu archivo de Excel y te mostramos los cambios antes de guardarlos en tu catálogo.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileChange}
                  className="text-xs text-[#b4b4b4] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-[#2e2e2e] file:text-xs file:font-medium file:bg-[#202020] file:text-[#fafafa] hover:file:bg-[#2a2a2a] cursor-pointer"
                />
                <button
                  type="button"
                  disabled={!excelFile || isAnalyzing}
                  onClick={handleAnalyzeExcel}
                  className="px-4 py-2 rounded-xl bg-[#0ea5e9] hover:bg-[#0284c7] disabled:opacity-40 text-white text-xs font-semibold transition-all cursor-pointer"
                >
                  {isAnalyzing ? 'Analizando...' : 'Analizar Excel'}
                </button>
              </div>
            </div>

            {analysisResult && (
              <div className="space-y-4 pt-2 border-t border-[#242424]">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-[#202020] text-[#fafafa]">
                      Escaneadas: {analysisResult.totalRowsScanned}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400">
                      Nuevos: {analysisResult.summary.newCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-400">
                      Modificados: {analysisResult.summary.modifiedCount}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#202020] text-[#898989]">
                      Sin cambios: {analysisResult.summary.unchangedCount}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowConfirmCancelModal(true)}
                      className="px-3.5 py-2 rounded-xl bg-[#242424] hover:bg-[#2e2e2e] text-xs text-[#b4b4b4] border border-[#393939] cursor-pointer"
                    >
                      Descartar
                    </button>
                    <button
                      type="button"
                      disabled={
                        isCommitting ||
                        analysisResult.summary.newCount + analysisResult.summary.modifiedCount === 0
                      }
                      onClick={() => setShowConfirmSaveModal(true)}
                      className="px-4 py-2 rounded-xl bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 disabled:opacity-40 text-[#121212] text-xs font-semibold cursor-pointer"
                    >
                      Confirmar y Guardar Cambios
                    </button>
                  </div>
                </div>

                {/* Filtros de Staging */}
                <div className="flex flex-wrap gap-2">
                  {(['ACTIONABLE', 'ALL', 'NEW', 'MODIFIED', 'UNCHANGED'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setStagingFilter(tab)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-mono cursor-pointer transition-colors ${
                        stagingFilter === tab
                          ? 'bg-[#3ecf8e] text-[#121212] font-semibold'
                          : 'bg-[#121212] text-[#898989] border border-[#2e2e2e]'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {/* Tabla de Staging */}
                <div className="overflow-x-auto border border-[#2e2e2e] rounded-xl max-h-[420px]">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#121212] text-[#898989] font-mono text-[11px] uppercase border-b border-[#2e2e2e]">
                      <tr>
                        <th className="py-2.5 px-3">Estado</th>
                        <th className="py-2.5 px-3">Categoría</th>
                        <th className="py-2.5 px-3">Artículo</th>
                        <th className="py-2.5 px-3 text-right">Precio USD</th>
                        <th className="py-2.5 px-3 text-right">Detalle</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#222]">
                      {stagedItems.map((item) => {
                        const isExpanded = Boolean(expandedSkus[item.component.sku]);
                        return (
                          <React.Fragment key={item.component.sku}>
                            <tr className="hover:bg-[#1e1e1e]">
                              <td className="py-2.5 px-3 font-mono text-[11px]">
                                <span
                                  className={`px-2 py-0.5 rounded-full ${
                                    item.status === 'NEW'
                                      ? 'bg-emerald-500/20 text-emerald-400'
                                      : item.status === 'MODIFIED'
                                        ? 'bg-amber-500/20 text-amber-400'
                                        : 'bg-[#242424] text-[#898989]'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 font-mono text-[#3ecf8e]">
                                {item.component.specs.category}
                              </td>
                              <td className="py-2.5 px-3 text-[#fafafa]">
                                {item.component.name}
                              </td>
                              <td className="py-2.5 px-3 text-right font-mono text-[#fafafa]">
                                {item.diff?.priceUsd ? (
                                  <span>
                                    <span className="line-through text-[#898989] mr-1.5">
                                      ${item.diff.priceUsd.old}
                                    </span>
                                    <span className="text-amber-400">${item.diff.priceUsd.new}</span>
                                  </span>
                                ) : (
                                  <span>${item.component.priceUsd}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => toggleExpandRow(item.component.sku)}
                                  className="text-[11px] text-[#38bdf8] hover:underline cursor-pointer"
                                >
                                  {isExpanded ? 'Ocultar' : 'Specs'}
                                </button>
                              </td>
                            </tr>
                            {isExpanded && (
                              <tr className="bg-[#121212]">
                                <td colSpan={5} className="p-3">
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                                    {Object.entries(item.component.specs).map(([k, v]) => (
                                      <div key={k} className="p-2 rounded bg-[#181818] border border-[#242424]">
                                        <span className="text-[#898989] block">
                                          {SPEC_LABELS[k] ?? k}
                                        </span>
                                        <span className="font-mono text-[#fafafa]">
                                          {formatSpecValue(v)}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tabla Administrativa CRUD (@tanstack/react-table) */}
        <ArticlesDataTable
          articles={displayedArticles}
          isLoading={isLoadingArticles}
          updatingStockId={updatingStockId}
          onEdit={handleOpenEditModal}
          onEditImage={handleOpenImageEdit}
          onDelete={(article) => {
            soundEffects.playClick();
            setDeleteError(null);
            setDeletingArticle(article);
          }}
          onAdjustStock={(article, delta) => {
            void handleAdjustStock(article, delta);
          }}
        />
      </div>

      {/* Modal Confirmar Eliminación */}
      <DeleteArticleDialog
        article={deletingArticle}
        isDeleting={isDeletingArticle}
        error={deleteError}
        onCancel={() => {
          if (!isDeletingArticle) setDeletingArticle(null);
        }}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
      />

      {/* Modal Confirmar Guardado */}
      {showConfirmSaveModal && analysisResult && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2e2e2e] rounded-2xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-medium text-[#fafafa]">Confirmar Importación</h3>
            <p className="text-xs text-[#b4b4b4]">
              Se guardarán {analysisResult.summary.newCount} artículos nuevos y {analysisResult.summary.modifiedCount} cambios en tu catálogo.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmSaveModal(false)}
                className="px-4 py-2 rounded-xl bg-[#242424] text-xs text-[#b4b4b4] cursor-pointer"
              >
                Volver
              </button>
              <button
                type="button"
                disabled={isCommitting}
                onClick={handleConfirmSaveImport}
                className="px-4 py-2 rounded-xl bg-[#3ecf8e] text-[#121212] text-xs font-semibold cursor-pointer"
              >
                {isCommitting ? 'Guardando...' : 'Sí, Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Confirmar Cancelación */}
      {showConfirmCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2e2e2e] rounded-2xl p-6 max-w-sm w-full space-y-4">
            <h3 className="text-base font-medium text-[#fafafa]">¿Descartar análisis?</h3>
            <p className="text-xs text-[#b4b4b4]">
              Se limpiará la vista previa actual sin aplicar cambios a la base de datos.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowConfirmCancelModal(false)}
                className="px-4 py-2 rounded-xl bg-[#242424] text-xs text-[#b4b4b4] cursor-pointer"
              >
                Seguir Revisando
              </button>
              <button
                type="button"
                onClick={handleConfirmCancelImport}
                className="px-4 py-2 rounded-xl bg-red-500/20 text-red-300 border border-red-500/40 text-xs cursor-pointer"
              >
                Descartar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edición de Imagen */}
      {editingImageItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2e2e2e] rounded-2xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-base font-medium text-[#fafafa]">
              Imagen: {editingImageItem.name}
            </h3>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setImageMode('upload')}
                className={`flex-1 py-2 rounded-xl text-xs cursor-pointer ${
                  imageMode === 'upload'
                    ? 'bg-[#3ecf8e] text-[#121212] font-semibold'
                    : 'bg-[#121212] text-[#898989] border border-[#2e2e2e]'
                }`}
              >
                Subir Archivo
              </button>
              <button
                type="button"
                onClick={() => setImageMode('url')}
                className={`flex-1 py-2 rounded-xl text-xs cursor-pointer ${
                  imageMode === 'url'
                    ? 'bg-[#3ecf8e] text-[#121212] font-semibold'
                    : 'bg-[#121212] text-[#898989] border border-[#2e2e2e]'
                }`}
              >
                URL Externa
              </button>
            </div>

            {imageMode === 'upload' ? (
              <div className="space-y-2">
                <input
                  ref={imageFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleSelectImageFile}
                  className="text-xs text-[#b4b4b4] w-full"
                />
                {imagePreviewUrl && (
                  <img
                    src={imagePreviewUrl}
                    alt="Vista previa"
                    className="w-28 h-28 object-contain mx-auto rounded-xl bg-[#121212] p-2 border border-[#2e2e2e]"
                  />
                )}
              </div>
            ) : (
              <input
                type="url"
                value={directImageUrl}
                onChange={(e) => setDirectImageUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2 rounded-xl bg-[#121212] border border-[#2e2e2e] text-xs text-[#fafafa] focus:outline-none focus:border-[#3ecf8e]"
              />
            )}

            {imageActionError && (
              <div className="p-2.5 rounded-xl bg-red-950/30 border border-red-500/40 text-xs text-red-300">
                {imageActionError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingImageItem(null)}
                className="px-4 py-2 rounded-xl bg-[#242424] text-xs text-[#b4b4b4] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isSavingImage}
                onClick={handleSaveImage}
                className="px-4 py-2 rounded-xl bg-[#3ecf8e] text-[#121212] text-xs font-semibold cursor-pointer"
              >
                {isSavingImage ? 'Guardando...' : 'Guardar Imagen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
