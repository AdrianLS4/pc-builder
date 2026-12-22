/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ActivePage,
  AiBuildEvaluation,
  BuildConfiguration,
  ComponentCategory,
  ComponentItem,
} from './types/pcBuilder';
import { COMPONENTS_CATALOG, PRESET_BUILDS } from './data/componentsData';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { HomePage } from './components/pages/HomePage';
import { StoreHomePage } from './components/pages/StoreHomePage';
import { ProductDetailPage } from './components/pages/ProductDetailPage';
import { HowItWorksPage } from './components/pages/HowItWorksPage';
import { BuilderPage } from './components/pages/BuilderPage';
import { GuidePage } from './components/pages/GuidePage';
import { ContactPage } from './components/pages/ContactPage';
import { LoginPage } from './components/pages/LoginPage';
import { AdminArticlesPage } from './components/pages/AdminArticlesPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { LegalPage } from './components/pages/LegalPage';
import { CookieConsentBanner } from './components/common/CookieConsentBanner';
import { WizardPage, wizardStorage } from './components/wizard';
import { useAuth } from './context/AuthContext';
import { useLoadingOverlay } from './context/LoadingOverlayContext';
import { soundEffects } from './utils/soundEffects';
import { recentBuildsStorage } from './utils/recentBuildsStorage';
import {
  CookieConsentPreferences,
  loadCookieConsent,
  saveCookieConsent,
} from './utils/cookieConsentStorage';
import { hardwareApiClient } from './services/hardwareApi';
import {
  DEFAULT_SITE_SETTINGS,
  PublicSiteSettings,
  fetchPublicSiteSettings,
} from './services/siteSettingsApi';
import {
  StoreProduct,
  fetchStoreCatalog,
  mapComponentItemToStoreProduct,
} from './services/storeCatalogApi';
import { setActiveSellerWhatsappNumber } from './utils/whatsappShare';

const getInitialPage = (): ActivePage => {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search.toLowerCase();

  // Si la ruta es un link compartido (/list/...) o /summary, ir directo a la vista de resumen
  if (
    path.startsWith('/list/') ||
    hash.includes('/list/') ||
    search.includes('list=') ||
    path === '/summary' ||
    path === '/resumen' ||
    hash.includes('summary') ||
    hash.includes('resumen')
  ) {
    return 'summary';
  }

  // Si la ruta es el armador (/builder)
  if (
    path === '/builder' ||
    path === '/armador' ||
    hash.includes('builder') ||
    hash.includes('armador')
  ) {
    return 'builder';
  }
  if (
    path === '/wizard' ||
    path === '/asistente' ||
    hash.includes('wizard') ||
    hash.includes('asistente')
  ) {
    return 'wizard';
  }
  if (
    path === '/guia' ||
    path === '/guide' ||
    path === '/guia-de-ensamble' ||
    hash.includes('guide') ||
    hash.includes('guia')
  ) {
    return 'guide';
  }
  if (path === '/how-it-works' || path === '/como-funciona' || hash.includes('how-it-works')) {
    return 'how-it-works';
  }
  if (path === '/contact' || path === '/contacto' || hash.includes('contact')) {
    return 'contact';
  }
  if (
    path === '/privacidad' ||
    path === '/privacy' ||
    path === '/politica-de-privacidad' ||
    hash.includes('privacidad') ||
    hash.includes('privacy')
  ) {
    return 'privacy';
  }
  if (
    path === '/terminos' ||
    path === '/terms' ||
    path === '/terminos-y-condiciones' ||
    hash.includes('terminos') ||
    hash.includes('terms')
  ) {
    return 'terms';
  }
  if (
    path === '/cookies' ||
    path === '/politica-de-cookies' ||
    hash.includes('cookies')
  ) {
    return 'cookies';
  }
  if (path === '/login' || hash.includes('login')) {
    return 'login';
  }
  if (path === '/admin' || hash.includes('admin') || path === '/articulos') {
    return 'admin';
  }
  if (path === '/settings' || path === '/configuracion' || hash.includes('settings')) {
    return 'settings';
  }
  if (path.startsWith('/producto/')) {
    return 'product';
  }
  if (path === '/pc-builder' || path === '/armador-home') {
    return 'home';
  }
  return 'store';
};

const getInitialProductId = (): string | null => {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/^\/producto\/([^/]+)/i);
  return match ? decodeURIComponent(match[1]) : null;
};

