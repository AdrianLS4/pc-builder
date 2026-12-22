import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  Camera,
  Cpu,
  Headphones,
  ImagePlus,
  Keyboard,
  Link as LinkIcon,
  Loader2,
  Mic,
  Monitor,
  Mouse,
  Package,
  Plus,
  Sparkles,
  Speaker,
  Square,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import { API_BASE_URL } from '../../services/apiConfig';
import { supabase } from '../../services/supabaseClient';
import { soundEffects } from '../../utils/soundEffects';
import {
  AdminItemKind,
  convertImageFileToWebp,
  getImageLimitsForKind,
  validateArticleImagesCount,
} from '../../utils/imageWebpConverter';
import {
  SuggestedSpecsPayload,
  clearArticleDraft,
  getInFlightSpecTask,
  loadArticleDraft,
  mergeDetailedSpecs,
  registerInFlightSpecTask,
  saveArticleDraft,
} from '../../utils/editorDraftStorage';
import {
  getBrandLogoUrl,
  loadSavedCustomBrands,
  mergeBrandOptions,
  persistCustomBrand,
} from './brandCatalog';
import {
  BuilderStyleSelect,
  BuilderStyleSelectOption,
} from './BuilderStyleSelect';
import {
  ADMIN_CATEGORY_OPTIONS,
  AdminArticleMutationPayload,
  AdminArticleRecord,
  AdminCategory,
  ArticleFormValues,
  CATEGORY_SPEC_DEFAULTS,
  CATEGORY_SPEC_FIELDS,
  ComponentAdminCategory,
  DetailedSpecItem,
  PERIPHERAL_SUBCATEGORY_OPTIONS,
  PeripheralSubcategory,
  articleFormSchema,
  articleToFormValues,
  extractArticleGallery,
  formValuesToPayload,
} from './articleFormSchema';

const COMPONENT_CATEGORY_IMAGES: Record<ComponentAdminCategory, string> = {
  CPU: '/bodegon/cpu.png',
  MOTHERBOARD: '/bodegon/motherboard.png',
  RAM: '/bodegon/ram.png',
  GPU: '/bodegon/gpu.png',
  STORAGE: '/bodegon/storage.png',
  PSU: '/bodegon/psu.png',
  CASE: '/bodegon/case.png',
  COOLER: '/bodegon/cooler.png',
};

const PERIPHERAL_CATEGORY_ICONS: Record<PeripheralSubcategory, React.ReactNode> = {
  MONITOR: <Monitor size={17} />,
  KEYBOARD: <Keyboard size={17} />,
  MOUSE: <Mouse size={17} />,
  HEADSET: <Headphones size={17} />,
  MOUSEPAD: <Square size={17} />,
  WEBCAM: <Camera size={17} />,
  MICROPHONE: <Mic size={17} />,
  SPEAKERS: <Speaker size={17} />,
  ACCESSORY: <Package size={17} />,
};

interface GalleryEntry {
  id: string;
  previewUrl: string;
  remoteUrl?: string;
  webpFile?: File;
  sizeKb?: number;
  convertedFromBytes?: number;
}

interface FieldErrorProps {
  message?: string;
}

const FieldError: React.FC<FieldErrorProps> = ({ message }) => {
  const reduceMotion = useReducedMotion();
  if (!message) return null;

  return (
    <motion.p
      role="alert"
      initial={reduceMotion ? false : { opacity: 0, y: -4, scale: 0.92 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : { type: 'spring', stiffness: 520, damping: 20, mass: 0.7 }
      }
      className="mt-1 inline-block text-[11px] font-medium text-red-400"
    >
      {message}
    </motion.p>
  );
};

interface BongContainerProps {
  hasError: boolean;
  pulse: number;
  className?: string;
  children: React.ReactNode;
}

const BongContainer: React.FC<BongContainerProps> = ({
  hasError,
  pulse,
  className,
  children,
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!hasError || pulse === 0 || reduceMotion) return;
    const el = ref.current;
    if (!el || typeof el.animate !== 'function') return;
    el.getAnimations().forEach((anim) => anim.cancel());
    el.animate(
      [
        { transform: 'translateX(0) scale(1)' },
        { transform: 'translateX(-5px) scale(1.016)' },
        { transform: 'translateX(5px) scale(0.992)' },
        { transform: 'translateX(-3px) scale(1.008)' },
        { transform: 'translateX(2px) scale(1)' },
        { transform: 'translateX(0) scale(1)' },
      ],
      { duration: 380, easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
    );
  }, [hasError, pulse, reduceMotion]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};

interface AutoGrowTextareaProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hasError: boolean;
  borderClass: string;
}

const AutoGrowTextarea: React.FC<AutoGrowTextareaProps> = ({
  value,
  onChange,
  placeholder,
  hasError,
  borderClass,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 56), 260);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 260 ? 'auto' : 'hidden';
  }, [value]);

  return (
    <textarea
      ref={textareaRef}
      rows={2}
      value={value}
      aria-invalid={hasError}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full resize-none rounded-2xl border bg-[#111] px-4 py-3 text-xs leading-relaxed text-[#fafafa] placeholder:text-[#6f786d] focus:outline-none transition-[height,border-color] duration-150 ease-out ${borderClass}`}
    />
  );
};

interface ArticleEditorViewProps {
  article: AdminArticleRecord | null;
  catalogBrands?: string[];
  brandImages?: Record<string, string>;
  isSubmitting: boolean;
  serverError: string | null;
  onCancel: () => void;
  onSubmitPayload: (
    payload: AdminArticleMutationPayload,
    editingId: string | null,
  ) => Promise<void>;
}

