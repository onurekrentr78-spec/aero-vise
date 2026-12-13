import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Download,
  FileCheck2,
  FileDown,
  History,
  Loader2,
  Minus,
  Pentagon,
  Play,
  Plus,
  Radar,
  Scale,
  Share2,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import {
  DEFAULT_TURBINE_ID,
  SITE_HUNTER_REGIONS,
  SUBSCRIBER_PROFILES,
  TURBINE_CATALOG,
  resolveTurbineCatalogItem,
  type SubscriberProfileId,
  type TurbineCatalogItem,
} from './analysisConfig';
import {
  createCloudSharedReport,
  decodeSharePayloadFromUrlParam,
  deleteCloudAnalysis,
  encodeSharePayloadToUrlParam,
  fetchCloudAnalyses,
  fetchCloudSharedReport,
  upsertCloudAnalysis,
  type SharedReportPayload,
} from './cloudHistory';
import {
  buildCalibratedEra5Data,
  computeEngineeringAnalysis,
  formatPaybackStatus,
  validateCoordinates,
  type Era5SiteData,
} from './windPhysics';
import {
  createSavedAnalysisRecord,
  loadSavedAnalysesFromStorage,
  persistSavedAnalysesToStorage,
  pickDefaultComparisonIds,
  prependSavedAnalysis,
  removeSavedAnalysis,
  toggleComparisonSelection,
  updateSavedAnalysisRecord,
  type SavedAnalysisRecord,
} from './analysisHistory';
import {
  buildSettingsFilename,
  parseAnalysisSettingsJson,
  serializeAnalysisSettingsJson,
  type ResultsViewMode,
} from './analysisJsonConfig';
import { LeafletWindMap, type MapSelectionMode } from './LeafletWindMap';
import { MiniTurbineGeometrySvg } from './EngineeringCharts';
import { AnalysisTabs, type AnalysisTabId } from './AnalysisTabs';
import { LiteResultsView } from './LiteResultsView';
import { AnalysisComparisonView } from './AnalysisComparisonView';
import { AnalysisLoadingScreen, ANALYSIS_LOADING_STEPS } from './AnalysisLoadingScreen';
import { SiteHunterModal, type RankedSiteCandidate } from './SiteHunterModal';
import { TapuUploadCard, EMPTY_TAPU_STATE, type TapuDocumentState } from './TapuUploadCard';
import { TermHelpButton } from './TermHelpButton';
import { computePolygonMetrics, type LatLngPoint } from './parcelGeometry';
import {
  clampHubHeightM,
  clampTurbineCount,
  DEFAULT_CUSTOM_TURBINE_CONFIG,
  GENERATOR_MOTOR_CATALOG,
  getGeneratorMotorSpec,
  resolveActiveTurbine,
  type CustomTurbineConfig,
  type GeneratorMotorTypeId,
} from './customTurbine';
import { requestAiSiteReport, type ExplainableAiReport } from '../ai/aiClient';
import { downloadAnalysisPdfReport } from './pdfReport';
import { FooterSection } from '../home/FooterSection';
import {
  DEFAULT_ELECTRICITY_PRICE_USD_MWH,
  findNearbyWindFarms,
  formatWindFarmCountry,
  formatWindFarmDisplayName,
  formatWindFarmProvince,
  isEmbeddedEpiasDismissed,
  loadEmbeddedDefaultEpiasData,
  loadGlobalWindFarms,
  loadStoredMarketProxyUrl,
  measureNearbyFarmsLive,
  recomputeMeasurementsForPrice,
  saveStoredMarketProxyUrl,
  setEmbeddedEpiasDismissed,
  type EpiasNationalResData,
  type EpiasPtfData,
  type LiveDataSourceKind,
  type LiveFarmMeasurement,
  type ManualFarmOverride,
  type ManualMarketData,
  type NearbyRadiusKm,
  type NearbyWindFarm,
} from './globalWindFarms';
import { NearbyWindFarmsPanel } from './NearbyWindFarmsPanel';

type AnalysisStage = 'setup' | 'loading' | 'results';

const DEFAULT_LAT = 39.9208;
const DEFAULT_LNG = 32.8541;