const pageToPath: Record<ActivePage, string> = {
  store: '/',
  product: '/producto',
  home: '/pc-builder',
  wizard: '/wizard',
  builder: '/builder',
  guide: '/guia',
  summary: '/summary',
  'how-it-works': '/how-it-works',
  contact: '/contact',
  privacy: '/privacidad',
  terms: '/terminos',
  cookies: '/cookies',
  login: '/login',
  admin: '/admin',
  settings: '/settings',
};

export default function App() {
  const { user } = useAuth();
  const { playTransitionLoader, runWithLoader } = useLoadingOverlay();
  const [activePage, setActivePage] = useState<ActivePage>(getInitialPage);
  const [contactOrigin, setContactOrigin] = useState<'store' | 'builder'>('store');
  const [catalog, setCatalog] = useState<ComponentItem[]>(COMPONENTS_CATALOG);
  const [storeProducts, setStoreProducts] = useState<StoreProduct[]>(() =>
    COMPONENTS_CATALOG.map(mapComponentItemToStoreProduct),
  );
  const [selectedProductId, setSelectedProductId] = useState<string | null>(getInitialProductId);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [sharedAiEvaluation, setSharedAiEvaluation] = useState<AiBuildEvaluation | null>(null);
  const [sharedCode, setSharedCode] = useState<string | null>(null);
  const [buildName, setBuildName] = useState<string>('Mi Ensamble Personalizado');
  const [includeAssemblyService, setIncludeAssemblyService] = useState<boolean>(false);
  const [targetBudgetUsd, setTargetBudgetUsd] = useState<number | null>(null);
  const [summaryOrigin, setSummaryOrigin] = useState<'wizard' | 'builder'>('builder');
  const [cookieConsent, setCookieConsent] = useState<CookieConsentPreferences | null>(() =>
    loadCookieConsent(),
  );
  const [isCookieBannerOpen, setIsCookieBannerOpen] = useState<boolean>(
    () => loadCookieConsent() === null,
  );
  const [siteSettings, setSiteSettings] = useState<PublicSiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;
    fetchPublicSiteSettings().then((settings) => {
      if (!active) return;
      setSiteSettings(settings);
      setActiveSellerWhatsappNumber(settings.whatsappPhone);
    });
    return () => {
      active = false;
    };
  }, []);

  const refreshCatalog = async () => {
    setCatalogLoading(true);
    try {
      const [remoteCatalog, remoteStore] = await Promise.all([
        hardwareApiClient.fetchCatalog(),
        fetchStoreCatalog(COMPONENTS_CATALOG),
      ]);
      setCatalog(remoteCatalog);
      setStoreProducts(remoteStore);
      setCatalogError(null);
    } catch (error) {
      setCatalogError(error instanceof Error ? error.message : 'No se pudo cargar el catálogo.');
    } finally {
      setCatalogLoading(false);
    }
  };

  // Inicializar vacío para que el usuario elija sus piezas desde cero
  const initialBuild: BuildConfiguration = {
    cpu: null,
    motherboard: null,
    gpu: null,
    ram: null,
    storage: null,
    cooler: null,
    psu: null,
    case: null,
  };

  const [build, setBuild] = useState<BuildConfiguration>(initialBuild);

  useEffect(() => {
    let active = true;

    const handlePopState = () => {
      setActivePage(getInitialPage());
      setSelectedProductId(getInitialProductId());
    };
    window.addEventListener('popstate', handlePopState);

    void runWithLoader(
      async () => {
        const [remoteCatalog, remoteStore] = await Promise.all([
          hardwareApiClient.fetchCatalog().catch((error) => {
            if (active) {
              setCatalogError(
                error instanceof Error ? error.message : 'No se pudo cargar el catálogo.',
              );
            }
            return null;
          }),
          fetchStoreCatalog(COMPONENTS_CATALOG),
        ]);

        if (active) {
          if (remoteCatalog) {
            setCatalog(remoteCatalog);
            setCatalogError(null);
          }
          setStoreProducts(remoteStore);
          setCatalogLoading(false);
        }
      },
      {
        label: 'Cargando catálogo de productos...',
        minDurationMs: 1100,
      },
    );

    // Detectar si el usuario entra a través de un enlace de ensamble compartido
    const path = window.location.pathname;
    const hash = window.location.hash;
    const search = window.location.search;

    const listMatch =
      path.match(/^\/list\/([A-Za-z0-9_-]+)/) ||
      hash.match(/#\/?list\/([A-Za-z0-9_-]+)/) ||
      search.match(/[?&]list=([A-Za-z0-9_-]+)/);

    const urlCode = listMatch?.[1];
    if (urlCode) {
      setActivePage('summary');
      setSharedCode(urlCode);
      hardwareApiClient
        .fetchSharedBuild(urlCode)
        .then((remoteData) => {
          if (active) {
            setBuild(remoteData.build);
            setSharedCode(urlCode);
            setSharedAiEvaluation(remoteData.aiEvaluation ?? null);
            setTargetBudgetUsd(
              typeof remoteData.targetBudgetUsd === 'number' ? remoteData.targetBudgetUsd : null,
            );
            if (remoteData.name) {
              setBuildName(remoteData.name);
            }
            if (typeof remoteData.includeAssemblyService === 'boolean') {
              setIncludeAssemblyService(remoteData.includeAssemblyService);
            }
            setActivePage('summary');
          }
        })
        .catch(() => {
          // Si el código no existe o falla la red, se mantiene en summary
        });
    } else {
      // Recuperar borrador si el usuario recarga la página sin perder su ensamble
      const draft = recentBuildsStorage.getDraft();
      if (draft && active) {
        setBuild(draft.build);
        setBuildName(draft.buildName);
        setIncludeAssemblyService(draft.includeAssemblyService);
        setTargetBudgetUsd(
          typeof draft.targetBudgetUsd === 'number' ? draft.targetBudgetUsd : null,
        );
        if (draft.sharedCode) setSharedCode(draft.sharedCode);
        if (draft.sharedAiEvaluation) setSharedAiEvaluation(draft.sharedAiEvaluation);
        if (draft.summaryOrigin) setSummaryOrigin(draft.summaryOrigin);
      }
    }

    return () => {
      active = false;
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Guardar automáticamente el borrador activo para tolerar recargas de página
  useEffect(() => {
    if (cookieConsent && !cookieConsent.preferences) return;
    recentBuildsStorage.saveDraft({
      build,
      buildName,
      includeAssemblyService,
      sharedCode,
      sharedAiEvaluation,
      targetBudgetUsd,
      summaryOrigin,
    });
  }, [build, buildName, includeAssemblyService, sharedCode, sharedAiEvaluation, targetBudgetUsd, summaryOrigin, cookieConsent]);

  // Navegación con sincronización de URL en el navegador
  const applyNavigation = (page: ActivePage, overrideShareCode?: string | null) => {
    setActivePage(page);
    if (page === 'builder') {
      setSummaryOrigin('builder');
    }
    const effectiveCode =
      overrideShareCode !== undefined ? overrideShareCode : sharedCode;
    let targetPath = pageToPath[page] || '/';
    if (page === 'summary' && effectiveCode) {
      targetPath = `/list/${effectiveCode}`;
    }
    if (
      typeof window !== 'undefined' &&
      window.location.pathname !== targetPath
    ) {
      window.history.pushState({ page }, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (page: ActivePage, overrideShareCode?: string | null) => {
    if (page === 'contact') {
      const fromStore = activePage === 'store' || activePage === 'product';
      setContactOrigin(fromStore ? 'store' : 'builder');
    }

    const isEnteringBuilderFromStore =
      (activePage === 'store' || activePage === 'product') &&
      (page === 'home' || page === 'builder');
    const isEnteringWizard = activePage !== 'wizard' && page === 'wizard';

    if (isEnteringBuilderFromStore || isEnteringWizard) {
      void playTransitionLoader({
        label: isEnteringWizard
          ? 'Preparando el asistente guiado...'
          : 'Preparando el Armador PC...',
        durationMs: 1250,
        onReady: () => applyNavigation(page, overrideShareCode),
      });
      return;
    }

    applyNavigation(page, overrideShareCode);
  };

  const handleSelectComponent = (
    component: ComponentItem,
    options?: { preserveShare?: boolean },
  ) => {
    if (!options?.preserveShare) {
      setSharedAiEvaluation(null);
      setSharedCode(null);
    }
    setBuild((prev) => ({
      ...prev,
      [component.category]: component,
    }));
  };

  const handleRemoveComponent = (
    category: ComponentCategory,
    options?: { preserveShare?: boolean },
  ) => {
    if (!options?.preserveShare) {
      setSharedAiEvaluation(null);
      setSharedCode(null);
    }
    setBuild((prev) => ({
      ...prev,
      [category]: null,
    }));
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = PRESET_BUILDS.find((p) => p.id === presetId);
    if (!preset) return;

    const newBuild: BuildConfiguration = {
      cpu: null,
      motherboard: null,
      gpu: null,
      ram: null,
      storage: null,
      cooler: null,
      psu: null,
      case: null,
    };

    (Object.keys(preset.parts) as ComponentCategory[]).forEach((cat) => {
      const partId = preset.parts[cat];
      const found = COMPONENTS_CATALOG.find((c) => c.id === partId);
      if (found) newBuild[cat] = found;
    });

    setTargetBudgetUsd(null);
    setBuild(newBuild);
  };

  const handleClearBuild = () => {
    setSharedCode(null);
    setSharedAiEvaluation(null);
    setTargetBudgetUsd(null);
    setSummaryOrigin('builder');
    setBuildName('Mi Ensamble Personalizado');
    setIncludeAssemblyService(false);
    setBuild({
      cpu: null,
      motherboard: null,
      gpu: null,
      ram: null,
      storage: null,
      cooler: null,
      psu: null,
      case: null,
    });
    recentBuildsStorage.clearDraft();
  };

  const handleLoadSharedBuildByCode = async (code: string) => {
    try {
      const remoteData = await hardwareApiClient.fetchSharedBuild(code);
      setBuild(remoteData.build);
      setSharedCode(code);
      setSharedAiEvaluation(remoteData.aiEvaluation ?? null);
      setTargetBudgetUsd(
        typeof remoteData.targetBudgetUsd === 'number' ? remoteData.targetBudgetUsd : null,
      );
      if (remoteData.name) setBuildName(remoteData.name);
      if (typeof remoteData.includeAssemblyService === 'boolean') {
        setIncludeAssemblyService(remoteData.includeAssemblyService);
      }
      setActivePage('summary');
      if (typeof window !== 'undefined') {
        window.history.pushState({ page: 'summary' }, '', `/list/${code}`);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {}
  };

  const handleEditCategory = (category: ComponentCategory) => {
    setActivePage('builder');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenStoreProduct = (product: StoreProduct) => {
    setSelectedProductId(product.id);
    setActivePage('product');
    if (typeof window !== 'undefined') {
      window.history.pushState(
        { page: 'product', productId: product.id },
        '',
        `/producto/${encodeURIComponent(product.id)}`,
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeStoreProduct =
    storeProducts.find((p) => p.id === selectedProductId) ?? storeProducts[0] ?? null;

  const isLightSurface =
    activePage === 'store' ||
    activePage === 'product' ||
    (activePage === 'contact' && contactOrigin === 'store');

  return (
    <div
      className={`min-h-screen flex flex-col font-sans selection:bg-[#3ecf8e]/30 selection:text-[#3ecf8e] ${
        isLightSurface
          ? 'bg-white text-[#111111]'
          : 'bg-transparent text-[#fafafa]'
      }`}
    >
      {/* Navegación de Mundo IRE */}
      <Navbar
        activePage={activePage}
        isLightSurface={isLightSurface}
        onNavigate={handleNavigate}
        build={build}
      />

      {/* Main Page Content */}
      <main className="flex-1">
        {activePage === 'store' && (
          <StoreHomePage
            products={storeProducts}
            onOpenProduct={handleOpenStoreProduct}
            onNavigate={handleNavigate}
          />
        )}

        {activePage === 'product' && activeStoreProduct && (
          <ProductDetailPage
            product={activeStoreProduct}
            allProducts={storeProducts}
            onBack={() => handleNavigate('store')}
            onSelectProduct={handleOpenStoreProduct}
          />
        )}

        {activePage === 'home' && (
          <HomePage
            onNavigate={handleNavigate}
            build={build}
            onLoadPreset={handleLoadPreset}
          />
        )}

        {activePage === 'wizard' && (
          <WizardPage
            catalog={catalog}
            onNavigate={handleNavigate}
            onApplyBuild={(selectedBuild, newName, assembly, targetPage, budgetMaxUsd) => {
              setBuild(selectedBuild);
              setBuildName(newName);
              setIncludeAssemblyService(assembly);
              setTargetBudgetUsd(budgetMaxUsd);
              setSharedCode(null);
              setSharedAiEvaluation(null);
              setSummaryOrigin(targetPage === 'summary' ? 'wizard' : 'builder');
              handleNavigate(targetPage, null);
            }}
          />
        )}

        {activePage === 'guide' && (
          <GuidePage build={build} onNavigate={handleNavigate} />
        )}

        {activePage === 'how-it-works' && (
          <HowItWorksPage onNavigate={handleNavigate} />
        )}

        {(activePage === 'builder' || activePage === 'summary') && (
          <BuilderPage
            build={build}
            catalog={catalog}
            catalogError={catalogError}
            catalogLoading={catalogLoading}
            onRetryCatalog={refreshCatalog}
            persistedAiEvaluation={sharedAiEvaluation}
            persistedShareCode={sharedCode}
            buildName={buildName}
            onUpdateBuildName={setBuildName}
            includeAssemblyService={includeAssemblyService}
            onUpdateIncludeAssemblyService={setIncludeAssemblyService}
            targetBudgetUsd={targetBudgetUsd}
            onPersistSharedBuild={(code, aiEval, name, assembly, overrideBuild) => {
              setSharedCode(code);
              setSharedAiEvaluation(aiEval ?? null);
              if (name) setBuildName(name);
              if (typeof assembly === 'boolean') setIncludeAssemblyService(assembly);

              const targetBuild = overrideBuild ?? build;
              const effectiveAssembly = typeof assembly === 'boolean' ? assembly : includeAssemblyService;
              const subtotal = Object.values(targetBuild).reduce((acc, c) => acc + (c?.priceUSD ?? 0), 0);
              const total = subtotal + (effectiveAssembly ? 10 : 0);
              const count = Object.values(targetBuild).filter(Boolean).length;

              recentBuildsStorage.recordBuild({
                shareCode: code,
                name: name || buildName,
                totalPriceUsd: total,
                itemCount: count,
              });
            }}
            onUpdateAiEvaluation={setSharedAiEvaluation}
            onLoadSharedBuild={handleLoadSharedBuildByCode}
            onSelectComponent={handleSelectComponent}
            onRemoveComponent={handleRemoveComponent}
            onLoadPreset={handleLoadPreset}
            onClearBuild={handleClearBuild}
            onNavigate={handleNavigate}
            initialStep={activePage === 'summary' ? 'summary' : 'select'}
            onBackToWizard={
              summaryOrigin === 'wizard' && wizardStorage.hasFinishedSession()
                ? () => handleNavigate('wizard')
                : undefined
            }
          />
        )}

        {activePage === 'contact' && (
          <ContactPage
            onNavigate={handleNavigate}
            build={build}
            context={contactOrigin}
            contactEmail={siteSettings.contactEmail}
          />
        )}

        {(activePage === 'privacy' || activePage === 'terms' || activePage === 'cookies') && (
          <LegalPage
            section={activePage}
            contactEmail={siteSettings.contactEmail}
            onNavigate={handleNavigate}
            onOpenCookieSettings={() => setIsCookieBannerOpen(true)}
          />
        )}

        {activePage === 'login' && (
          <LoginPage
            onSuccess={() => handleNavigate('admin')}
            onCancel={() => handleNavigate('home')}
          />
        )}

        {activePage === 'admin' && (
          user ? (
            <AdminArticlesPage
              catalog={catalog}
              onRefreshCatalog={refreshCatalog}
            />
          ) : (
            <LoginPage
              onSuccess={() => handleNavigate('admin')}
              onCancel={() => handleNavigate('home')}
            />
          )
        )}

        {activePage === 'settings' && (
          user ? (
            <SettingsPage
              siteSettings={siteSettings}
              onSiteSettingsUpdated={(next) => {
                setSiteSettings(next);
                setActiveSellerWhatsappNumber(next.whatsappPhone);
              }}
            />
          ) : (
            <LoginPage
              onSuccess={() => handleNavigate('settings')}
              onCancel={() => handleNavigate('home')}
            />
          )
        )}
      </main>

      {/* Footer */}
      <Footer
        socialLinks={siteSettings.socialLinks}
        variant={isLightSurface ? 'store' : 'dark'}
        onNavigate={handleNavigate}
        onOpenCookieSettings={() => setIsCookieBannerOpen(true)}
      />

      <CookieConsentBanner
        isOpen={isCookieBannerOpen}
        initialConsent={cookieConsent}
        onSave={(nextConsent) => {
          saveCookieConsent(nextConsent);
          setCookieConsent(nextConsent);
          setIsCookieBannerOpen(false);
        }}
        onClose={() => setIsCookieBannerOpen(false)}
        onViewPolicy={() => {
          setIsCookieBannerOpen(false);
          handleNavigate('cookies');
        }}
      />
    </div>
  );
}