export const ArticleEditorView: React.FC<ArticleEditorViewProps> = ({
  article,
  catalogBrands = [],
  brandImages = {},
  isSubmitting,
  serverError,
  onCancel,
  onSubmitPayload,
}) => {
  const isEditing = Boolean(article);
  const { session } = useAuth();
  const { notify } = useNotifications();
  const [isSuggestingSpecs, setIsSuggestingSpecs] = useState(false);
  const [hasRecoveredDraft, setHasRecoveredDraft] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const isMountedRef = useRef(true);
  const draftHydratedRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);
  const [customBrands, setCustomBrands] = useState<string[]>(() => loadSavedCustomBrands());
  const [brandSavedHint, setBrandSavedHint] = useState<string | null>(null);
  const [gallery, setGallery] = useState<GalleryEntry[]>(() =>
    extractArticleGallery(article).map((url, idx) => ({
      id: `existing-${idx}-${url}`,
      previewUrl: url,
      remoteUrl: url,
    })),
  );
  const [urlDraft, setUrlDraft] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [errorPulse, setErrorPulse] = useState(0);
  const [isConverting, setIsConverting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const triggerBong = () => setErrorPulse((n) => n + 1);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    getValues,
    setValue,
    formState: { errors, isDirty },
  } = useForm<ArticleFormValues>({
    resolver: zodResolver(articleFormSchema),
    defaultValues: articleToFormValues(article),
  });

  useEffect(() => {
    draftHydratedRef.current = false;
    const savedDraft = loadArticleDraft(article?.id);
    const initialValues = savedDraft ? savedDraft.values : articleToFormValues(article);
    reset(initialValues);
    const initialUrls = savedDraft ? savedDraft.remoteImages : extractArticleGallery(article);
    const initialEntries = initialUrls.map((url, idx) => ({
      id: `existing-${idx}-${url}`,
      previewUrl: url,
      remoteUrl: url,
    }));
    setGallery(initialEntries);
    setValue(
      'images',
      initialEntries.map((item) => item.remoteUrl ?? item.previewUrl),
    );
    setHasRecoveredDraft(Boolean(savedDraft));
    setShowLeaveConfirm(false);
    setUrlDraft('');
    setUrlError(null);
    setImageError(null);
    setBrandSavedHint(null);
    draftHydratedRef.current = true;

    if (savedDraft) {
      notify({
        role: 'catalog',
        variant: 'info',
        title: 'Borrador recuperado',
        description: 'Seguís exactamente donde lo dejaste.',
      });
    }

    const pendingTask = getInFlightSpecTask(article?.id);
    if (pendingTask) {
      setIsSuggestingSpecs(true);
      pendingTask
        .then((suggested) => {
          if (!isMountedRef.current) return;
          const latest = getValues();
          const baseSpecs = (latest.specs ?? {}) as Record<string, unknown>;
          const mergedSpecs = applyAiSuggestionToSpecs(latest, baseSpecs, suggested);
          setValue('specs', mergedSpecs, { shouldDirty: true, shouldValidate: false });
        })
        .catch(() => {})
        .finally(() => {
          if (isMountedRef.current) setIsSuggestingSpecs(false);
        });
    }
  }, [article, reset, setValue, getValues, notify]);

  // Autoguardar borrador en localStorage para sobrevivir a F5 o volver atrás
  useEffect(() => {
    const subscription = watch((currentValues) => {
      if (!draftHydratedRef.current) return;
      const typed = currentValues as ArticleFormValues;
      const hasAnyInput = Boolean(
        typed.name?.trim() ||
          typed.brand?.trim() ||
          typed.priceUsd?.trim() ||
          typed.stock?.trim() ||
          (Array.isArray(typed.images) && typed.images.length > 0),
      );
      if (isDirty || hasRecoveredDraft || hasAnyInput) {
        saveArticleDraft(article?.id, typed, typed.images ?? []);
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, article?.id, isDirty, hasRecoveredDraft]);

  const hasUnsavedOrActiveWork =
    isDirty || hasRecoveredDraft || isSuggestingSpecs || isUploading || isSubmitting || isConverting;

  // Proteger contra recarga o cierre accidental de pestaña
  useEffect(() => {
    if (!hasUnsavedOrActiveWork || typeof window === 'undefined') return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedOrActiveWork]);

  const brandOptions = useMemo(
    () =>
      mergeBrandOptions(
        article?.brand ? [...catalogBrands, article.brand] : catalogBrands,
        customBrands,
      ),
    [article?.brand, catalogBrands, customBrands],
  );

  const brandSelectOptions = useMemo<BuilderStyleSelectOption[]>(
    () =>
      brandOptions.map((brand) => ({
        value: brand,
        label: brand,
        imageUrl: getBrandLogoUrl(brand),
        fallbackImageUrl: brandImages[brand.toLowerCase()],
        imageFit: 'contain',
      })),
    [brandOptions, brandImages],
  );

  const componentCategoryOptions = useMemo<BuilderStyleSelectOption[]>(
    () =>
      ADMIN_CATEGORY_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
        imageUrl: COMPONENT_CATEGORY_IMAGES[opt.value],
        imageFit: 'contain',
      })),
    [],
  );

  const peripheralCategoryOptions = useMemo<BuilderStyleSelectOption[]>(
    () =>
      PERIPHERAL_SUBCATEGORY_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
        icon: PERIPHERAL_CATEGORY_ICONS[opt.value],
      })),
    [],
  );

  const currentBrand = watch('brand') ?? '';

  const commitCustomBrand = (rawValue: string) => {
    const result = persistCustomBrand(rawValue, brandOptions);
    if (!result.brand) return;
    setCustomBrands(result.customBrands);
    setValue('brand', result.brand, { shouldValidate: true, shouldDirty: true });
    if (result.isNew) {
      setBrandSavedHint(`"${result.brand}" guardada`);
      window.setTimeout(() => {
        setBrandSavedHint((curr) => (curr === `"${result.brand}" guardada` ? null : curr));
      }, 2400);
    }
  };

  const itemKind = watch('itemKind') as AdminItemKind;
  const selectedCategory = watch('category') as AdminCategory;
  const selectedPeripheralSub = watch('peripheralCategory') as PeripheralSubcategory;
  const currentSpecs = (watch('specs') ?? {}) as Record<string, unknown>;
  const detailedSpecs = Array.isArray(currentSpecs.detailedSpecs)
    ? (currentSpecs.detailedSpecs as DetailedSpecItem[])
    : [];
  const limits = getImageLimitsForKind(itemKind);
  const effectiveSpecCategory: AdminCategory =
    itemKind === 'PERIPHERAL' ? 'PERIPHERAL' : selectedCategory === 'PERIPHERAL' ? 'CPU' : selectedCategory;
  const specFields = CATEGORY_SPEC_FIELDS[effectiveSpecCategory] ?? [];

  const syncGalleryToForm = (nextGallery: GalleryEntry[]) => {
    setGallery(nextGallery);
    setValue(
      'images',
      nextGallery.map((entry) => entry.remoteUrl ?? entry.previewUrl),
      { shouldValidate: true, shouldDirty: true },
    );
  };

  const handleToggleKind = (nextKind: AdminItemKind) => {
    if (nextKind === itemKind) return;
    setImageError(null);
    setUrlError(null);
    setValue('itemKind', nextKind, { shouldValidate: true });

    if (nextKind === 'PERIPHERAL') {
      setValue('category', 'PERIPHERAL', { shouldValidate: true });
      setValue(
        'specs',
        {
          ...CATEGORY_SPEC_DEFAULTS.PERIPHERAL,
          peripheralCategory: selectedPeripheralSub || 'MONITOR',
        },
        { shouldDirty: true },
      );
    } else {
      const nextCompCat: ComponentAdminCategory =
        selectedCategory !== 'PERIPHERAL' ? selectedCategory : 'CPU';
      setValue('category', nextCompCat, { shouldValidate: true });
      setValue('specs', { ...CATEGORY_SPEC_DEFAULTS[nextCompCat] }, { shouldDirty: true });

      const nextLimit = getImageLimitsForKind('COMPONENT').max;
      if (gallery.length > nextLimit) {
        setImageError(`Máximo ${nextLimit} imágenes`);
        triggerBong();
      }
    }
    setValue(
      'images',
      gallery.map((entry) => entry.remoteUrl ?? entry.previewUrl),
      { shouldValidate: false },
    );
  };

  const handleCategoryChange = (nextCategory: ComponentAdminCategory) => {
    setValue('category', nextCategory, { shouldValidate: true });
    setValue(
      'specs',
      {
        ...CATEGORY_SPEC_DEFAULTS[nextCategory],
        category: nextCategory,
      },
      { shouldDirty: true },
    );
  };

  const updateSpecField = (key: string, value: unknown) => {
    setValue(
      'specs',
      {
        ...currentSpecs,
        category: effectiveSpecCategory,
        [key]: value,
      },
      { shouldDirty: true },
    );
  };

  const toggleMultiOption = (key: string, option: string) => {
    const existing = Array.isArray(currentSpecs[key]) ? (currentSpecs[key] as string[]) : [];
    const next = existing.includes(option)
      ? existing.filter((v) => v !== option)
      : [...existing, option];
    updateSpecField(key, next);
  };

  const addDetailedSpecRow = () => {
    soundEffects.playClick();
    updateSpecField('detailedSpecs', [...detailedSpecs, { label: '', value: '' }]);
  };

  const updateDetailedSpecRow = (
    index: number,
    field: 'label' | 'value',
    nextValue: string,
  ) => {
    const next = detailedSpecs.map((row, idx) =>
      idx === index ? { ...row, [field]: nextValue } : row,
    );
    updateSpecField('detailedSpecs', next);
  };

  const removeDetailedSpecRow = (index: number) => {
    soundEffects.playClick();
    updateSpecField(
      'detailedSpecs',
      detailedSpecs.filter((_, idx) => idx !== index),
    );
  };

  const applyAiSuggestionToSpecs = (
    formSnapshot: ArticleFormValues,
    baseSpecs: Record<string, unknown>,
    suggested: SuggestedSpecsPayload,
  ): Record<string, unknown> => {
    const effectiveCat: AdminCategory =
      formSnapshot.itemKind === 'PERIPHERAL'
        ? 'PERIPHERAL'
        : formSnapshot.category === 'PERIPHERAL'
          ? 'CPU'
          : formSnapshot.category;

    const nextSpecs: Record<string, unknown> = {
      ...baseSpecs,
      category: effectiveCat,
    };

    if (formSnapshot.itemKind === 'PERIPHERAL') {
      nextSpecs.peripheralCategory = formSnapshot.peripheralCategory;
      if (Array.isArray(suggested.highlights) && suggested.highlights.length > 0) {
        const currentHighlights =
          typeof baseSpecs.highlights === 'string' ? baseSpecs.highlights.trim() : '';
        nextSpecs.highlights = currentHighlights || suggested.highlights.join('\n');
      }
    } else if (suggested.technicalFields && typeof suggested.technicalFields === 'object') {
      // En componentes: rellena faltantes y corrige errores en los campos técnicos existentes
      for (const field of CATEGORY_SPEC_FIELDS[effectiveCat] ?? []) {
        const suggestedVal = suggested.technicalFields[field.key];
        if (suggestedVal !== undefined && suggestedVal !== null && suggestedVal !== '') {
          nextSpecs[field.key] = suggestedVal;
        }
      }
    }

    // Fusión inteligente: nunca borra filas existentes; solo completa vacías o suma datos faltantes
    if (Array.isArray(suggested.detailedSpecs) && suggested.detailedSpecs.length > 0) {
      const existingDetailed = Array.isArray(baseSpecs.detailedSpecs)
        ? (baseSpecs.detailedSpecs as DetailedSpecItem[])
        : [];
      nextSpecs.detailedSpecs = mergeDetailedSpecs(existingDetailed, suggested.detailedSpecs);
    }

    return nextSpecs;
  };

  const handleSuggestSpecsWithAi = async () => {
    const snapshot = getValues();
    const productName = (snapshot.name ?? '').trim();
    const productBrand = (snapshot.brand ?? '').trim();

    if (productName.length < 2) {
      notify({
        role: 'catalog',
        variant: 'warning',
        title: 'Falta el nombre del producto',
        description: 'Escribí primero el nombre para que la IA pueda buscar sus datos.',
      });
      triggerBong();
      return;
    }

    if (!session?.access_token) {
      notify({
        role: 'security',
        variant: 'error',
        title: 'Sesión vencida',
        description: 'Volvé a iniciar sesión para usar el asistente.',
      });
      return;
    }

    soundEffects.playClick();
    setIsSuggestingSpecs(true);

    const requestPromise: Promise<SuggestedSpecsPayload> = fetch(
      `${API_BASE_URL}/admin/catalog/suggest-specs`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          name: productName,
          brand: productBrand,
          itemKind: snapshot.itemKind,
          category: effectiveSpecCategory,
          ...(snapshot.itemKind === 'PERIPHERAL'
            ? { peripheralCategory: snapshot.peripheralCategory }
            : {}),
          existingSpecs: currentSpecs,
        }),
      },
    ).then(async (res) => {
      const json = (await res.json().catch(() => null)) as {
        data?: SuggestedSpecsPayload;
        error?: string;
      } | null;
      if (!res.ok || !json?.data) {
        throw new Error(json?.error ?? 'No pudimos completar las especificaciones.');
      }
      return json.data;
    });

    registerInFlightSpecTask(article?.id, requestPromise);

    try {
      const suggested = await requestPromise;
      const latestForm = isMountedRef.current
        ? getValues()
        : loadArticleDraft(article?.id)?.values ?? snapshot;
      const baseSpecs = (latestForm.specs ?? {}) as Record<string, unknown>;
      const mergedSpecs = applyAiSuggestionToSpecs(latestForm, baseSpecs, suggested);

      // Persistir inmediatamente en borrador (sobrevive aunque el usuario haya salido o recargue)
      saveArticleDraft(
        article?.id,
        { ...latestForm, specs: mergedSpecs },
        latestForm.images ?? [],
      );

      if (isMountedRef.current) {
        setValue('specs', mergedSpecs, { shouldDirty: true, shouldValidate: false });
        setHasRecoveredDraft(true);
        soundEffects.playSuccessChime();
        notify({
          role: 'catalog',
          variant: 'info',
          title:
            snapshot.itemKind === 'COMPONENT'
              ? 'Campos revisados y completados'
              : 'Ficha sugerida lista',
          description: 'Revisá los datos antes de guardar. Todavía no se guardó nada.',
        });
      } else {
        notify({
          role: 'catalog',
          variant: 'info',
          title: 'La IA terminó de completar el artículo',
          description: 'Guardamos el borrador. Volvé al editor para revisarlo.',
        });
      }
    } catch (err) {
      notify({
        role: 'catalog',
        variant: 'error',
        title: 'No se pudo completar con IA',
        description: err instanceof Error ? err.message : 'Intentá de nuevo en unos segundos.',
      });
    } finally {
      if (isMountedRef.current) {
        setIsSuggestingSpecs(false);
      }
    }
  };

  const handleRequestExit = () => {
    if (hasUnsavedOrActiveWork) {
      soundEffects.playClick();
      setShowLeaveConfirm(true);
      return;
    }
    onCancel();
  };

  const handleDiscardDraftAndReset = () => {
    soundEffects.playClick();
    clearArticleDraft(article?.id);
    const fresh = articleToFormValues(article);
    reset(fresh);
    const initialEntries = extractArticleGallery(article).map((url, idx) => ({
      id: `existing-${idx}-${url}`,
      previewUrl: url,
      remoteUrl: url,
    }));
    setGallery(initialEntries);
    setHasRecoveredDraft(false);
    notify({
      role: 'catalog',
      variant: 'info',
      title: 'Borrador descartado',
      description: 'Volviste al estado original del formulario.',
    });
  };

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remainingSlots = limits.max - gallery.length;
    if (remainingSlots <= 0) {
      setImageError(`Máximo ${limits.max} imágenes`);
      triggerBong();
      return;
    }

    const toProcess = files.slice(0, remainingSlots);
    const ignoredCount = files.length - toProcess.length;

    setIsConverting(true);
    if (ignoredCount > 0) {
      setImageError(`Máximo ${limits.max} imágenes`);
      triggerBong();
    } else {
      setImageError(null);
    }

    try {
      const convertedEntries: GalleryEntry[] = [];
      for (const file of toProcess) {
        const result = await convertImageFileToWebp(file);
        convertedEntries.push({
          id: `webp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          previewUrl: result.previewUrl,
          webpFile: result.webpFile,
          sizeKb: Math.max(1, Math.round(result.webpBytes / 1024)),
          convertedFromBytes: result.originalBytes,
        });
      }
      syncGalleryToForm([...gallery, ...convertedEntries]);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'No pudimos procesar esa foto. Probá con otra.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+|^\/.+/i.test(trimmed)) {
      setUrlError('URL inválida');
      triggerBong();
      return;
    }
    if (gallery.length >= limits.max) {
      setImageError(`Máximo ${limits.max} imágenes`);
      triggerBong();
      return;
    }

    setUrlError(null);
    setImageError(null);
    syncGalleryToForm([
      ...gallery,
      {
        id: `url-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        previewUrl: trimmed,
        remoteUrl: trimmed,
      },
    ]);
    setUrlDraft('');
  };

  const handleRemoveImage = (id: string) => {
    const target = gallery.find((g) => g.id === id);
    if (target?.webpFile && target.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(target.previewUrl);
    }
    const next = gallery.filter((g) => g.id !== id);
    setImageError(null);
    syncGalleryToForm(next);
  };

  const handleMakePrimary = (id: string) => {
    const idx = gallery.findIndex((g) => g.id === id);
    if (idx <= 0) return;
    const next = [...gallery];
    const [picked] = next.splice(idx, 1);
    next.unshift(picked);
    syncGalleryToForm(next);
  };

  const onFormSubmit = async (values: ArticleFormValues) => {
    const countCheck = validateArticleImagesCount(itemKind, gallery.length);
    if (!countCheck.valid) {
      setImageError(countCheck.error ?? `Mínimo ${limits.min} imagen`);
      triggerBong();
      return;
    }

    setImageError(null);
    setIsUploading(true);

    try {
      const resolvedUrls: string[] = [];
      const slug = (values.sku || values.name || 'item')
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 32);

      for (let i = 0; i < gallery.length; i += 1) {
        const entry = gallery[i];
        if (entry.remoteUrl) {
          resolvedUrls.push(entry.remoteUrl);
          continue;
        }
        if (!entry.webpFile) continue;

        const fileName = `${slug}-${Date.now()}-${i + 1}.webp`;
        const { error: uploadErr } = await supabase.storage
          .from('hardware-images')
          .upload(fileName, entry.webpFile, {
            cacheControl: '3600',
            contentType: 'image/webp',
            upsert: true,
          });

        if (uploadErr) {
          throw new Error('No pudimos subir la foto. Intentá de nuevo.');
        }

        const { data: publicUrlData } = supabase.storage
          .from('hardware-images')
          .getPublicUrl(fileName);

        if (!publicUrlData?.publicUrl) {
          throw new Error('No pudimos guardar la foto. Intentá de nuevo.');
        }

        resolvedUrls.push(publicUrlData.publicUrl);
      }

      const persistedBrand = persistCustomBrand(values.brand, brandOptions);
      if (persistedBrand.brand) {
        setCustomBrands(persistedBrand.customBrands);
      }
      const normalizedValues: ArticleFormValues = persistedBrand.brand
        ? { ...values, brand: persistedBrand.brand }
        : values;

      const payload = formValuesToPayload(normalizedValues, resolvedUrls);
      await onSubmitPayload(payload, article?.id ?? null);
      clearArticleDraft(article?.id);
      setHasRecoveredDraft(false);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Error subiendo imágenes.');
    } finally {
      setIsUploading(false);
    }
  };

  const busy = isSubmitting || isConverting || isUploading;
  const countCheck = validateArticleImagesCount(itemKind, gallery.length);
  const galleryErrorMsg = imageError || errors.images?.message;
  const inputBaseClass =
    'w-full rounded-xl border bg-[#111] px-3.5 py-2.5 text-xs text-[#fafafa] focus:outline-none transition-colors';
  const getInputBorderClass = (hasErr: boolean) =>
    hasErr
      ? 'border-red-400/75 ring-1 ring-red-400/25 focus:border-red-400'
      : 'border-[#2e2e2e] focus:border-lime-300/60';

  return (
    <div className="w-full py-8 md:py-12">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Top Bar + Toggle Componente / Periférico */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#2e2e2e]">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRequestExit}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#181818]/70 px-3 py-1.5 text-xs font-medium text-[#d4ddd0] hover:border-lime-300/40 hover:text-white cursor-pointer"
              >
                <ArrowLeft size={14} />
                Volver al catálogo
              </button>
              {hasRecoveredDraft && (
                <button
                  type="button"
                  onClick={handleDiscardDraftAndReset}
                  className="rounded-xl border border-amber-300/25 bg-amber-300/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 hover:bg-amber-300/20 cursor-pointer"
                >
                  Descartar borrador
                </button>
              )}
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-lime-300 block">
                {isEditing ? 'Editando Artículo' : 'Nuevo Artículo'} · Mundo IRE
              </span>
              <h1 className="text-2xl sm:text-3xl font-semibold text-[#fafafa] tracking-tight">
                {isEditing ? article?.name : 'Crear artículo en catálogo'}
              </h1>
            </div>
          </div>

          {/* Toggle Componente <-> Periférico */}
          <div
            role="group"
            aria-label="Tipo de artículo"
            className="inline-flex self-start md:self-auto rounded-2xl border border-[#2e2e2e] bg-[#121212]/90 p-1.5 gap-1.5"
          >
            <button
              type="button"
              onClick={() => handleToggleKind('COMPONENT')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                itemKind === 'COMPONENT'
                  ? 'bg-[#c5e964] text-[#17200b] shadow-md shadow-lime-400/15'
                  : 'text-[#a3aea0] hover:text-white'
              }`}
            >
              <Cpu size={15} />
              Componente PC
            </button>
            <button
              type="button"
              onClick={() => handleToggleKind('PERIPHERAL')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer ${
                itemKind === 'PERIPHERAL'
                  ? 'bg-[#c5e964] text-[#17200b] shadow-md shadow-lime-400/15'
                  : 'text-[#a3aea0] hover:text-white'
              }`}
            >
              <Headphones size={15} />
              Periférico
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit(onFormSubmit, () => triggerBong())}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
        >
          {/* Columna Izquierda: Info General + Specs */}
          <div className="lg:col-span-7 space-y-6">
            <section className="relative z-20 rounded-2xl border border-[#2a2a2a] bg-[#161616]/85 backdrop-blur-md p-6 space-y-4">
              <h2 className="text-xs font-mono uppercase tracking-wider text-lime-300">
                1. Información General
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <BongContainer hasError={Boolean(errors.name)} pulse={errorPulse} className="sm:col-span-2">
                  <label className="block text-xs text-[#b4b4b4] mb-1">Nombre del artículo *</label>
                  <input
                    type="text"
                    {...register('name')}
                    aria-invalid={Boolean(errors.name)}
                    placeholder={
                      itemKind === 'COMPONENT'
                        ? 'Ej. AMD Ryzen 5 7600X AM5'
                        : 'Ej. Monitor LG UltraGear 27" IPS 165Hz'
                    }
                    className={`${inputBaseClass} ${getInputBorderClass(Boolean(errors.name))}`}
                  />
                  <FieldError message={errors.name?.message} />
                </BongContainer>

                <BongContainer hasError={Boolean(errors.brand)} pulse={errorPulse}>
                  <BuilderStyleSelect
                    label="Marca *"
                    placeholder="Seleccionar marca..."
                    value={currentBrand}
                    options={brandSelectOptions}
                    hasError={Boolean(errors.brand)}
                    savedHint={brandSavedHint}
                    searchable
                    searchPlaceholder="Buscar marca..."
                    allowClear
                    allowOther
                    otherLabel="Otros (escribir nueva marca)"
                    otherPlaceholder="Escribí la marca y tocá Enter..."
                    sheetId="admin-brand-sheet"
                    sheetSubtitle={`${brandSelectOptions.length} marcas`}
                    onSelect={(brand) =>
                      setValue('brand', brand, { shouldValidate: true, shouldDirty: true })
                    }
                    onSaveOther={commitCustomBrand}
                    onClear={() =>
                      setValue('brand', '', { shouldValidate: false, shouldDirty: true })
                    }
                  />
                  <FieldError message={errors.brand?.message} />
                </BongContainer>

                <div>
                  <label className="block text-xs text-[#b4b4b4] mb-1">
                    SKU / Código <span className="text-[#737373]">(opcional)</span>
                  </label>
                  <input
                    type="text"
                    {...register('sku')}
                    placeholder="Se genera automático si queda vacío"
                    className={`${inputBaseClass} font-mono ${getInputBorderClass(false)}`}
                  />
                </div>

                <div>
                  {itemKind === 'COMPONENT' ? (
                    <BuilderStyleSelect
                      label="Categoría de Componente *"
                      placeholder="Seleccionar categoría..."
                      value={selectedCategory === 'PERIPHERAL' ? 'CPU' : selectedCategory}
                      options={componentCategoryOptions}
                      allowOther={false}
                      sheetId="admin-component-category-sheet"
                      sheetSubtitle={`${componentCategoryOptions.length} categorías`}
                      onSelect={(next) => handleCategoryChange(next as ComponentAdminCategory)}
                    />
                  ) : (
                    <BuilderStyleSelect
                      label="Tipo de Periférico *"
                      placeholder="Seleccionar tipo..."
                      value={selectedPeripheralSub}
                      options={peripheralCategoryOptions}
                      allowOther={false}
                      sheetId="admin-peripheral-category-sheet"
                      sheetSubtitle={`${peripheralCategoryOptions.length} tipos`}
                      onSelect={(next) =>
                        setValue('peripheralCategory', next as PeripheralSubcategory, {
                          shouldDirty: true,
                        })
                      }
                    />
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <BongContainer hasError={Boolean(errors.priceUsd)} pulse={errorPulse}>
                    <label className="block text-xs text-[#b4b4b4] mb-1">Precio USD *</label>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.01"
                      min="0"
                      placeholder="Ej. 249.99"
                      {...register('priceUsd')}
                      aria-invalid={Boolean(errors.priceUsd)}
                      className={`w-full rounded-xl border bg-[#111] px-3 py-2.5 font-mono text-xs text-[#fafafa] focus:outline-none transition-colors ${getInputBorderClass(Boolean(errors.priceUsd))}`}
                    />
                    <FieldError message={errors.priceUsd?.message} />
                  </BongContainer>

                  <BongContainer hasError={Boolean(errors.stock)} pulse={errorPulse}>
                    <label className="block text-xs text-[#b4b4b4] mb-1">
                      Stock <span className="text-[#737373]">(opcional)</span>
                    </label>
                    <input
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="0"
                      placeholder="Ej. 10"
                      {...register('stock')}
                      aria-invalid={Boolean(errors.stock)}
                      className={`w-full rounded-xl border bg-[#111] px-3 py-2.5 font-mono text-xs text-[#fafafa] focus:outline-none transition-colors ${getInputBorderClass(Boolean(errors.stock))}`}
                    />
                    <FieldError message={errors.stock?.message} />
                  </BongContainer>
                </div>
              </div>
            </section>

            {/* Specs Dinámicas */}
            <section className="relative z-10 rounded-2xl border border-[#2a2a2a] bg-[#161616]/85 backdrop-blur-md p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xs font-mono uppercase tracking-wider text-lime-300">
                  {itemKind === 'PERIPHERAL'
                    ? `2. Detalles del Periférico (${selectedPeripheralSub})`
                    : `2. Especificaciones Técnicas (${effectiveSpecCategory})`}
                </h2>

                <button
                  type="button"
                  disabled={isSuggestingSpecs || busy}
                  onClick={() => void handleSuggestSpecsWithAi()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-lime-300/35 bg-lime-300/10 px-3 py-1.5 text-xs font-semibold text-lime-200 transition-all hover:border-lime-300/60 hover:bg-lime-300/20 disabled:opacity-45 cursor-pointer"
                >
                  {isSuggestingSpecs ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : (
                    <Sparkles size={14} />
                  )}
                  {isSuggestingSpecs ? 'Buscando datos...' : 'Completar con IA'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {specFields.map((field) => {
                  const val = currentSpecs[field.key];
                  const specErrorsMap = errors.specs as Record<string, { message?: string }> | undefined;
                  const specErr = specErrorsMap?.[field.key]?.message;

                  if (field.kind === 'boolean') {
                    return (
                      <label
                        key={field.key}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#262626] bg-[#111] px-3.5 py-2.5 text-xs text-[#d4d4d4] cursor-pointer"
                      >
                        <span>{field.label}</span>
                        <input
                          type="checkbox"
                          checked={Boolean(val)}
                          onChange={(e) => updateSpecField(field.key, e.target.checked)}
                          className="h-4 w-4 accent-[#c5e964] cursor-pointer"
                        />
                      </label>
                    );
                  }

                  if (field.kind === 'multiselect' && field.options) {
                    const selectedValues = Array.isArray(val) ? (val as string[]) : [];
                    return (
                      <BongContainer
                        key={field.key}
                        hasError={Boolean(specErr)}
                        pulse={errorPulse}
                        className="sm:col-span-2 space-y-1.5"
                      >
                        <span className="block text-xs text-[#b4b4b4]">{field.label}</span>
                        <div
                          className={`flex flex-wrap gap-2 rounded-xl border p-2.5 bg-[#111]/60 transition-colors ${
                            specErr ? 'border-red-400/75 ring-1 ring-red-400/25' : 'border-[#242424]'
                          }`}
                        >
                          {field.options.map((opt) => {
                            const active = selectedValues.includes(opt);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => toggleMultiOption(field.key, opt)}
                                className={`rounded-lg border px-2.5 py-1 text-[11px] font-mono cursor-pointer transition-colors ${
                                  active
                                    ? 'border-lime-300/50 bg-lime-300/15 text-lime-200'
                                    : 'border-[#2e2e2e] bg-[#111] text-[#898989] hover:text-white'
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                        <FieldError message={specErr} />
                      </BongContainer>
                    );
                  }

                  if (field.kind === 'select' && field.options) {
                    return (
                      <BongContainer key={field.key} hasError={Boolean(specErr)} pulse={errorPulse}>
                        <label className="block text-xs text-[#b4b4b4] mb-1">{field.label}</label>
                        <select
                          value={val === undefined || val === null ? '' : String(val)}
                          aria-invalid={Boolean(specErr)}
                          onChange={(e) => updateSpecField(field.key, e.target.value)}
                          className={`w-full rounded-xl border bg-[#111] px-3.5 py-2.5 text-xs text-[#fafafa] focus:outline-none cursor-pointer transition-colors ${getInputBorderClass(Boolean(specErr))}`}
                        >
                          <option value="">Seleccionar...</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                        <FieldError message={specErr} />
                      </BongContainer>
                    );
                  }

                  if (field.kind === 'textarea') {
                    return (
                      <BongContainer
                        key={field.key}
                        hasError={Boolean(specErr)}
                        pulse={errorPulse}
                        className="sm:col-span-2"
                      >
                        <label className="block text-xs text-[#b4b4b4] mb-1.5">{field.label}</label>
                        <AutoGrowTextarea
                          value={val === undefined || val === null ? '' : String(val)}
                          onChange={(nextVal) => updateSpecField(field.key, nextVal)}
                          placeholder={field.placeholder}
                          hasError={Boolean(specErr)}
                          borderClass={getInputBorderClass(Boolean(specErr))}
                        />
                        <FieldError message={specErr} />
                      </BongContainer>
                    );
                  }

                  return (
                    <BongContainer key={field.key} hasError={Boolean(specErr)} pulse={errorPulse}>
                      <label className="block text-xs text-[#b4b4b4] mb-1">{field.label}</label>
                      <input
                        type={field.kind === 'number' ? 'number' : 'text'}
                        value={val === undefined || val === null ? '' : String(val)}
                        aria-invalid={Boolean(specErr)}
                        onChange={(e) => updateSpecField(field.key, e.target.value)}
                        placeholder={field.placeholder}
                        className={`w-full rounded-xl border bg-[#111] px-3.5 py-2.5 font-mono text-xs text-[#fafafa] focus:outline-none transition-colors ${getInputBorderClass(Boolean(specErr))}`}
                      />
                      <FieldError message={specErr} />
                    </BongContainer>
                  );
                })}
              </div>

              {/* Ficha técnica detallada tipo Mercado Libre (rellenable por IA y editable) */}
              <div className="pt-4 border-t border-[#262626] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#fafafa]">
                      Ficha detallada del producto
                    </h3>
                    <p className="text-[11px] text-[#89958a]">
                      Se muestra en la página del producto. Podés llenarla con IA o escribirla a mano.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={addDetailedSpecRow}
                    disabled={detailedSpecs.length >= 24}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#333] bg-[#1c1c1c] px-2.5 py-1.5 text-[11px] font-medium text-[#d4ddd0] hover:border-lime-300/40 hover:text-white disabled:opacity-40 cursor-pointer"
                  >
                    <Plus size={12} />
                    Agregar dato
                  </button>
                </div>

                {detailedSpecs.length > 0 && (
                  <div className="space-y-2">
                    {detailedSpecs.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => updateDetailedSpecRow(idx, 'label', e.target.value)}
                          placeholder="Ej. Tamaño de pantalla"
                          className="sm:col-span-5 rounded-xl border border-[#2a2a2a] bg-[#111] px-3 py-2 text-xs text-[#fafafa] placeholder:text-[#667064] focus:border-lime-300/60 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={row.value}
                          onChange={(e) => updateDetailedSpecRow(idx, 'value', e.target.value)}
                          placeholder="Ej. 27 pulgadas"
                          className="sm:col-span-6 rounded-xl border border-[#2a2a2a] bg-[#111] px-3 py-2 text-xs text-[#fafafa] placeholder:text-[#667064] focus:border-lime-300/60 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeDetailedSpecRow(idx)}
                          title="Quitar fila"
                          aria-label="Quitar fila"
                          className="sm:col-span-1 flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#181818] text-[#89958a] hover:border-red-400/35 hover:text-red-300 transition-colors cursor-pointer justify-self-end"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Columna Derecha: Galería WebP + Guardar */}
          <div className="lg:col-span-5 space-y-6">
            <section className="rounded-2xl border border-[#2a2a2a] bg-[#161616]/85 backdrop-blur-md p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs font-mono uppercase tracking-wider text-lime-300">
                    3. Fotos del producto
                  </h2>
                  <p className="text-[11px] text-[#9aa694] mt-0.5">
                    Podés subir entre {limits.min} y {limits.max} fotos.
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 font-mono text-[11px] font-semibold ${
                    countCheck.valid
                      ? 'border-lime-300/35 bg-lime-300/10 text-lime-200'
                      : 'border-amber-400/35 bg-amber-400/10 text-amber-300'
                  }`}
                >
                  {gallery.length} / {limits.max}
                </span>
              </div>

              {/* Drop / Upload Button con bong inline */}
              <BongContainer hasError={Boolean(galleryErrorMsg)} pulse={errorPulse}>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={busy || gallery.length >= limits.max}
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full rounded-2xl border border-dashed bg-[#111]/90 p-5 text-center transition-colors disabled:opacity-45 cursor-pointer ${
                    galleryErrorMsg
                      ? 'border-red-400/75 ring-1 ring-red-400/25 hover:border-red-400'
                      : 'border-[#3a4236] hover:border-lime-300/50 hover:bg-lime-300/[0.04]'
                  }`}
                >
                  <div
                    className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl border ${
                      galleryErrorMsg
                        ? 'border-red-400/35 bg-red-500/10 text-red-300'
                        : 'border-lime-300/25 bg-lime-300/10 text-lime-300'
                    }`}
                  >
                    {isConverting ? <ImagePlus size={18} className="animate-pulse" /> : <Upload size={18} />}
                  </div>
                  <p className="text-xs font-medium text-[#fafafa]">
                    {isConverting
                      ? 'Preparando fotos...'
                      : gallery.length >= limits.max
                        ? `Ya llegaste al límite (${limits.max} fotos)`
                        : 'Subir fotos'}
                  </p>
                  <p className="mt-1 text-[11px] text-[#7f8a7d]">
                    Elegí fotos desde tu compu o celular
                  </p>
                </button>
                <FieldError message={galleryErrorMsg} />
              </BongContainer>

              {/* Agregar por URL */}
              <BongContainer hasError={Boolean(urlError)} pulse={errorPulse}>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <LinkIcon size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#737373]" />
                    <input
                      type="text"
                      value={urlDraft}
                      onChange={(e) => {
                        setUrlDraft(e.target.value);
                        if (urlError) setUrlError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      disabled={gallery.length >= limits.max}
                      placeholder="O pegá el enlace de una foto..."
                      className={`w-full rounded-xl border bg-[#111] pl-8 pr-3 py-2 text-xs text-[#fafafa] focus:outline-none disabled:opacity-45 transition-colors ${getInputBorderClass(Boolean(urlError))}`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={gallery.length >= limits.max || !urlDraft.trim()}
                    onClick={handleAddImageUrl}
                    className="inline-flex items-center gap-1 rounded-xl border border-[#333] bg-[#222] px-3 py-2 text-xs font-medium text-[#e5eee1] hover:border-lime-300/40 disabled:opacity-40 cursor-pointer"
                  >
                    <Plus size={13} />
                    Añadir
                  </button>
                </div>
                <FieldError message={urlError ?? undefined} />
              </BongContainer>

              {/* Previews */}
              {gallery.length > 0 && (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  {gallery.map((entry, idx) => (
                    <div
                      key={entry.id}
                      className={`group relative rounded-xl border overflow-hidden bg-[#111] ${
                        idx === 0 ? 'border-lime-300/50' : 'border-[#2a2a2a]'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full flex items-center justify-center p-2">
                        <img
                          src={entry.previewUrl}
                          alt={`Imagen ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-1 border-t border-[#222] bg-[#151515] px-2.5 py-1.5 text-[10px]">
                        <span className="font-mono text-lime-200 truncate">
                          {idx === 0 ? '★ Portada' : `Foto #${idx + 1}`}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleMakePrimary(entry.id)}
                              title="Usar como portada"
                              className="rounded p-1 text-[#9aa694] hover:bg-white/10 hover:text-lime-300 cursor-pointer"
                            >
                              <Star size={11} />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(entry.id)}
                            title="Quitar imagen"
                            className="rounded p-1 text-red-400 hover:bg-red-500/15 cursor-pointer"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Acción Final */}
            <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616]/90 p-5 flex flex-col gap-3">
              {serverError && <FieldError message={serverError} />}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-[#c5e964] px-5 py-3 text-xs font-bold text-[#17200b] hover:bg-[#d8f685] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                {isUploading
                  ? 'Subiendo fotos...'
                  : isSubmitting
                    ? 'Guardando...'
                    : isEditing
                      ? 'Guardar cambios'
                      : 'Crear artículo en catálogo'}
              </button>
              <button
                type="button"
                disabled={isUploading || isSubmitting}
                onClick={handleRequestExit}
                className="w-full rounded-xl border border-[#333] bg-[#202020] px-4 py-2.5 text-xs font-medium text-[#d4d4d4] hover:bg-[#2a2a2a] cursor-pointer disabled:opacity-45"
              >
                Cancelar y volver
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Confirmación al salir con cambios o proceso de IA en curso */}
      {showLeaveConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="leave-editor-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#2e2e2e] bg-[#161616] p-6 space-y-4 shadow-2xl">
            <div className="space-y-1.5">
              <h3 id="leave-editor-title" className="text-base font-semibold text-[#fafafa]">
                {isSuggestingSpecs
                  ? 'La IA todavía está trabajando'
                  : 'Tenés cambios sin guardar'}
              </h3>
              <p className="text-xs text-[#a8b3a6] leading-relaxed">
                {isSuggestingSpecs
                  ? 'Si salís ahora, podés guardar el borrador y los datos que termine la IA te van a esperar al volver.'
                  : 'Podés guardar tu progreso como borrador para seguir después, o descartarlo y salir.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  clearArticleDraft(article?.id);
                  setShowLeaveConfirm(false);
                  onCancel();
                }}
                className="px-3.5 py-2 rounded-xl border border-red-500/30 bg-red-950/20 text-xs font-medium text-red-300 hover:bg-red-950/40 cursor-pointer"
              >
                Descartar y salir
              </button>
              <button
                type="button"
                onClick={() => {
                  const snap = getValues();
                  saveArticleDraft(article?.id, snap, snap.images ?? []);
                  setShowLeaveConfirm(false);
                  onCancel();
                }}
                className="px-3.5 py-2 rounded-xl border border-[#333] bg-[#222] text-xs font-medium text-[#e5eee1] hover:border-lime-300/40 cursor-pointer"
              >
                Guardar borrador y salir
              </button>
              <button
                type="button"
                onClick={() => setShowLeaveConfirm(false)}
                className="px-4 py-2 rounded-xl bg-[#c5e964] hover:bg-[#d8f685] text-xs font-bold text-[#17200b] cursor-pointer"
              >
                Seguir editando
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