function formatShortTimestamp(iso: string, language: 'tr' | 'en'): string {
  try {
    return new Intl.DateTimeFormat(language === 'tr' ? 'tr-TR' : 'en-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 16);
  }
}

export function AnalysisPage() {
  const {
    theme,
    currency,
    fxRates,
    refreshFxRates,
    language,
    setAiContextSummary,
  } = useAppSettings();
  const { user, isAuthReady } = useFirebaseAuth();

  const defaultTurbine = resolveTurbineCatalogItem(DEFAULT_TURBINE_ID) ?? TURBINE_CATALOG[0];

  const [stage, setStage] = useState<AnalysisStage>('setup');
  const [resultsViewMode, setResultsViewMode] = useState<ResultsViewMode>('lite');
  const [activeTab, setActiveTab] = useState<AnalysisTabId>('physics');

  const jsonFileInputRef = useRef<HTMLInputElement | null>(null);
  const [jsonNotice, setJsonNotice] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Saved analysis history persisted in localStorage
  const [savedAnalyses, setSavedAnalyses] = useState<SavedAnalysisRecord[]>(() =>
    loadSavedAnalysesFromStorage()
  );
  const [activeAnalysisId, setActiveAnalysisId] = useState<string | null>(null);
  const [comparedIds, setComparedIds] = useState<string[]>(() =>
    pickDefaultComparisonIds(loadSavedAnalysesFromStorage(), null, 2)
  );

  // Setup configuration state (clean neutral starting coordinates)
  const [lat, setLat] = useState<number>(DEFAULT_LAT);
  const [lng, setLng] = useState<number>(DEFAULT_LNG);
  const [latInput, setLatInput] = useState<string>(DEFAULT_LAT.toFixed(4));
  const [lngInput, setLngInput] = useState<string>(DEFAULT_LNG.toFixed(4));
  const [coordError, setCoordError] = useState<string | null>(null);
  const [siteTitle, setSiteTitle] = useState<string>(
    language === 'tr'
      ? `Seçili Konum (${DEFAULT_LAT.toFixed(3)}°N, ${DEFAULT_LNG.toFixed(3)}°E)`
      : `Selected Location (${DEFAULT_LAT.toFixed(3)}°N, ${DEFAULT_LNG.toFixed(3)}°E)`
  );

  const [selectedTurbineId, setSelectedTurbineId] = useState<string>(defaultTurbine.id);
  const [turbineCount, setTurbineCount] = useState<number>(1);
  const [turbineCountDraft, setTurbineCountDraft] = useState<string>('1');
  const [hubHeightM, setHubHeightM] = useState<number>(defaultTurbine.defaultHubHeightM);
  const [hubHeightDraft, setHubHeightDraft] = useState<string>(
    String(defaultTurbine.defaultHubHeightM)
  );
  const [customTurbineConfig, setCustomTurbineConfig] = useState<CustomTurbineConfig>(() => ({
    ...DEFAULT_CUSTOM_TURBINE_CONFIG,
    motorTypeId: 'dfig_geared',
  }));
  const [subscriberProfileId, setSubscriberProfileId] =
    useState<SubscriberProfileId>('industry_3shift');
  const [annualConsumptionMWh, setAnnualConsumptionMWh] = useState<number>(3200);
  const [annualConsumptionDraft, setAnnualConsumptionDraft] = useState<string>('3200');
  const [zeroExportBessMode, setZeroExportBessMode] = useState<boolean>(false);
  const [manualIncentivePct, setManualIncentivePct] = useState<number>(0);
  const [manualIncentiveDraft, setManualIncentiveDraft] = useState<string>('0');

  // Map polygon area selection & Tapu ownership document state
  const [selectionMode, setSelectionMode] = useState<MapSelectionMode>('point');
  const [polygonPoints, setPolygonPoints] = useState<LatLngPoint[]>([]);
  const [tapu, setTapu] = useState<TapuDocumentState>(EMPTY_TAPU_STATE);

  // Site hunter modal state
  const [siteHunterOpen, setSiteHunterOpen] = useState<boolean>(false);
  const [hunterRegionId, setHunterRegionId] = useState<string>(SITE_HUNTER_REGIONS[0].id);
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_LAT,
    lng: DEFAULT_LNG,
  });

  // Live ERA5 meteorological state
  const [era5, setEra5] = useState<Era5SiteData>(() =>
    buildCalibratedEra5Data(DEFAULT_LAT, DEFAULT_LNG, null)
  );
  const [era5Loading, setEra5Loading] = useState<boolean>(false);

  // Loading screen progress state
  const [loadingStepIndex, setLoadingStepIndex] = useState<number>(0);
  const [loadingProgressPct, setLoadingProgressPct] = useState<number>(12);
  const launchRunIdRef = useRef<number>(0);

  // AI Explainable report state
  const [aiReport, setAiReport] = useState<ExplainableAiReport | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pdfGenerating, setPdfGenerating] = useState<boolean>(false);
  const [shareCopied, setShareCopied] = useState<boolean>(false);

  // Global operating wind farms live radar & hybrid market engine state
  const [nearbyRadiusKm, setNearbyRadiusKm] = useState<NearbyRadiusKm>(100);
  const [electricityPriceUsdMWh, setElectricityPriceUsdMWh] = useState<number>(
    DEFAULT_ELECTRICITY_PRICE_USD_MWH
  );
  const [marketProxyUrl, setMarketProxyUrl] = useState<string>(() => loadStoredMarketProxyUrl());
  const [manualMarketData, setManualMarketData] = useState<ManualMarketData | null>(null);
  const [nearbyFarms, setNearbyFarms] = useState<NearbyWindFarm[]>([]);
  const [nearbyMeasurements, setNearbyMeasurements] = useState<
    Record<string, LiveFarmMeasurement>
  >({});
  const [nearbyHasScanned, setNearbyHasScanned] = useState<boolean>(false);
  const [nearbyLoading, setNearbyLoading] = useState<boolean>(false);
  const [nearbyError, setNearbyError] = useState<string | null>(null);
  const [nearbySource, setNearbySource] = useState<LiveDataSourceKind>('open_meteo');
  const [nearbyProxyFallback, setNearbyProxyFallback] = useState<boolean>(false);
  const [nearbyUpdatedAt, setNearbyUpdatedAt] = useState<string | null>(null);
  const [epiasPtf, setEpiasPtf] = useState<EpiasPtfData | null>(null);
  const [epiasNationalRes, setEpiasNationalRes] = useState<EpiasNationalResData | null>(null);
  const [extraMarketFarms, setExtraMarketFarms] = useState<ManualFarmOverride[]>([]);
  const [datasetStats, setDatasetStats] = useState<{ totalCount: number; countryCount: number }>({
    totalCount: 19403,
    countryCount: 118,
  });
  const nearbyRunIdRef = useRef<number>(0);

  const baseCatalogTurbine: TurbineCatalogItem = useMemo(
    () => resolveTurbineCatalogItem(selectedTurbineId) ?? defaultTurbine,
    [selectedTurbineId, defaultTurbine]
  );

  const selectedTurbine: TurbineCatalogItem = useMemo(
    () => resolveActiveTurbine(baseCatalogTurbine, customTurbineConfig, hubHeightM),
    [baseCatalogTurbine, customTurbineConfig, hubHeightM]
  );

  const polygonMetrics = useMemo(
    () => computePolygonMetrics(polygonPoints),
    [polygonPoints]
  );

  const activeMotorSpec = useMemo(
    () => getGeneratorMotorSpec(customTurbineConfig.motorTypeId),
    [customTurbineConfig.motorTypeId]
  );

  // Persist saved analyses to localStorage whenever they change
  useEffect(() => {
    persistSavedAnalysesToStorage(savedAnalyses);
  }, [savedAnalyses]);

  // Sync saved analyses with Firestore when a user signs in via Google
  useEffect(() => {
    if (!isAuthReady || !user?.uid) return;
    let cancelled = false;
    void fetchCloudAnalyses(user.uid)
      .then((cloudRecords) => {
        if (cancelled || cloudRecords.length === 0) return;
        setSavedAnalyses((local) => {
          const map = new Map<string, SavedAnalysisRecord>();
          [...cloudRecords, ...local].forEach((rec) => {
            if (!map.has(rec.id)) map.set(rec.id, rec);
          });
          return Array.from(map.values())
            .sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1))
            .slice(0, 25);
        });
      })
      .catch(() => {
        // Keep local history seamlessly if offline or permission unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthReady, user?.uid]);

  // Hydrate shared read-only report link (?r=<cloudId> or ?share=<encoded>)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const cloudShareId = params.get('r');
    const inlineShare = params.get('share');
    if (!cloudShareId && !inlineShare) return;

    let cancelled = false;

    const applySharedPayload = async (payload: SharedReportPayload | null) => {
      if (cancelled || !payload) return;
      const resolvedTurbine = resolveTurbineCatalogItem(payload.turbineId) ?? defaultTurbine;
      const safeCount = clampTurbineCount(payload.turbineCount);
      const safeHub = clampHubHeightM(payload.hubHeightM);
      const safeConsumption = Math.max(
        1,
        Math.min(500_000, Math.round(payload.annualConsumptionMWh || 3200))
      );
      const safeIncentive = Math.max(0, Math.min(100, payload.manualIncentivePct));

      setLat(payload.lat);
      setLng(payload.lng);
      setLatInput(payload.lat.toFixed(4));
      setLngInput(payload.lng.toFixed(4));
      setSiteTitle(payload.siteTitle);
      setSelectedTurbineId(resolvedTurbine.id);
      if (payload.customTurbine) {
        setCustomTurbineConfig(payload.customTurbine);
      } else {
        setCustomTurbineConfig((prev) => ({ ...prev, enabled: false }));
      }
      setTurbineCount(safeCount);
      setTurbineCountDraft(String(safeCount));
      setHubHeightM(safeHub);
      setHubHeightDraft(String(safeHub));
      setSubscriberProfileId(payload.subscriberProfileId);
      setAnnualConsumptionMWh(safeConsumption);
      setAnnualConsumptionDraft(String(safeConsumption));
      setZeroExportBessMode(Boolean(payload.zeroExportBessMode));
      setManualIncentivePct(safeIncentive);
      setManualIncentiveDraft(String(safeIncentive));
      setResultsViewMode(payload.viewMode === 'pro' ? 'pro' : 'lite');

      let loadedEra5 = buildCalibratedEra5Data(payload.lat, payload.lng, null);
      try {
        const res = await fetch(
          `/api/wind/era5?lat=${payload.lat.toFixed(4)}&lng=${payload.lng.toFixed(4)}`
        );
        if (res.ok) {
          const json = (await res.json()) as Era5SiteData;
          if (json && json.source === 'live_era5') loadedEra5 = json;
        }
      } catch {
        // Keep calibrated fallback cleanly
      }

      if (cancelled) return;
      setEra5(loadedEra5);
      setActiveAnalysisId(null);
      setActiveTab('physics');
      setStage('results');
      setJsonNotice({
        type: 'success',
        message:
          language === 'tr'
            ? `Paylaşılan ön fizibilite raporu yüklendi (${payload.siteTitle}).`
            : `Shared pre-feasibility report loaded (${payload.siteTitle}).`,
      });
    };

    if (cloudShareId) {
      void fetchCloudSharedReport(cloudShareId).then(applySharedPayload);
    } else if (inlineShare) {
      void applySharedPayload(decodeSharePayloadFromUrlParam(inlineShare));
    }

    return () => {
      cancelled = true;
    };
    // Run once on initial mount to hydrate shared URLs
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Pre-load embedded EPİAŞ PTF + Real-Time Generation CSV datasets on mount
  // (removable via Temizle / badge ×, replaceable anytime via file upload)
  useEffect(() => {
    if (isEmbeddedEpiasDismissed()) return;
    const controller = new AbortController();
    let cancelled = false;

    void loadEmbeddedDefaultEpiasData({
      usdToTry: fxRates.usdToTry,
      signal: controller.signal,
    }).then((embedded) => {
      if (cancelled || !embedded) return;
      setManualMarketData((prev) => prev ?? embedded);
      if (embedded.ptf) {
        setEpiasPtf((prev) => prev ?? embedded.ptf ?? null);
        setElectricityPriceUsdMWh(embedded.ptf.usdPerMWh);
      }
      if (embedded.nationalRes) {
        setEpiasNationalRes((prev) => prev ?? embedded.nationalRes ?? null);
      }
      const namedFarms = embedded.farms.filter(
        (f) => f.name && f.name !== '*' && f.livePowerMW !== undefined
      );
      if (namedFarms.length > 0) {
        setExtraMarketFarms(namedFarms);
      }
      if (embedded.ptf || embedded.nationalRes || namedFarms.length > 0) {
        setNearbySource('manual_upload');
        setNearbyUpdatedAt(embedded.loadedAtIso);
      }
    });

    return () => {
      cancelled = true;
      controller.abort();
    };
    // Run once on initial mount so embedded defaults appear immediately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep neutral default site label aligned with TR/EN when user hasn't customized it
  useEffect(() => {
    if (
      siteTitle.startsWith('Seçili Konum (') ||
      siteTitle.startsWith('Selected Location (')
    ) {
      setSiteTitle(
        language === 'tr'
          ? `Seçili Konum (${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E)`
          : `Selected Location (${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E)`
      );
    }
  }, [language, lat, lng, siteTitle]);

  // Pre-fetch elevation/ERA5 softly when coordinates change on setup so map readout stays live
  useEffect(() => {
    if (stage !== 'setup') return;
    const controller = new AbortController();
    let cancelled = false;

    const calibratedImmediate = buildCalibratedEra5Data(lat, lng, null);
    setEra5(calibratedImmediate);
    setEra5Loading(true);

    fetch(`/api/wind/era5?lat=${lat.toFixed(4)}&lng=${lng.toFixed(4)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('ERA5 unavailable');
        return (await res.json()) as Era5SiteData;
      })
      .then((liveData) => {
        if (!cancelled && liveData && liveData.source === 'live_era5') {
          setEra5(liveData);
        }
      })
      .catch(() => {
        // Keep calibrated fallback cleanly
      })
      .finally(() => {
        if (!cancelled) setEra5Loading(false);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [lat, lng, stage]);

  const activeSavedRecord = useMemo(
    () => savedAnalyses.find((r) => r.id === activeAnalysisId) ?? null,
    [savedAnalyses, activeAnalysisId]
  );

  const liveResult = useMemo(
    () =>
      computeEngineeringAnalysis({
        lat,
        lng,
        era5,
        turbine: selectedTurbine,
        turbineCount,
        hubHeightM,
        subscriberProfileId,
        annualConsumptionMWh,
        zeroExportBessMode,
        manualIncentivePct,
        matchedPreset: null,
      }),
    [
      lat,
      lng,
      era5,
      selectedTurbine,
      turbineCount,
      hubHeightM,
      subscriberProfileId,
      annualConsumptionMWh,
      zeroExportBessMode,
      manualIncentivePct,
      fxRates.ratesFromUsd.EUR,
      fxRates.ratesFromUsd.TRY,
    ]
  );

  // On results screen, display either the reopened historical snapshot or live recalculated result
  const displayedResult = activeSavedRecord ? activeSavedRecord.result : liveResult;

  // Keep draggable AI chatbot aware of the active parcel & analysis metrics
  useEffect(() => {
    if (stage === 'results') {
      const effectivePb =
        (displayedResult.manualIncentivePct ?? 0) > 0
          ? displayedResult.paybackAfterIncentiveYears
          : displayedResult.paybackYears;
      const pbSummary = formatPaybackStatus(
        effectivePb,
        'en',
        displayedResult.annualNetCashflowUsd
      ).text;
      setAiContextSummary(
        `Site: ${siteTitle} (${lat.toFixed(4)}, ${lng.toFixed(4)}, Elev ${displayedResult.elevationM}m) | Turbine: ${turbineCount}x ${selectedTurbine.name} @ ${hubHeightM}m | v(hub): ${displayedResult.windSpeedHubMs} m/s | Power Density: ${displayedResult.powerDensityWm2} W/m² | Net AEP: ${displayedResult.netAepMWh} MWh/yr (CF ${displayedResult.capacityFactorPct}%) | Hourly Self-Consumption: ${displayedResult.resHourlySelfConsumptionPct}% | Payback: ${pbSummary} | Currency: ${currency}`
      );
    } else {
      setAiContextSummary(
        `Setup stage: ${siteTitle} (${lat.toFixed(4)}, ${lng.toFixed(4)}) | Selected Turbine: ${turbineCount}x ${selectedTurbine.name} @ ${hubHeightM}m | Annual Consumption: ${annualConsumptionMWh} MWh/yr`
      );
    }
  }, [
    stage,
    siteTitle,
    lat,
    lng,
    displayedResult,
    turbineCount,
    selectedTurbine.name,
    hubHeightM,
    annualConsumptionMWh,
    currency,
    setAiContextSummary,
  ]);

  const activeRegionCandidates = useMemo(() => {
    const reg = SITE_HUNTER_REGIONS.find((r) => r.id === hunterRegionId) ?? SITE_HUNTER_REGIONS[0];
    return reg.candidates;
  }, [hunterRegionId]);

  const syncActiveSavedIfNeeded = (
    nextTurbine: TurbineCatalogItem,
    nextCount: number,
    nextHub: number,
    nextBess: boolean,
    nextIncentivePct = manualIncentivePct,
    nextCustomConfig = customTurbineConfig
  ) => {
    if (stage !== 'results' || !activeAnalysisId) return;
    const recomputed = computeEngineeringAnalysis({
      lat,
      lng,
      era5,
      turbine: nextTurbine,
      turbineCount: nextCount,
      hubHeightM: nextHub,
      subscriberProfileId,
      annualConsumptionMWh,
      zeroExportBessMode: nextBess,
      manualIncentivePct: nextIncentivePct,
      matchedPreset: null,
    });
    let updatedCloudTarget: SavedAnalysisRecord | null = null;
    setSavedAnalyses((prev) =>
      updateSavedAnalysisRecord(prev, activeAnalysisId, (rec) => {
        const nextRec: SavedAnalysisRecord = {
          ...rec,
          turbineId: nextTurbine.id,
          turbineName: nextTurbine.name,
          turbineCount: nextCount,
          hubHeightM: nextHub,
          zeroExportBessMode: nextBess,
          manualIncentivePct: nextIncentivePct,
          era5Source: era5.source,
          era5,
          customTurbine: nextCustomConfig,
          result: recomputed,
        };
        updatedCloudTarget = nextRec;
        return nextRec;
      })
    );
    if (user?.uid && user.emailVerified && updatedCloudTarget) {
      void upsertCloudAnalysis(user.uid, updatedCloudTarget).catch(() => {
        // Local record is already updated
      });
    }
  };

  const handleSelectTurbine = (turbine: TurbineCatalogItem) => {
    const nextHub = turbine.hubHeightsM.includes(hubHeightM)
      ? hubHeightM
      : turbine.defaultHubHeightM;
    const nextCustom: CustomTurbineConfig = {
      ...customTurbineConfig,
      enabled: false,
    };
    const resolved = resolveActiveTurbine(turbine, nextCustom, nextHub);
    setSelectedTurbineId(turbine.id);
    setCustomTurbineConfig(nextCustom);
    setHubHeightM(nextHub);
    setHubHeightDraft(String(nextHub));
    syncActiveSavedIfNeeded(resolved, turbineCount, nextHub, zeroExportBessMode, manualIncentivePct, nextCustom);
  };

  const handleTurbineCountChange = (nextCountRaw: number) => {
    const nextCount = clampTurbineCount(nextCountRaw);
    setTurbineCount(nextCount);
    setTurbineCountDraft(String(nextCount));
    syncActiveSavedIfNeeded(selectedTurbine, nextCount, hubHeightM, zeroExportBessMode);
  };

  const handleHubHeightChange = (nextHubRaw: number) => {
    const nextHub = clampHubHeightM(nextHubRaw);
    setHubHeightM(nextHub);
    setHubHeightDraft(String(nextHub));
    const resolved = resolveActiveTurbine(baseCatalogTurbine, customTurbineConfig, nextHub);
    syncActiveSavedIfNeeded(resolved, turbineCount, nextHub, zeroExportBessMode);
  };

  const handleMotorTypeChange = (motorTypeId: GeneratorMotorTypeId) => {
    const nextCustom: CustomTurbineConfig = {
      ...customTurbineConfig,
      motorTypeId,
    };
    setCustomTurbineConfig(nextCustom);
    const resolved = resolveActiveTurbine(baseCatalogTurbine, nextCustom, hubHeightM);
    syncActiveSavedIfNeeded(resolved, turbineCount, hubHeightM, zeroExportBessMode, manualIncentivePct, nextCustom);
  };

  const handleToggleCustomTurbine = () => {
    const enabling = !customTurbineConfig.enabled;
    const nextCustom: CustomTurbineConfig = enabling
      ? {
          ...customTurbineConfig,
          enabled: true,
          name:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? `${baseCatalogTurbine.name} (Özel)`
              : customTurbineConfig.name,
          ratedPowerKW:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? baseCatalogTurbine.ratedPowerKW
              : customTurbineConfig.ratedPowerKW,
          rotorDiameterM:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? baseCatalogTurbine.rotorDiameterM
              : customTurbineConfig.rotorDiameterM,
          cutInMs:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? baseCatalogTurbine.cutInMs
              : customTurbineConfig.cutInMs,
          ratedMs:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? baseCatalogTurbine.ratedMs
              : customTurbineConfig.ratedMs,
          cutOutMs:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? baseCatalogTurbine.cutOutMs
              : customTurbineConfig.cutOutMs,
          capexPerKWUsd:
            customTurbineConfig.name === DEFAULT_CUSTOM_TURBINE_CONFIG.name
              ? baseCatalogTurbine.capexPerKWUsd
              : customTurbineConfig.capexPerKWUsd,
        }
      : {
          ...customTurbineConfig,
          enabled: false,
        };
    setCustomTurbineConfig(nextCustom);
    const resolved = resolveActiveTurbine(baseCatalogTurbine, nextCustom, hubHeightM);
    syncActiveSavedIfNeeded(resolved, turbineCount, hubHeightM, zeroExportBessMode, manualIncentivePct, nextCustom);
  };

  const handleUpdateCustomField = <K extends keyof CustomTurbineConfig>(
    key: K,
    value: CustomTurbineConfig[K]
  ) => {
    const nextCustom: CustomTurbineConfig = {
      ...customTurbineConfig,
      [key]: value,
    };
    setCustomTurbineConfig(nextCustom);
    const resolved = resolveActiveTurbine(baseCatalogTurbine, nextCustom, hubHeightM);
    syncActiveSavedIfNeeded(resolved, turbineCount, hubHeightM, zeroExportBessMode, manualIncentivePct, nextCustom);
  };

  const handleAddPolygonPoint = (point: LatLngPoint) => {
    const nextPoints = [...polygonPoints, point];
    setPolygonPoints(nextPoints);
    const metrics = computePolygonMetrics(nextPoints);
    if (metrics.isValidArea) {
      setLat(metrics.centroid.lat);
      setLng(metrics.centroid.lng);
      setLatInput(metrics.centroid.lat.toFixed(4));
      setLngInput(metrics.centroid.lng.toFixed(4));
      setCoordError(null);
      setSiteTitle(
        language === 'tr'
          ? `Seçili Alan (${metrics.areaDecare.toLocaleString('tr-TR')} dönüm)`
          : `Selected Area (${metrics.areaDecare.toLocaleString('en-US')} decare)`
      );
    }
  };

  const handleUndoPolygonPoint = () => {
    const nextPoints = polygonPoints.slice(0, -1);
    setPolygonPoints(nextPoints);
    const metrics = computePolygonMetrics(nextPoints);
    if (metrics.isValidArea) {
      setLat(metrics.centroid.lat);
      setLng(metrics.centroid.lng);
      setLatInput(metrics.centroid.lat.toFixed(4));
      setLngInput(metrics.centroid.lng.toFixed(4));
      setSiteTitle(
        language === 'tr'
          ? `Seçili Alan (${metrics.areaDecare.toLocaleString('tr-TR')} dönüm)`
          : `Selected Area (${metrics.areaDecare.toLocaleString('en-US')} decare)`
      );
    }
  };

  const handleClearPolygon = () => {
    setPolygonPoints([]);
  };

  const handleToggleZeroExportBess = () => {
    const nextBess = !zeroExportBessMode;
    setZeroExportBessMode(nextBess);
    syncActiveSavedIfNeeded(selectedTurbine, turbineCount, hubHeightM, nextBess, manualIncentivePct);
  };

  const handleManualIncentivePctChange = (nextPctRaw: number) => {
    const clamped = Number.isFinite(nextPctRaw)
      ? Number(Math.max(0, Math.min(100, nextPctRaw)).toFixed(1))
      : 0;
    setManualIncentivePct(clamped);
    setManualIncentiveDraft(String(clamped));
    syncActiveSavedIfNeeded(selectedTurbine, turbineCount, hubHeightM, zeroExportBessMode, clamped);
  };

  const handleSelectLocationFromMap = (nextLat: number, nextLng: number, label?: string) => {
    const movedFar = Math.hypot(nextLat - lat, nextLng - lng) > 0.45;
    setLat(nextLat);
    setLng(nextLng);
    setLatInput(nextLat.toFixed(4));
    setLngInput(nextLng.toFixed(4));
    setCoordError(null);
    setAiReport(null);
    setAiError(null);
    if (movedFar) {
      setNearbyFarms([]);
      setNearbyMeasurements({});
      setNearbyHasScanned(false);
    }
    setSiteTitle(
      label ??
        (language === 'tr'
          ? `Seçili Konum (${nextLat.toFixed(3)}°N, ${nextLng.toFixed(3)}°E)`
          : `Selected Location (${nextLat.toFixed(3)}°N, ${nextLng.toFixed(3)}°E)`)
    );
  };

  const handleSelectSiteHunterCandidate = (candidate: RankedSiteCandidate) => {
    handleSelectLocationFromMap(candidate.lat, candidate.lng, candidate.name);
  };

  const handleApplyCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateCoordinates(latInput, lngInput);
    if (!check.valid) {
      setCoordError(
        check.reason === 'empty'
          ? language === 'tr'
            ? 'Enlem ve boylam alanlarını boş bırakmayın.'
            : 'Please enter both latitude and longitude.'
          : language === 'tr'
            ? 'Geçerli bir koordinat aralığı girin (Enlem -85..85, Boylam -180..180).'
            : 'Enter valid coordinates (Lat -85..85, Lon -180..180).'
      );
      return;
    }
    handleSelectLocationFromMap(check.lat, check.lng);
  };

  const handleMeasureNearbyFarms = async (
    overrideRadius?: NearbyRadiusKm,
    overrideProxy?: string,
    overrideManual?: ManualMarketData | null
  ) => {
    const runId = ++nearbyRunIdRef.current;
    const targetRadius = overrideRadius ?? nearbyRadiusKm;
    const targetProxy = overrideProxy !== undefined ? overrideProxy : marketProxyUrl;
    const targetManual = overrideManual !== undefined ? overrideManual : manualMarketData;

    setNearbyLoading(true);
    setNearbyError(null);

    try {
      const dataset = await loadGlobalWindFarms();
      if (nearbyRunIdRef.current !== runId) return;

      setDatasetStats({
        totalCount: dataset.totalCount,
        countryCount: dataset.countryCount,
      });

      const found = findNearbyWindFarms(
        dataset.farms,
        lat,
        lng,
        targetRadius,
        0
      );
      setNearbyFarms(found);
      setNearbyHasScanned(true);

      if (found.length === 0 && !targetProxy.trim() && !targetManual) {
        setNearbyMeasurements({});
        setNearbyProxyFallback(false);
        setNearbyUpdatedAt(new Date().toISOString());
        return;
      }

      // Measure the top 18 displayed farms in a single fast batch; additional farms inside
      // the radius or All-Türkiye boundary are measured on demand via "Daha Fazla Santral Göster".
      const farmsToMeasure = found.slice(0, 18);

      const liveRes = await measureNearbyFarmsLive({
        farms: farmsToMeasure,
        priceUsdPerMWh: electricityPriceUsdMWh,
        proxyUrl: targetProxy,
        manualData: targetManual,
        usdToTry: fxRates.usdToTry,
        lat,
        lng,
      });

      if (nearbyRunIdRef.current !== runId) return;

      setNearbyMeasurements(liveRes.measurements);
      setNearbySource(liveRes.activeSource);
      setNearbyProxyFallback(liveRes.proxyFallbackUsed);
      setNearbyUpdatedAt(liveRes.updatedAtIso);

      if (liveRes.resolvedPtf) {
        setEpiasPtf(liveRes.resolvedPtf);
        setElectricityPriceUsdMWh(liveRes.resolvedPtf.usdPerMWh);
      } else if (!targetManual?.ptf) {
        setEpiasPtf(null);
      }
      setEpiasNationalRes(liveRes.resolvedNationalRes ?? targetManual?.nationalRes ?? null);
      setExtraMarketFarms(liveRes.extraMarketFarms ?? []);
    } catch {
      if (nearbyRunIdRef.current !== runId) return;
      setNearbyError(
        language === 'tr'
          ? 'Küresel santral veritabanı veya canlı rüzgar servisi geçici olarak yanıt vermedi.'
          : 'Global wind farm dataset or live weather service temporarily unavailable.'
      );
    } finally {
      if (nearbyRunIdRef.current === runId) {
        setNearbyLoading(false);
      }
    }
  };

  const handleMeasureAdditionalFarms = async (farmsSlice: NearbyWindFarm[]) => {
    if (farmsSlice.length === 0) return;
    try {
      const liveRes = await measureNearbyFarmsLive({
        farms: farmsSlice,
        priceUsdPerMWh: electricityPriceUsdMWh,
        proxyUrl: marketProxyUrl,
        manualData: manualMarketData,
        usdToTry: fxRates.usdToTry,
        lat,
        lng,
      });
      setNearbyMeasurements((prev) => ({ ...prev, ...liveRes.measurements }));
    } catch {
      // Keep existing measurements intact if supplemental batch fails
    }
  };

  const handleNearbyRadiusChange = (nextRadius: NearbyRadiusKm) => {
    setNearbyRadiusKm(nextRadius);
    if (nearbyHasScanned) {
      void handleMeasureNearbyFarms(nextRadius);
    }
  };

  const handleElectricityPriceChange = (
    nextPrice: number,
    options?: { keepEpiasPtf?: boolean }
  ) => {
    setElectricityPriceUsdMWh(nextPrice);
    if (!options?.keepEpiasPtf) {
      setEpiasPtf(null);
    }
    setNearbyMeasurements((prev) =>
      recomputeMeasurementsForPrice(prev, nearbyFarms, nextPrice)
    );
  };

  const handleManualMarketDataChange = (nextData: ManualMarketData | null) => {
    setManualMarketData(nextData);
    if (!nextData) {
      setEmbeddedEpiasDismissed(true);
      const wasEpiasPtf = epiasPtf?.source === 'epias_file';
      setEpiasPtf((prev) => (prev?.source === 'epias_file' ? null : prev));
      setEpiasNationalRes((prev) => (prev?.source === 'epias_file' ? null : prev));
      setExtraMarketFarms([]);
      if (wasEpiasPtf) {
        setElectricityPriceUsdMWh(DEFAULT_ELECTRICITY_PRICE_USD_MWH);
        setNearbyMeasurements((prev) =>
          recomputeMeasurementsForPrice(prev, nearbyFarms, DEFAULT_ELECTRICITY_PRICE_USD_MWH)
        );
      }
      if (nearbySource === 'manual_upload') {
        setNearbySource('open_meteo');
      }
      return;
    }

    setEmbeddedEpiasDismissed(false);

    if (nextData.ptf) {
      setEpiasPtf(nextData.ptf);
      handleElectricityPriceChange(nextData.ptf.usdPerMWh, { keepEpiasPtf: true });
    } else {
      const wasEpiasPtf = epiasPtf?.source === 'epias_file';
      setEpiasPtf((prev) => (prev?.source === 'epias_file' ? null : prev));
      if (nextData.defaultPriceUsdPerMWh !== undefined && nextData.defaultPriceUsdPerMWh > 0) {
        handleElectricityPriceChange(nextData.defaultPriceUsdPerMWh);
      } else if (wasEpiasPtf) {
        handleElectricityPriceChange(DEFAULT_ELECTRICITY_PRICE_USD_MWH);
      }
    }

    if (nextData.nationalRes) {
      setEpiasNationalRes(nextData.nationalRes);
    } else {
      setEpiasNationalRes((prev) => (prev?.source === 'epias_file' ? null : prev));
    }

    if (!nearbyHasScanned) {
      const namedFarms = nextData.farms.filter(
        (f) => f.name && f.name !== '*' && f.livePowerMW !== undefined
      );
      setExtraMarketFarms(namedFarms);
      if (nextData.ptf || nextData.nationalRes || namedFarms.length > 0) {
        setNearbySource('manual_upload');
        setNearbyUpdatedAt(nextData.loadedAtIso);
      }
    }
  };

  const handleRestoreEmbeddedEpias = async (): Promise<ManualMarketData | null> => {
    setEmbeddedEpiasDismissed(false);
    const embedded = await loadEmbeddedDefaultEpiasData({ usdToTry: fxRates.usdToTry });
    if (embedded) {
      handleManualMarketDataChange(embedded);
      if (nearbyHasScanned) {
        void handleMeasureNearbyFarms(undefined, marketProxyUrl, embedded);
      }
    }
    return embedded;
  };

  const handleSaveMarketProxyUrl = (nextUrl: string) => {
    setMarketProxyUrl(nextUrl);
    saveStoredMarketProxyUrl(nextUrl);
    if (!nextUrl.trim()) {
      setEpiasPtf((prev) => (prev?.source === 'epias_proxy' ? manualMarketData?.ptf ?? null : prev));
      setEpiasNationalRes((prev) =>
        prev?.source === 'epias_proxy' ? manualMarketData?.nationalRes ?? null : prev
      );
      setNearbyProxyFallback(false);
    }
  };

  const handleFocusNearbyFarm = (farm: NearbyWindFarm) => {
    const localizedName = formatWindFarmDisplayName(farm.n, language);
    const localizedProvince = formatWindFarmProvince(farm.p, language);
    const localizedCountry = formatWindFarmCountry(farm.c, language);
    const label = localizedProvince
      ? `${localizedName} (${localizedProvince}, ${localizedCountry})`
      : `${localizedName} (${localizedCountry})`;
    handleSelectLocationFromMap(farm.lat, farm.lng, label);
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  // Launch analysis: Setup -> Loading Screen (live ERA5 + staged steps) -> Auto-save -> Results Page
  const handleStartAnalysis = async () => {
    const check = validateCoordinates(latInput, lngInput);
    if (!check.valid) {
      setCoordError(
        check.reason === 'empty'
          ? language === 'tr'
            ? 'Enlem ve boylam alanlarını boş bırakmayın.'
            : 'Please enter both latitude and longitude.'
          : language === 'tr'
            ? 'Geçerli bir koordinat aralığı girin (Enlem -85..85, Boylam -180..180).'
            : 'Enter valid coordinates (Lat -85..85, Lon -180..180).'
      );
      return;
    }

    const targetLat = check.lat;
    const targetLng = check.lng;
    const parsedConsumption = Number(annualConsumptionDraft);
    const effectiveConsumptionMWh = Math.max(
      1,
      Math.min(
        500_000,
        Math.round(
          annualConsumptionDraft.trim() !== '' && Number.isFinite(parsedConsumption) && parsedConsumption > 0
            ? parsedConsumption
            : annualConsumptionMWh
        )
      )
    );
    const targetTitle =
      Math.hypot(targetLat - lat, targetLng - lng) > 0.0005
        ? language === 'tr'
          ? `Seçili Konum (${targetLat.toFixed(3)}°N, ${targetLng.toFixed(3)}°E)`
          : `Selected Location (${targetLat.toFixed(3)}°N, ${targetLng.toFixed(3)}°E)`
        : siteTitle;

    setLat(targetLat);
    setLng(targetLng);
    setSiteTitle(targetTitle);
    setAnnualConsumptionMWh(effectiveConsumptionMWh);
    setAnnualConsumptionDraft(String(effectiveConsumptionMWh));
    setCoordError(null);
    setJsonNotice(null);
    setAiReport(null);
    setAiError(null);

    const runId = ++launchRunIdRef.current;
    setStage('loading');
    setLoadingStepIndex(0);
    setLoadingProgressPct(14);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

    // Fetch live Open-Meteo ERA5 in parallel with smooth step progression
    const era5Promise: Promise<Era5SiteData> = fetch(
      `/api/wind/era5?lat=${targetLat.toFixed(4)}&lng=${targetLng.toFixed(4)}`
    )
      .then(async (res) => {
        if (!res.ok) throw new Error('ERA5 unavailable');
        const json = (await res.json()) as Era5SiteData;
        return json && json.source === 'live_era5'
          ? json
          : buildCalibratedEra5Data(targetLat, targetLng, null);
      })
      .catch(() => buildCalibratedEra5Data(targetLat, targetLng, null));

    await wait(380);
    if (launchRunIdRef.current !== runId) return;
    setLoadingStepIndex(1);
    setLoadingProgressPct(42);

    const fetchedEra5 = await Promise.all([era5Promise, wait(420)]).then(([data]) => data);
    if (launchRunIdRef.current !== runId) return;
    setEra5(fetchedEra5);
    setLoadingStepIndex(2);
    setLoadingProgressPct(72);

    await wait(400);
    if (launchRunIdRef.current !== runId) return;
    setLoadingStepIndex(3);
    setLoadingProgressPct(92);

    const computed = computeEngineeringAnalysis({
      lat: targetLat,
      lng: targetLng,
      era5: fetchedEra5,
      turbine: selectedTurbine,
      turbineCount,
      hubHeightM,
      subscriberProfileId,
      annualConsumptionMWh: effectiveConsumptionMWh,
      zeroExportBessMode,
      manualIncentivePct,
      matchedPreset: null,
    });

    await wait(340);
    if (launchRunIdRef.current !== runId) return;
    setLoadingStepIndex(ANALYSIS_LOADING_STEPS.length);
    setLoadingProgressPct(100);

    const newRecord = createSavedAnalysisRecord({
      siteTitle: targetTitle,
      lat: targetLat,
      lng: targetLng,
      turbineId: selectedTurbine.id,
      turbineName: selectedTurbine.name,
      turbineCount,
      hubHeightM,
      subscriberProfileId,
      annualConsumptionMWh: effectiveConsumptionMWh,
      zeroExportBessMode,
      manualIncentivePct,
      era5Source: fetchedEra5.source,
      era5: fetchedEra5,
      customTurbine: customTurbineConfig,
      result: computed,
    });

    setSavedAnalyses((prev) => {
      const updated = prependSavedAnalysis(prev, newRecord);
      setComparedIds(pickDefaultComparisonIds(updated, newRecord.id, 2));
      return updated;
    });
    if (user?.uid && user.emailVerified) {
      void upsertCloudAnalysis(user.uid, newRecord).catch(() => {
        // Local record is already saved
      });
    }
    setActiveAnalysisId(newRecord.id);
    setActiveTab('physics');
    setStage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenSavedAnalysis = (record: SavedAnalysisRecord, targetTab: AnalysisTabId = 'physics') => {
    const runId = ++launchRunIdRef.current;
    setLat(record.lat);
    setLng(record.lng);
    setLatInput(record.lat.toFixed(4));
    setLngInput(record.lng.toFixed(4));
    setSiteTitle(record.siteTitle);
    if (record.customTurbine) {
      if (record.turbineId !== 'custom-turbine') {
        const resolvedCat = resolveTurbineCatalogItem(record.turbineId);
        if (resolvedCat) setSelectedTurbineId(resolvedCat.id);
      }
      setCustomTurbineConfig(record.customTurbine);
    } else if (record.turbineId === 'custom-turbine') {
      const singleKw = Math.max(
        5,
        Math.round(record.result.installedCapacityKW / Math.max(1, record.turbineCount))
      );
      const scaleDiscount = Math.max(0.92, 1 - (Math.max(1, record.turbineCount) - 1) * 0.01);
      const inferredCapexPerKw = Math.max(
        400,
        Math.min(
          12_000,
          Math.round(
            record.result.capexUsd /
              Math.max(1, record.result.installedCapacityKW * scaleDiscount)
          )
        )
      );
      setCustomTurbineConfig((prev) => ({
        ...prev,
        enabled: true,
        name: record.turbineName,
        ratedPowerKW: singleKw,
        rotorDiameterM: record.result.rotorDiameterM || prev.rotorDiameterM,
        capexPerKWUsd: inferredCapexPerKw,
      }));
    } else {
      const resolvedCat = resolveTurbineCatalogItem(record.turbineId) ?? defaultTurbine;
      setSelectedTurbineId(resolvedCat.id);
      setCustomTurbineConfig((prev) => ({ ...prev, enabled: false }));
    }

    if (record.era5) {
      setEra5(record.era5);
    } else {
      setEra5(buildCalibratedEra5Data(record.lat, record.lng, null));
      void fetch(`/api/wind/era5?lat=${record.lat.toFixed(4)}&lng=${record.lng.toFixed(4)}`)
        .then(async (res) => {
          if (!res.ok) return null;
          return (await res.json()) as Era5SiteData;
        })
        .then((liveData) => {
          if (launchRunIdRef.current === runId && liveData && liveData.source === 'live_era5') {
            setEra5(liveData);
          }
        })
        .catch(() => {
          // Keep calibrated fallback for this saved coordinate
        });
    }

    setTurbineCount(record.turbineCount);
    setTurbineCountDraft(String(record.turbineCount));
    setHubHeightM(record.hubHeightM);
    setHubHeightDraft(String(record.hubHeightM));
    setSubscriberProfileId(record.subscriberProfileId);
    setAnnualConsumptionMWh(record.annualConsumptionMWh);
    setAnnualConsumptionDraft(String(record.annualConsumptionMWh));
    setZeroExportBessMode(record.zeroExportBessMode);
    const savedIncentive = record.manualIncentivePct ?? record.result.manualIncentivePct ?? 0;
    setManualIncentivePct(savedIncentive);
    setManualIncentiveDraft(String(savedIncentive));
    setActiveAnalysisId(record.id);
    setAiReport(null);
    setAiError(null);
    setActiveTab(targetTab);
    setStage('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenComparisonFromSetup = () => {
    if (savedAnalyses.length === 0) return;
    const primary = savedAnalyses[0];
    if (comparedIds.length < Math.min(2, savedAnalyses.length)) {
      setComparedIds(pickDefaultComparisonIds(savedAnalyses, primary.id, 2));
    }
    handleOpenSavedAnalysis(primary, 'compare');
  };

  const handleDeleteSavedAnalysis = (id: string) => {
    setSavedAnalyses((prev) => {
      const next = removeSavedAnalysis(prev, id);
      setComparedIds((sel) => sel.filter((x) => x !== id));
      if (activeAnalysisId === id) {
        if (next.length > 0) {
          setActiveAnalysisId(next[0].id);
        } else {
          setActiveAnalysisId(null);
          setStage('setup');
        }
      }
      return next;
    });
    if (user?.uid && user.emailVerified) {
      void deleteCloudAnalysis(user.uid, id).catch(() => {
        // Local deletion already succeeded
      });
    }
  };

  const handleToggleCompareId = (id: string) => {
    setComparedIds((prev) => toggleComparisonSelection(prev, id));
  };

  const handleExportSettingsJson = () => {
    const hasTapuMeta = Boolean(
      tapu.fileName || tapu.province || tapu.district || tapu.islandNo || tapu.parcelNo || tapu.areaM2
    );
    const jsonString = serializeAnalysisSettingsJson({
      siteTitle,
      lat,
      lng,
      turbineId: selectedTurbine.id,
      turbineCount,
      hubHeightM,
      subscriberProfileId,
      annualConsumptionMWh,
      zeroExportBessMode,
      manualIncentivePct,
      viewMode: resultsViewMode,
      customTurbine: customTurbineConfig,
      ...(polygonPoints.length >= 3 ? { parcelPolygon: polygonPoints } : {}),
      ...(hasTapuMeta
        ? {
            tapuInfo: {
              fileName: tapu.fileName || undefined,
              province: tapu.province || undefined,
              district: tapu.district || undefined,
              neighborhood: tapu.neighborhood || undefined,
              islandNo: tapu.islandNo || undefined,
              parcelNo: tapu.parcelNo || undefined,
              areaM2: tapu.areaM2 || undefined,
              landType: tapu.landType || undefined,
            },
          }
        : {}),
    });
    const filename = buildSettingsFilename(siteTitle);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setJsonNotice({
      type: 'success',
      message:
        language === 'tr'
          ? `Ayarlar JSON olarak kaydedildi (${filename}).`
          : `Settings saved as JSON (${filename}).`,
    });
  };

  const handleTriggerJsonUpload = () => {
    jsonFileInputRef.current?.click();
  };

  const handleShareAnalysis = async () => {
    const payload: SharedReportPayload = {
      v: 1,
      siteTitle,
      lat,
      lng,
      turbineId: baseCatalogTurbine.id,
      turbineCount,
      hubHeightM,
      subscriberProfileId,
      annualConsumptionMWh,
      zeroExportBessMode,
      manualIncentivePct,
      viewMode: resultsViewMode,
      ...(customTurbineConfig.enabled || customTurbineConfig.motorTypeId !== 'dfig_geared'
        ? { customTurbine: customTurbineConfig }
        : {}),
    };

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    let shareUrl = '';

    if (user?.uid && user.emailVerified) {
      try {
        const shareId = await createCloudSharedReport(user.uid, selectedTurbine.name, payload);
        shareUrl = `${origin}/analiz?r=${encodeURIComponent(shareId)}`;
      } catch {
        // Fall back to stateless URL encoding
      }
    }

    if (!shareUrl) {
      const encoded = encodeSharePayloadToUrlParam(payload);
      shareUrl = `${origin}/analiz?share=${encodeURIComponent(encoded)}`;
    }

    try {
      await navigator.clipboard?.writeText(shareUrl);
    } catch {
      // Clipboard API may be restricted inside some preview iframes
    }

    setShareCopied(true);
    window.setTimeout(() => setShareCopied(false), 2600);
    setJsonNotice({
      type: 'success',
      message:
        language === 'tr'
          ? `Salt okunur rapor bağlantısı hazır ve kopyalandı: ${shareUrl}`
          : `Read-only report link ready and copied: ${shareUrl}`,
    });
  };

  const handleDownloadPdfReport = async () => {
    if (pdfGenerating) return;
    setPdfGenerating(true);
    try {
      const { filename, pageCount } = await downloadAnalysisPdfReport({
        siteTitle,
        lat,
        lng,
        era5Source: era5.source,
        turbine: selectedTurbine,
        turbineCount,
        hubHeightM,
        subscriberProfileId,
        annualConsumptionMWh,
        zeroExportBessMode,
        viewMode: resultsViewMode,
        language,
        currency,
        result: displayedResult,
        aiReport,
        era5DateRange: era5.dateRange,
        epiasTimestamp: epiasPtf?.observedAt ?? epiasPtf?.latestObservedAt ?? null,
        fxRateNote: `1 USD = ₺${fxRates.usdToTry.toFixed(2)} · 1 EUR = ₺${fxRates.eurToTry.toFixed(2)}`,
      });
      setJsonNotice({
        type: 'success',
        message:
          language === 'tr'
            ? `PDF raporu indirildi: ${filename} (${pageCount} sayfa · ${resultsViewMode === 'lite' ? 'Lite Özet' : 'Pro Detaylı'}).`
            : `PDF report downloaded: ${filename} (${pageCount} pages · ${resultsViewMode === 'lite' ? 'Lite Summary' : 'Pro Detailed'}).`,
      });
    } catch {
      setJsonNotice({
        type: 'error',
        message:
          language === 'tr'
            ? 'PDF raporu oluşturulurken bir hata oluştu. Lütfen tekrar deneyin.'
            : 'Could not generate the PDF report. Please try again.',
      });
    } finally {
      setPdfGenerating(false);
    }
  };

  const handleUploadSettingsJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = parseAnalysisSettingsJson(text);
      if (!parsed.ok) {
        const errorTextMap = {
          invalid_json:
            language === 'tr'
              ? 'Geçersiz JSON dosyası. Lütfen geçerli bir AeroVise ayar dosyası yükleyin.'
              : 'Invalid JSON file. Please upload a valid AeroVise settings file.',
          invalid_coords:
            language === 'tr'
              ? 'JSON dosyasındaki koordinatlar geçersiz (Enlem -85..85, Boylam -180..180).'
              : 'Coordinates in JSON file are invalid (Lat -85..85, Lon -180..180).',
          invalid_turbine:
            language === 'tr'
              ? 'JSON dosyasındaki türbin kimliği katalogla eşleşmiyor.'
              : 'Turbine ID in JSON file does not match the catalog.',
          invalid_values:
            language === 'tr'
              ? 'JSON dosyasındaki türbin adedi veya yıllık tüketim değeri geçerli aralıkta değil.'
              : 'Turbine count or annual consumption value in JSON is out of range.',
        };
        setJsonNotice({ type: 'error', message: errorTextMap[parsed.errorCode] });
        return;
      }

      const s = parsed.settings;
      setLat(s.lat);
      setLng(s.lng);
      setLatInput(s.lat.toFixed(4));
      setLngInput(s.lng.toFixed(4));
      setSiteTitle(s.siteTitle);
      if (s.turbineId !== 'custom-turbine') {
        setSelectedTurbineId(s.turbineId);
      }
      if (s.customTurbine) {
        setCustomTurbineConfig(s.customTurbine);
      } else {
        setCustomTurbineConfig((prev) => ({ ...prev, enabled: false }));
      }
      setTurbineCount(s.turbineCount);
      setTurbineCountDraft(String(s.turbineCount));
      setHubHeightM(s.hubHeightM);
      setHubHeightDraft(String(s.hubHeightM));
      setSubscriberProfileId(s.subscriberProfileId);
      setAnnualConsumptionMWh(s.annualConsumptionMWh);
      setAnnualConsumptionDraft(String(s.annualConsumptionMWh));
      setZeroExportBessMode(s.zeroExportBessMode);
      const importedIncentive = s.manualIncentivePct ?? 0;
      setManualIncentivePct(importedIncentive);
      setManualIncentiveDraft(String(importedIncentive));
      if (s.parcelPolygon && s.parcelPolygon.length >= 3) {
        setPolygonPoints(s.parcelPolygon);
        setSelectionMode('polygon');
      } else {
        setPolygonPoints([]);
      }
      if (s.tapuInfo) {
        setTapu({
          ...EMPTY_TAPU_STATE,
          fileName: s.tapuInfo.fileName ?? '',
          province: s.tapuInfo.province ?? '',
          district: s.tapuInfo.district ?? '',
          neighborhood: s.tapuInfo.neighborhood ?? '',
          islandNo: s.tapuInfo.islandNo ?? '',
          parcelNo: s.tapuInfo.parcelNo ?? '',
          areaM2: s.tapuInfo.areaM2 ?? '',
          landType: s.tapuInfo.landType ?? '',
        });
      }
      if (s.viewMode) {
        setResultsViewMode(s.viewMode);
      }
      setCoordError(null);
      setAiReport(null);
      setAiError(null);
      setStage('setup');
      setJsonNotice({
        type: 'success',
        message:
          language === 'tr'
            ? `JSON ayarları yüklendi: ${s.siteTitle} (${s.lat.toFixed(3)}°N, ${s.lng.toFixed(3)}°E · ${s.turbineCount}× · ${s.hubHeightM}m)`
            : `JSON settings loaded: ${s.siteTitle} (${s.lat.toFixed(3)}°N, ${s.lng.toFixed(3)}°E · ${s.turbineCount}× · ${s.hubHeightM}m)`,
      });
    } catch {
      setJsonNotice({
        type: 'error',
        message:
          language === 'tr'
            ? 'JSON dosyası okunamadı.'
            : 'Could not read JSON file.',
      });
    }
  };

  const handleGenerateAiReport = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const report = await requestAiSiteReport({
        siteName: siteTitle,
        lat,
        lng,
        metrics: {
          installedCapacityMW: displayedResult.installedCapacityMW,
          windSpeedHubMs: displayedResult.windSpeedHubMs,
          powerDensityWm2: displayedResult.powerDensityWm2,
          weibullK: displayedResult.weibullK,
          weibullA: displayedResult.weibullA,
          netAepMWh: displayedResult.netAepMWh,
          capacityFactorPct: displayedResult.capacityFactorPct,
          hourlySelfConsumptionPct: displayedResult.resHourlySelfConsumptionPct,
          paybackYears: displayedResult.paybackYears,
          totalCapexUsd: displayedResult.totalCapexUsd,
          co2OffsetTonsPerYear: displayedResult.co2OffsetTonsPerYear,
        },
        currency,
        language,
      });
      setAiReport(report);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'AI error');
    } finally {
      setAiLoading(false);
    }
  };

  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const installedKW = selectedTurbine.ratedPowerKW * turbineCount;
  const installedMW = selectedTurbine.ratedPowerMW * turbineCount;
  const capacityLabel =
    installedMW >= 1 ? `${installedMW.toFixed(1)} MW` : `${Math.round(installedKW)} kW`;
  const tipHeightPreview = Math.round(hubHeightM + selectedTurbine.rotorDiameterM / 2);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#07111f]">
      <input
        ref={jsonFileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleUploadSettingsJson}
        className="sr-only"
        aria-label={language === 'tr' ? 'JSON ayar dosyası yükle' : 'Upload JSON settings file'}
        data-testid="json-upload-input"
      />

      <main className="flex-1 pt-5 pb-20">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-8 lg:px-10">
          {jsonNotice && (
            <div
              role={jsonNotice.type === 'error' ? 'alert' : 'status'}
              data-testid="json-notice"
              className={`mb-4 rounded-xl px-4 py-3 border text-xs font-medium flex items-center justify-between gap-3 no-print ${
                jsonNotice.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-900/70 text-rose-700 dark:text-rose-300'
                  : 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-900/70 text-emerald-800 dark:text-emerald-300'
              }`}
            >
              <span className="min-w-0 break-all">{jsonNotice.message}</span>
              <button
                type="button"
                onClick={() => setJsonNotice(null)}
                className="text-[11px] font-semibold underline shrink-0 cursor-pointer"
              >
                {language === 'tr' ? 'Kapat' : 'Dismiss'}
              </button>
            </div>
          )}

          {/* ============================================================== */}
          {/* STAGE 1: SETUP / PARAMETER SELECTION (No Results, No Presets)  */}
          {/* ============================================================== */}
          {stage === 'setup' && (
            <div data-testid="analysis-setup-screen">
              {/* Sub-header: Title + JSON Save/Upload + Site Hunter & Saved Comparison Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5">
                <div>
                  <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                    {language === 'tr'
                      ? 'Rüzgar Enerjisi Ön Fizibilite Kurulumu'
                      : 'Wind Energy Pre-Feasibility Setup'}
                  </h1>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {language === 'tr'
                      ? 'Haritadan konum seçin, türbin ve tüketim parametrelerini ayarlayın ve analizi başlatın.'
                      : 'Select a location on the map, configure turbine and load parameters, then start the analysis.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <button
                    type="button"
                    onClick={handleExportSettingsJson}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d192b] text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 dark:hover:border-sky-400/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    <span>{language === 'tr' ? 'JSON Kaydet' : 'Save JSON'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleTriggerJsonUpload}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d192b] text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 dark:hover:border-sky-400/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    <span>{language === 'tr' ? 'JSON Yükle' : 'Upload JSON'}</span>
                  </button>

                  {savedAnalyses.length > 0 && (
                    <button
                      type="button"
                      onClick={handleOpenComparisonFromSetup}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d192b] text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 dark:hover:border-sky-400/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Scale className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                      <span>
                        {language === 'tr'
                          ? `Karşılaştırma (${savedAnalyses.length})`
                          : `Compare (${savedAnalyses.length})`}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSiteHunterOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d192b] text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 dark:hover:border-sky-400/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Radar className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    <span>{language === 'tr' ? 'En İyi Noktayı Bul' : 'Find Best Site'}</span>
                  </button>
                </div>
              </div>

              {/* Coordinate Query Bar */}
              <form
                onSubmit={handleApplyCoords}
                noValidate
                className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 px-5 py-4 shadow-xs"
              >
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
                  <div className="md:col-span-3 flex items-center gap-3 self-center">
                    <div className="w-9 h-9 rounded-full bg-cyan-50 dark:bg-sky-950/60 border border-cyan-200/80 dark:border-sky-800/70 flex items-center justify-center shrink-0">
                      <Compass className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    </div>
                    <span className="font-display text-sm font-bold text-slate-900 dark:text-white">
                      {language === 'tr' ? 'Koordinat ile Konum Seç' : 'Select by Coordinates'}
                    </span>
                  </div>

                  <div className="md:col-span-3">
                    <label
                      htmlFor="coord-lat"
                      className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      {language === 'tr' ? 'Enlem (Lat)' : 'Latitude (Lat)'}
                    </label>
                    <input
                      id="coord-lat"
                      type="text"
                      inputMode="decimal"
                      value={latInput}
                      onChange={(e) => setLatInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c] dark:focus:border-sky-400"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label
                      htmlFor="coord-lng"
                      className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                    >
                      {language === 'tr' ? 'Boylam (Lon)' : 'Longitude (Lon)'}
                    </label>
                    <input
                      id="coord-lng"
                      type="text"
                      inputMode="decimal"
                      value={lngInput}
                      onChange={(e) => setLngInput(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c] dark:focus:border-sky-400"
                    />
                  </div>

                  <div className="md:col-span-3 flex md:justify-end">
                    <button
                      type="submit"
                      className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{language === 'tr' ? 'Haritada Göster' : 'Show on Map'}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {coordError && (
                  <p role="alert" className="mt-2.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                    {coordError}
                  </p>
                )}
              </form>

              {/* Main 12-Col Split: Leaflet Map + Tapu Upload (8 cols) + Investment Parameters + Start Analysis CTA (4 cols) */}
              <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 space-y-5">
                  <LeafletWindMap
                    lat={lat}
                    lng={lng}
                    siteTitle={siteTitle}
                    elevationM={era5.elevationM}
                    era5={era5}
                    era5Loading={era5Loading}
                    language={language}
                    theme={theme}
                    candidates={activeRegionCandidates}
                    selectionMode={selectionMode}
                    onSelectionModeChange={setSelectionMode}
                    polygonPoints={polygonPoints}
                    polygonMetrics={polygonMetrics}
                    rotorDiameterM={selectedTurbine.rotorDiameterM}
                    onAddPolygonPoint={handleAddPolygonPoint}
                    onUndoPolygonPoint={handleUndoPolygonPoint}
                    onClearPolygon={handleClearPolygon}
                    onSelectLocation={handleSelectLocationFromMap}
                    onOpenSiteHunter={() => setSiteHunterOpen(true)}
                    onMapCenterChange={setMapCenter}
                    nearbyFarms={nearbyFarms}
                    nearbyMeasurements={nearbyMeasurements}
                    nearbyRadiusKm={nearbyRadiusKm}
                    nearbyHasScanned={nearbyHasScanned}
                    nearbyLoading={nearbyLoading}
                    onNearbyRadiusChange={handleNearbyRadiusChange}
                    onMeasureNearbyFarms={() => void handleMeasureNearbyFarms()}
                  />

                  <TapuUploadCard
                    language={language}
                    tapu={tapu}
                    onChange={setTapu}
                  />
                </div>

                {/* Right Card: Investment Parameters + Custom Turbine/Motor + Manual Inputs + Analizi Başlat */}
                <aside
                  className="lg:col-span-4 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs space-y-4"
                  data-testid="quick-investment-params"
                >
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                    <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {language === 'tr' ? 'Yatırım Parametreleri' : 'Investment Parameters'}
                    </h2>
                    <span className="font-mono text-sm font-bold text-[#08829c] dark:text-sky-400">
                      {capacityLabel}
                    </span>
                  </div>

                  {/* 1. Turbine Class & Model + Manual Turbine Count */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="turbine-model-select"
                        className="text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {language === 'tr' ? '1. Türbin Sınıfı & Modeli' : '1. Turbine Class & Model'}
                      </label>

                      <div className="flex items-center gap-1">
                        <label
                          htmlFor="turbine-count-input"
                          className="text-[11px] text-slate-500 dark:text-slate-400 mr-0.5"
                        >
                          {language === 'tr' ? 'Adet:' : 'Qty:'}
                        </label>
                        <button
                          type="button"
                          onClick={() => handleTurbineCountChange(turbineCount - 1)}
                          aria-label={language === 'tr' ? 'Türbin adedini azalt' : 'Decrease turbine count'}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Minus className="w-3 h-3" aria-hidden="true" />
                        </button>
                        <input
                          id="turbine-count-input"
                          data-testid="turbine-count-input"
                          type="number"
                          min={1}
                          max={100}
                          value={turbineCountDraft}
                          onChange={(e) => {
                            const val = e.target.value;
                            setTurbineCountDraft(val);
                            const parsed = Number(val);
                            if (val.trim() !== '' && Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
                              setTurbineCount(Math.round(parsed));
                            }
                          }}
                          onBlur={() => {
                            const clamped = clampTurbineCount(Number(turbineCountDraft));
                            handleTurbineCountChange(clamped);
                          }}
                          className="w-12 h-7 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                        />
                        <button
                          type="button"
                          onClick={() => handleTurbineCountChange(turbineCount + 1)}
                          aria-label={language === 'tr' ? 'Türbin adedini artır' : 'Increase turbine count'}
                          className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Plus className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <select
                      id="turbine-model-select"
                      value={baseCatalogTurbine.id}
                      disabled={customTurbineConfig.enabled}
                      onChange={(e) => {
                        const found = TURBINE_CATALOG.find((t) => t.id === e.target.value);
                        if (found) handleSelectTurbine(found);
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c] disabled:opacity-55"
                    >
                      {TURBINE_CATALOG.map((tp) => (
                        <option key={tp.id} value={tp.id}>
                          {tp.name.includes(tp.powerBadge)
                            ? tp.name
                            : `${tp.name} (${tp.powerBadge})`}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Generator / Motor Selector */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="motor-type-select"
                        className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <span>
                          {language === 'tr' ? 'Motor / Jeneratör Tipi' : 'Generator / Motor Type'}
                        </span>
                        <TermHelpButton termId="motor_generator" />
                      </label>
                      <span className="font-mono text-[10px] text-[#08829c] dark:text-sky-400">
                        {activeMotorSpec.shortLabel}
                      </span>
                    </div>
                    <select
                      id="motor-type-select"
                      data-testid="motor-type-select"
                      value={customTurbineConfig.motorTypeId}
                      onChange={(e) =>
                        handleMotorTypeChange(e.target.value as GeneratorMotorTypeId)
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                    >
                      {GENERATOR_MOTOR_CATALOG.map((m) => (
                        <option key={m.id} value={m.id}>
                          {language === 'tr' ? m.labelTr : m.labelEn}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {language === 'tr' ? activeMotorSpec.noteTr : activeMotorSpec.noteEn}
                    </p>
                  </div>

                  {/* Customizable Turbine & Motor Toggle + Editor */}
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-3 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100">
                        <Sliders className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                        <span>
                          {language === 'tr' ? 'Özel Türbin & Motor Ayarları' : 'Custom Turbine & Motor'}
                        </span>
                        <TermHelpButton termId="custom_turbine" />
                      </span>
                      <button
                        type="button"
                        onClick={handleToggleCustomTurbine}
                        aria-pressed={customTurbineConfig.enabled}
                        data-testid="custom-turbine-toggle"
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          customTurbineConfig.enabled
                            ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950'
                            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#08829c]/60'
                        }`}
                      >
                        {customTurbineConfig.enabled
                          ? language === 'tr'
                            ? 'Açık (Özel)'
                            : 'Custom On'
                          : language === 'tr'
                            ? 'Özelleştir'
                            : 'Customize'}
                      </button>
                    </div>

                    {customTurbineConfig.enabled && (
                      <div
                        className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800"
                        data-testid="custom-turbine-editor"
                      >
                        <div className="col-span-2">
                          <label
                            htmlFor="custom-turbine-name"
                            className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                          >
                            {language === 'tr' ? 'Türbin / Model Adı' : 'Turbine Model Name'}
                          </label>
                          <input
                            id="custom-turbine-name"
                            type="text"
                            value={customTurbineConfig.name}
                            onChange={(e) => handleUpdateCustomField('name', e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="custom-rated-kw"
                            className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                          >
                            {language === 'tr' ? 'Anma Güç (kW)' : 'Rated Power (kW)'}
                          </label>
                          <input
                            id="custom-rated-kw"
                            data-testid="custom-rated-kw-input"
                            type="number"
                            min={5}
                            max={15000}
                            step={50}
                            value={customTurbineConfig.ratedPowerKW}
                            onChange={(e) =>
                              handleUpdateCustomField('ratedPowerKW', Number(e.target.value) || 100)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="custom-rotor-m"
                            className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                          >
                            {language === 'tr' ? 'Rotor Çapı (m)' : 'Rotor Dia. (m)'}
                          </label>
                          <input
                            id="custom-rotor-m"
                            data-testid="custom-rotor-m-input"
                            type="number"
                            min={4}
                            max={240}
                            value={customTurbineConfig.rotorDiameterM}
                            onChange={(e) =>
                              handleUpdateCustomField('rotorDiameterM', Number(e.target.value) || 40)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="custom-capex-kw"
                            className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                          >
                            CAPEX ($/kW)
                          </label>
                          <input
                            id="custom-capex-kw"
                            type="number"
                            min={400}
                            max={12000}
                            step={50}
                            value={customTurbineConfig.capexPerKWUsd}
                            onChange={(e) =>
                              handleUpdateCustomField('capexPerKWUsd', Number(e.target.value) || 1150)
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="custom-cutin-ms"
                            className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1"
                          >
                            Cut-in / Rated (m/s)
                          </label>
                          <div className="flex items-center gap-1">
                            <input
                              id="custom-cutin-ms"
                              type="number"
                              min={1}
                              max={6}
                              step={0.5}
                              value={customTurbineConfig.cutInMs}
                              onChange={(e) =>
                                handleUpdateCustomField('cutInMs', Number(e.target.value) || 2.5)
                              }
                              aria-label="Cut-in wind speed (m/s)"
                              className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                            />
                            <input
                              type="number"
                              min={6}
                              max={18}
                              step={0.5}
                              value={customTurbineConfig.ratedMs}
                              onChange={(e) =>
                                handleUpdateCustomField('ratedMs', Number(e.target.value) || 10.5)
                              }
                              aria-label="Rated wind speed (m/s)"
                              className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Hub Height Selector (Preset Buttons + Manual Numeric Input) */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 dark:text-slate-200 font-semibold inline-flex items-center gap-1">
                        <span>{language === 'tr' ? 'Kule Yüksekliği' : 'Hub Height'}</span>
                        <TermHelpButton termId="hub_height" />
                      </span>
                      <div className="inline-flex items-center gap-1">
                        <input
                          id="hub-height-input"
                          data-testid="hub-height-input"
                          type="number"
                          min={10}
                          max={220}
                          value={hubHeightDraft}
                          onChange={(e) => {
                            const val = e.target.value;
                            setHubHeightDraft(val);
                            const parsed = Number(val);
                            if (val.trim() !== '' && Number.isFinite(parsed) && parsed >= 10 && parsed <= 220) {
                              setHubHeightM(Math.round(parsed));
                            }
                          }}
                          onBlur={() => {
                            const clamped = clampHubHeightM(Number(hubHeightDraft));
                            handleHubHeightChange(clamped);
                          }}
                          aria-label={
                            language === 'tr' ? 'Elle kule yüksekliği (metre)' : 'Manual hub height (meters)'
                          }
                          className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs font-bold text-right text-[#08829c] dark:text-sky-400 focus:outline-none focus:border-[#08829c]"
                        />
                        <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                          m
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {baseCatalogTurbine.hubHeightsM.map((h) => {
                        const active = hubHeightM === h;
                        return (
                          <button
                            key={h}
                            type="button"
                            onClick={() => handleHubHeightChange(h)}
                            aria-pressed={active}
                            className={`py-1.5 rounded-lg border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'bg-cyan-50/80 dark:bg-sky-950/50 border-[#08829c] dark:border-sky-400 text-[#08829c] dark:text-sky-300'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#08829c]/50'
                            }`}
                          >
                            {h}m
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Physical Turbine Geometry Preview (No premature results before launching) */}
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/75 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-3">
                    <MiniTurbineGeometrySvg hubHeightM={hubHeightM} />
                    <dl className="flex-1 text-xs space-y-1.5 font-mono tabular-nums">
                      <div className="flex justify-between gap-2 whitespace-nowrap">
                        <dt className="text-slate-500 dark:text-slate-400 font-sans">Hub / Tip</dt>
                        <dd className="font-semibold text-slate-900 dark:text-white">
                          {hubHeightM}m / {tipHeightPreview}m
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 whitespace-nowrap">
                        <dt className="text-slate-500 dark:text-slate-400 font-sans inline-flex items-center gap-1">
                          <span>Rotor Ø</span>
                          <TermHelpButton termId="rotor_diameter" />
                        </dt>
                        <dd className="font-semibold text-slate-900 dark:text-white">
                          {selectedTurbine.rotorDiameterM} m
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2 whitespace-nowrap">
                        <dt className="text-slate-500 dark:text-slate-400 font-sans">
                          {language === 'tr' ? 'Kurulu Güç' : 'Capacity'}
                        </dt>
                        <dd className="font-semibold text-[#08829c] dark:text-sky-400">
                          {capacityLabel}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  {/* 2. Subscriber Type & Load Profile */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="subscriber-profile-select"
                      className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                    >
                      {language === 'tr' ? '2. Abone Tipi & Çalışma Profili' : '2. Subscriber Type & Load Profile'}
                    </label>
                    <select
                      id="subscriber-profile-select"
                      value={subscriberProfileId}
                      onChange={(e) => setSubscriberProfileId(e.target.value as SubscriberProfileId)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs sm:text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                    >
                      {SUBSCRIBER_PROFILES.map((sp) => (
                        <option key={sp.id} value={sp.id}>
                          {language === 'tr' ? sp.labelTr : sp.labelEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* 3. Annual Electricity Consumption */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label
                        htmlFor="annual-consumption-input"
                        className="font-semibold text-slate-700 dark:text-slate-200"
                      >
                        {language === 'tr'
                          ? '3. Yıllık Elektrik Tüketimi (MWh/yıl)'
                          : '3. Annual Electricity Consumption (MWh/yr)'}
                      </label>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                        {(annualConsumptionMWh * 1000).toLocaleString(locale)} kWh
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="annual-consumption-input"
                        type="number"
                        min={1}
                        max={500000}
                        step={50}
                        value={annualConsumptionDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setAnnualConsumptionDraft(raw);
                          const val = Number(raw);
                          if (raw.trim() !== '' && Number.isFinite(val) && val >= 1 && val <= 500_000) {
                            setAnnualConsumptionMWh(Math.round(val));
                          }
                        }}
                        onBlur={() => {
                          const parsed = Number(annualConsumptionDraft);
                          const clamped =
                            annualConsumptionDraft.trim() !== '' && Number.isFinite(parsed)
                              ? Math.max(1, Math.min(500_000, Math.round(parsed)))
                              : Math.max(1, Math.min(500_000, Math.round(annualConsumptionMWh || 3200)));
                          setAnnualConsumptionMWh(clamped);
                          setAnnualConsumptionDraft(String(clamped));
                        }}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                      />
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">MWh</span>
                    </div>
                  </div>

                  {/* 4. Manual Investment Incentive Rate (%) - No Automatic Incentive */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <label
                        htmlFor="setup-manual-incentive-input"
                        className="font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1"
                      >
                        <span>
                          {language === 'tr'
                            ? '4. Manuel Yatırım Teşvik Oranı (%)'
                            : '4. Manual Investment Incentive (%)'}
                        </span>
                        <TermHelpButton termId="ipard" />
                      </label>
                      <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
                        {manualIncentivePct > 0
                          ? `%${manualIncentivePct}`
                          : language === 'tr'
                            ? 'Teşviksiz (%0)'
                            : 'None (0%)'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        id="setup-manual-incentive-input"
                        data-testid="setup-manual-incentive-input"
                        type="number"
                        min={0}
                        max={100}
                        step={1}
                        value={manualIncentiveDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setManualIncentiveDraft(raw);
                          if (raw.trim() === '') {
                            setManualIncentivePct(0);
                            return;
                          }
                          const parsed = Number(raw);
                          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
                            setManualIncentivePct(Number(parsed.toFixed(1)));
                          }
                        }}
                        onBlur={() => {
                          const parsed = Number(manualIncentiveDraft);
                          const clamped = Number.isFinite(parsed)
                            ? Number(Math.max(0, Math.min(100, parsed)).toFixed(1))
                            : 0;
                          setManualIncentivePct(clamped);
                          setManualIncentiveDraft(String(clamped));
                        }}
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
                      />
                      <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 px-1">
                        %
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                      {language === 'tr'
                        ? 'Teşvik otomatik uygulanmaz; varsa hibe/teşvik yüzdenizi manuel girin (varsayılan %0).'
                        : 'No automatic incentives applied; enter your own percentage manually (default 0%).'}
                    </p>
                  </div>

                  {/* Primary Action CTA: Analizi Başlat */}
                  <button
                    type="button"
                    onClick={handleStartAnalysis}
                    data-testid="start-analysis-btn"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 font-display text-sm sm:text-base font-bold shadow-sm transition-colors cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                    <span>{language === 'tr' ? 'Analizi Başlat' : 'Start Analysis'}</span>
                  </button>
                </aside>
              </div>

              {/* Global Operating Wind Farms Live Radar & Hybrid Market Engine */}
              <NearbyWindFarmsPanel
                language={language}
                currency={currency}
                fxRates={fxRates}
                onRefreshFxRates={refreshFxRates}
                lat={lat}
                lng={lng}
                siteTitle={siteTitle}
                radiusKm={nearbyRadiusKm}
                onRadiusChange={handleNearbyRadiusChange}
                electricityPriceUsdMWh={electricityPriceUsdMWh}
                onElectricityPriceChange={handleElectricityPriceChange}
                nearbyFarms={nearbyFarms}
                measurements={nearbyMeasurements}
                hasScanned={nearbyHasScanned}
                loading={nearbyLoading}
                error={nearbyError}
                activeSource={nearbySource}
                proxyFallbackUsed={nearbyProxyFallback}
                updatedAtIso={nearbyUpdatedAt}
                datasetStats={datasetStats}
                marketProxyUrl={marketProxyUrl}
                onSaveMarketProxyUrl={handleSaveMarketProxyUrl}
                manualMarketData={manualMarketData}
                onManualMarketDataChange={handleManualMarketDataChange}
                onRestoreEmbeddedEpias={handleRestoreEmbeddedEpias}
                epiasPtf={epiasPtf}
                epiasNationalRes={epiasNationalRes}
                extraMarketFarms={extraMarketFarms}
                onMeasureNearby={(r, p, m) => void handleMeasureNearbyFarms(r, p, m)}
                onMeasureAdditionalFarms={handleMeasureAdditionalFarms}
                onFocusFarmLocation={handleFocusNearbyFarm}
              />

              {/* Saved Previous Analyses History Strip (only shown when history exists) */}
              {savedAnalyses.length > 0 && (
                <section
                  className="mt-8 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs"
                  data-testid="previous-analyses-panel"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <History className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {language === 'tr'
                          ? `Önceki Yapılan Analizler (${savedAnalyses.length})`
                          : `Previous Analyses (${savedAnalyses.length})`}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenComparisonFromSetup}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#073b4c] hover:bg-[#052c39] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {language === 'tr' ? 'Analizleri Karşılaştır' : 'Compare Analyses'}
                      </span>
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {savedAnalyses.slice(0, 6).map((rec) => (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {rec.siteTitle}
                            </p>
                            <span className="font-mono text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                              {formatShortTimestamp(rec.createdAt, language)}
                            </span>
                          </div>
                          <p className="mt-1 font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {rec.turbineCount}× {rec.turbineName} · {rec.hubHeightM}m
                          </p>
                          <p className="mt-2 font-mono tabular-nums text-xs text-slate-700 dark:text-slate-200">
                            <span className="text-[#08829c] dark:text-sky-400 font-semibold">
                              {rec.result.windSpeedHubMs.toFixed(2)} m/s
                            </span>{' '}
                            · <strong>{Math.round(rec.result.netAepMWh).toLocaleString(locale)} MWh</strong> ·{' '}
                            {
                              formatPaybackStatus(
                                (rec.result.manualIncentivePct ?? rec.manualIncentivePct ?? 0) > 0
                                  ? rec.result.paybackAfterIncentiveYears
                                  : rec.result.paybackYears,
                                language,
                                rec.result.annualNetCashflowUsd
                              ).text
                            }
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-800/80">
                          <button
                            type="button"
                            onClick={() => handleOpenSavedAnalysis(rec, 'physics')}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#08829c] dark:text-sky-400 hover:underline cursor-pointer"
                          >
                            <span>{language === 'tr' ? 'Sonuçları Aç' : 'Open Results'}</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteSavedAnalysis(rec.id)}
                            aria-label={
                              language === 'tr'
                                ? `${rec.siteTitle} kaydını sil`
                                : `Delete ${rec.siteTitle}`
                            }
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* STAGE 2: ANALİZ BAŞLATILIYOR LOADING SCREEN                    */}
          {/* ============================================================== */}
          {stage === 'loading' && (
            <AnalysisLoadingScreen
              language={language}
              siteTitle={siteTitle}
              lat={lat}
              lng={lng}
              turbineLabel={`${turbineCount}× ${selectedTurbine.name}`}
              hubHeightM={hubHeightM}
              activeStepIndex={loadingStepIndex}
              progressPct={loadingProgressPct}
            />
          )}

          {/* ============================================================== */}
          {/* STAGE 3: DEDICATED ANALYSIS RESULTS & COMPARISON PAGE          */}
          {/* ============================================================== */}
          {stage === 'results' && (
            <div data-testid="analysis-results-screen">
              {/* Clean Results Header Bar with Lite/Pro Switcher + JSON + Compare + PDF */}
              <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setStage('setup');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#08829c] dark:text-sky-400 hover:underline cursor-pointer no-print"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {language === 'tr'
                          ? 'Yeni Analiz / Parametreleri Düzenle'
                          : 'New Analysis / Edit Parameters'}
                      </span>
                    </button>

                    <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      {language === 'tr' ? 'Analiz Sonuçları' : 'Analysis Results'} — {siteTitle}
                    </h1>

                    <p className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                      {lat.toFixed(4)}°N, {lng.toFixed(4)}°E ·{' '}
                      {language === 'tr' ? 'Rakım' : 'Elev'} {displayedResult.elevationM} m ·{' '}
                      {turbineCount}× {selectedTurbine.name} · {hubHeightM}m Hub ·{' '}
                      {era5.source === 'live_era5'
                        ? 'ERA5 / Open-Meteo (8.760 saat)'
                        : language === 'tr'
                          ? 'Kalibreli ERA5 Modeli'
                          : 'Calibrated ERA5 Model'}
                    </p>

                    {(polygonMetrics.isValidArea || tapu.fileName || tapu.islandNo || tapu.parcelNo) && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                        {polygonMetrics.isValidArea && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-50/80 dark:bg-sky-950/45 border border-cyan-200/80 dark:border-sky-800/70 text-[#073b4c] dark:text-sky-200 font-mono">
                            <Pentagon className="w-3 h-3 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                            <span>
                              {polygonMetrics.areaM2.toLocaleString(locale)} m² (
                              {polygonMetrics.areaDecare.toLocaleString(locale)}{' '}
                              {language === 'tr' ? 'dönüm' : 'decare'})
                            </span>
                          </span>
                        )}
                        {(tapu.fileName || tapu.islandNo || tapu.parcelNo) && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200 font-mono">
                            <FileCheck2 className="w-3 h-3" aria-hidden="true" />
                            <span>
                              {language === 'tr' ? 'Tapu' : 'Deed'}:{' '}
                              {[
                                tapu.province && tapu.district
                                  ? `${tapu.province}/${tapu.district}`
                                  : tapu.province || tapu.district,
                                tapu.islandNo ? `Ada ${tapu.islandNo}` : '',
                                tapu.parcelNo ? `Parsel ${tapu.parcelNo}` : '',
                                tapu.areaM2
                                  ? `${
                                      Number.isFinite(Number(tapu.areaM2)) && Number(tapu.areaM2) > 0
                                        ? Number(tapu.areaM2).toLocaleString(locale)
                                        : tapu.areaM2
                                    } m²`
                                  : '',
                                !tapu.islandNo && !tapu.parcelNo ? tapu.fileName : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 no-print shrink-0">
                    {/* Lite (Basit) / Pro (Detaylı) Results View Mode Toggle */}
                    <div
                      className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1"
                      role="group"
                      aria-label={language === 'tr' ? 'Sonuç görünüm modu' : 'Results view mode'}
                      data-testid="results-mode-toggle"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setResultsViewMode('lite');
                          if (activeTab === 'compare') setActiveTab('physics');
                        }}
                        aria-pressed={resultsViewMode === 'lite' && activeTab !== 'compare'}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          resultsViewMode === 'lite' && activeTab !== 'compare'
                            ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950 shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {language === 'tr' ? 'Lite (Basit)' : 'Lite (Simple)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResultsViewMode('pro');
                          if (activeTab === 'compare') setActiveTab('physics');
                        }}
                        aria-pressed={resultsViewMode === 'pro' && activeTab !== 'compare'}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          resultsViewMode === 'pro' && activeTab !== 'compare'
                            ? 'bg-[#073b4c] text-white dark:bg-sky-400 dark:text-slate-950 shadow-xs'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {language === 'tr' ? 'Pro (Detaylı)' : 'Pro (Detailed)'}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={handleExportSettingsJson}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                      <span>{language === 'tr' ? 'JSON Kaydet' : 'Save JSON'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTriggerJsonUpload}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                      <span>{language === 'tr' ? 'JSON Yükle' : 'Upload JSON'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab(activeTab === 'compare' ? 'physics' : 'compare')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        activeTab === 'compare'
                          ? 'bg-[#073b4c] text-white border-[#073b4c] dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400'
                          : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-[#08829c]/60'
                      }`}
                    >
                      <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {language === 'tr'
                          ? `Karşılaştır (${savedAnalyses.length})`
                          : `Compare (${savedAnalyses.length})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleShareAnalysis}
                      data-testid="share-analysis-btn"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {shareCopied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                      )}
                      <span>
                        {shareCopied
                          ? language === 'tr'
                            ? 'Link Kopyalandı'
                            : 'Link Copied'
                          : language === 'tr'
                            ? 'Paylaş'
                            : 'Share'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleDownloadPdfReport}
                      disabled={pdfGenerating}
                      data-testid="pdf-report-btn"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] disabled:opacity-65 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:cursor-wait whitespace-nowrap"
                    >
                      {pdfGenerating ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {pdfGenerating
                          ? language === 'tr'
                            ? 'PDF Hazırlanıyor...'
                            : 'Preparing PDF...'
                          : language === 'tr'
                            ? 'PDF Raporu'
                            : 'PDF Report'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Results Content: Lite (Simple Summary), Pro (Full 4-Tab Engineering Suite), or Comparison */}
              {resultsViewMode === 'lite' ? (
                activeTab === 'compare' ? (
                  <div className="mt-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setActiveTab('physics')}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#08829c] dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {language === 'tr' ? 'Lite Özete Dön' : 'Back to Lite Summary'}
                        </span>
                      </button>
                    </div>
                    <AnalysisComparisonView
                      savedAnalyses={savedAnalyses}
                      selectedIds={comparedIds}
                      activeAnalysisId={activeAnalysisId}
                      language={language}
                      currency={currency}
                      onToggleSelect={handleToggleCompareId}
                      onOpenAnalysis={(rec) => handleOpenSavedAnalysis(rec, 'physics')}
                      onDeleteAnalysis={handleDeleteSavedAnalysis}
                      onStartNewAnalysis={() => {
                        setStage('setup');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  </div>
                ) : (
                  <LiteResultsView
                    language={language}
                    currency={currency}
                    result={displayedResult}
                    selectedTurbine={selectedTurbine}
                    turbineCount={turbineCount}
                    savedCount={savedAnalyses.length}
                    onSwitchToPro={() => {
                      setResultsViewMode('pro');
                      setActiveTab('physics');
                    }}
                    onOpenCompare={() => setActiveTab('compare')}
                    aiReport={aiReport}
                    aiLoading={aiLoading}
                    aiError={aiError}
                    onGenerateAiReport={handleGenerateAiReport}
                  />
                )
              ) : (
                <AnalysisTabs
                  activeTab={activeTab}
                  onTabChange={setActiveTab}
                  language={language}
                  currency={currency}
                  result={displayedResult}
                  selectedTurbine={selectedTurbine}
                  turbineCount={turbineCount}
                  onSelectTurbine={handleSelectTurbine}
                  onTurbineCountChange={handleTurbineCountChange}
                  onHubHeightChange={handleHubHeightChange}
                  onToggleZeroExportBess={handleToggleZeroExportBess}
                  manualIncentivePct={manualIncentivePct}
                  onManualIncentivePctChange={handleManualIncentivePctChange}
                  aiReport={aiReport}
                  aiLoading={aiLoading}
                  aiError={aiError}
                  onGenerateAiReport={handleGenerateAiReport}
                  savedAnalyses={savedAnalyses}
                  comparedIds={comparedIds}
                  activeAnalysisId={activeAnalysisId}
                  onToggleCompareId={handleToggleCompareId}
                  onOpenSavedAnalysis={(rec) => handleOpenSavedAnalysis(rec, 'physics')}
                  onDeleteSavedAnalysis={handleDeleteSavedAnalysis}
                  onStartNewAnalysis={() => {
                    setStage('setup');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}
            </div>
          )}
        </div>
      </main>

      <SiteHunterModal
        open={siteHunterOpen}
        language={language}
        activeRegionId={hunterRegionId}
        mapCenter={mapCenter}
        onClose={() => setSiteHunterOpen(false)}
        onRegionChange={setHunterRegionId}
        onSelectSite={handleSelectSiteHunterCandidate}
      />

      <FooterSection />
    </div>
  );
}
