import React, { useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Coins,
  Crosshair,
  FileSpreadsheet,
  Globe2,
  Loader2,
  Radio,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { CurrencyCode } from './analysisConfig';
import { formatCurrencyAmount } from './windPhysics';
import type { LiveFxState } from '../../context/AppSettingsContext';
import {
  DEFAULT_FARM_OPEX_RATIO,
  NEARBY_RADIUS_OPTIONS,
  REGIONAL_PRICE_PRESETS,
  computeFinancialsFromLivePower,
  estimateFarmEngineeringDetails,
  formatScanRadiusLabel,
  formatWindFarmCountry,
  formatWindFarmDisplayName,
  formatWindFarmProvince,
  mergeManualMarketData,
  parseManualMarketFile,
  parseWindFarmOwner,
  removeManualMarketPart,
  testMarketProxyConnection,
  type EpiasNationalResData,
  type EpiasPtfData,
  type LiveDataSourceKind,
  type LiveFarmMeasurement,
  type ManualFarmOverride,
  type ManualMarketData,
  type NearbyRadiusKm,
  type NearbyWindFarm,
  type ProxyConnectionTestResult,
} from './globalWindFarms';

interface NearbyWindFarmsPanelProps {
  language: 'tr' | 'en';
  currency: CurrencyCode;
  fxRates: LiveFxState;
  onRefreshFxRates: (force?: boolean) => Promise<void>;
  lat: number;
  lng: number;
  siteTitle: string;
  radiusKm: NearbyRadiusKm;
  onRadiusChange: (r: NearbyRadiusKm) => void;
  electricityPriceUsdMWh: number;
  onElectricityPriceChange: (price: number) => void;
  nearbyFarms: NearbyWindFarm[];
  measurements: Record<string, LiveFarmMeasurement>;
  hasScanned: boolean;
  loading: boolean;
  error: string | null;
  activeSource: LiveDataSourceKind;
  proxyFallbackUsed: boolean;
  updatedAtIso: string | null;
  datasetStats: { totalCount: number; countryCount: number };
  marketProxyUrl: string;
  onSaveMarketProxyUrl: (url: string) => void;
  manualMarketData: ManualMarketData | null;
  onManualMarketDataChange: (data: ManualMarketData | null) => void;
  onRestoreEmbeddedEpias?: () => Promise<ManualMarketData | null>;
  epiasPtf?: EpiasPtfData | null;
  epiasNationalRes?: EpiasNationalResData | null;
  extraMarketFarms?: ManualFarmOverride[];
  onMeasureNearby: (
    overrideRadius?: NearbyRadiusKm,
    overrideProxy?: string,
    overrideManual?: ManualMarketData | null
  ) => void;
  onMeasureAdditionalFarms?: (farmsSlice: NearbyWindFarm[]) => Promise<void> | void;
  onFocusFarmLocation: (farm: NearbyWindFarm) => void;
}

export function NearbyWindFarmsPanel({
  language,
  currency,
  fxRates,
  onRefreshFxRates,
  lat,
  lng,
  siteTitle,
  radiusKm,
  onRadiusChange,
  electricityPriceUsdMWh,
  onElectricityPriceChange,
  nearbyFarms,
  measurements,
  hasScanned,
  loading,
  error,
  activeSource,
  proxyFallbackUsed,
  updatedAtIso,
  datasetStats,
  marketProxyUrl,
  onSaveMarketProxyUrl,
  manualMarketData,
  onManualMarketDataChange,
  onRestoreEmbeddedEpias,
  epiasPtf = null,
  epiasNationalRes = null,
  extraMarketFarms = [],
  onMeasureNearby,
  onMeasureAdditionalFarms,
  onFocusFarmLocation,
}: NearbyWindFarmsPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [proxyDraft, setProxyDraft] = useState(marketProxyUrl);
  const [proxyTesting, setProxyTesting] = useState(false);
  const [proxyTestResult, setProxyTestResult] = useState<ProxyConnectionTestResult | null>(null);
  const [restoringDefaults, setRestoringDefaults] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [visibleCount, setVisibleCount] = useState<number>(18);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const manualFileInputRef = useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    setVisibleCount(18);
  }, [radiusKm, nearbyFarms.length]);

  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const safeUsdToTry = fxRates.usdToTry > 1 ? fxRates.usdToTry : 36.4;
  const safeUsdToEur =
    fxRates.usdToTry > 1 && fxRates.eurToTry > 1 ? fxRates.usdToTry / fxRates.eurToTry : 0.92;

  const displayedTryPerMWh = epiasPtf
    ? epiasPtf.tryPerMWh
    : Number((electricityPriceUsdMWh * safeUsdToTry).toFixed(2));

  const formatTry = (amount: number, compact = false) =>
    new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      notation: compact && Math.abs(amount) >= 1_000_000 ? 'compact' : 'standard',
      maximumFractionDigits: compact && Math.abs(amount) >= 1_000_000 ? 2 : 0,
    }).format(amount);

  const formatPanelMoney = (usdAmount: number, tryOverride?: number, compact = false) => {
    if (currency === 'TRY') {
      const tryVal =
        typeof tryOverride === 'number' && Number.isFinite(tryOverride)
          ? tryOverride
          : usdAmount * safeUsdToTry;
      return formatTry(tryVal, compact);
    }
    if (currency === 'EUR') {
      const eurVal = usdAmount * safeUsdToEur;
      return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        notation: compact && Math.abs(eurVal) >= 1_000_000 ? 'compact' : 'standard',
        maximumFractionDigits: compact && Math.abs(eurVal) >= 1_000_000 ? 2 : 0,
      }).format(eurVal);
    }
    return formatCurrencyAmount(usdAmount, 'USD', compact);
  };

  const resolveTryFinancials = (item: {
    hourlyMWh: number;
    hourlyGrossRevenueUsd: number;
    estimatedHourlyRevenueTry?: number;
    priceTryPerMWh?: number;
  }) => {
    const hourlyGrossTry =
      item.estimatedHourlyRevenueTry !== undefined && Number.isFinite(item.estimatedHourlyRevenueTry)
        ? item.estimatedHourlyRevenueTry
        : item.priceTryPerMWh !== undefined && Number.isFinite(item.priceTryPerMWh)
          ? Number((item.hourlyMWh * item.priceTryPerMWh).toFixed(2))
          : Number((item.hourlyGrossRevenueUsd * safeUsdToTry).toFixed(2));
    const hourlyNetTry = Number((hourlyGrossTry * (1 - DEFAULT_FARM_OPEX_RATIO)).toFixed(2));
    const dailyGrossTry = Number((hourlyGrossTry * 24).toFixed(2));
    const dailyNetTry = Number((dailyGrossTry * (1 - DEFAULT_FARM_OPEX_RATIO)).toFixed(2));
    return { hourlyGrossTry, hourlyNetTry, dailyGrossTry, dailyNetTry };
  };

  const openModal = () => {
    setProxyDraft(marketProxyUrl);
    setProxyTestResult(null);
    setUploadStatus(null);
    setModalOpen(true);
  };

  const handleTestProxyConnection = async () => {
    setProxyTesting(true);
    try {
      const result = await testMarketProxyConnection(proxyDraft, {
        lat,
        lng,
        usdToTry: safeUsdToTry,
        timeoutMs: 5000,
      });
      setProxyTestResult(result);
    } finally {
      setProxyTesting(false);
    }
  };

  const handleSaveProxyAndMeasure = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = proxyDraft.trim();
    onSaveMarketProxyUrl(cleaned);
    setModalOpen(false);
    if (hasScanned || cleaned.length > 0) {
      onMeasureNearby(undefined, cleaned, manualMarketData);
    }
  };

  const handleManualFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    try {
      let merged = manualMarketData;
      const loadedNames: string[] = [];
      const errors: string[] = [];

      for (const file of files) {
        try {
          const text = await file.text();
          const parsed = parseManualMarketFile(text, file.name, { usdToTry: safeUsdToTry });
          if (!parsed.ok) {
            errors.push(`${file.name}: ${parsed.error}`);
            continue;
          }
          merged = mergeManualMarketData(merged, parsed.data);
          loadedNames.push(file.name);
        } catch {
          errors.push(
            `${file.name}: ${language === 'tr' ? 'Dosya okunamadı.' : 'Could not read file.'}`
          );
        }
      }

      if (loadedNames.length === 0 || !merged) {
        setUploadStatus({
          type: 'err',
          text:
            errors[0] ??
            (language === 'tr' ? 'Dosya okunamadı.' : 'Could not read file.'),
        });
        return;
      }

      onManualMarketDataChange(merged);

      const details: string[] = [];
      if (merged.ptf) {
        details.push(
          `PTF: ₺${merged.ptf.tryPerMWh.toLocaleString('tr-TR', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })} / $${merged.ptf.usdPerMWh.toFixed(2)}/MWh`
        );
      }
      if (merged.nationalRes) {
        details.push(
          language === 'tr'
            ? `RES: ${merged.nationalRes.liveGenerationMw.toLocaleString(locale, {
                maximumFractionDigits: 1,
              })} MW`
            : `Wind: ${merged.nationalRes.liveGenerationMw.toLocaleString(locale, {
                maximumFractionDigits: 1,
              })} MW`
        );
      }
      if (merged.farms.length > 0) {
        details.push(
          language === 'tr'
            ? `${merged.farms.length} santral`
            : `${merged.farms.length} plants`
        );
      }

      const partialWarn =
        errors.length > 0
          ? ` (${language === 'tr' ? 'Atlanan' : 'Skipped'}: ${errors.length})`
          : '';

      setUploadStatus({
        type: 'ok',
        text:
          details.length > 0
            ? `${details.join(' · ')}${partialWarn}`
            : `${loadedNames.join(', ')}${partialWarn}`,
      });

      if (hasScanned) {
        onMeasureNearby(undefined, proxyDraft.trim(), merged);
      }
    } catch {
      setUploadStatus({
        type: 'err',
        text: language === 'tr' ? 'Dosya okunamadı.' : 'Could not read file.',
      });
    }
  };

  const handleClearManualData = () => {
    onManualMarketDataChange(null);
    setUploadStatus(null);
    if (hasScanned) {
      onMeasureNearby(undefined, proxyDraft.trim(), null);
    }
  };

  const handleRemoveSinglePart = (part: 'ptf' | 'res') => {
    const next = removeManualMarketPart(manualMarketData, part);
    onManualMarketDataChange(next);
    setUploadStatus(null);
    if (hasScanned) {
      onMeasureNearby(undefined, proxyDraft.trim(), next);
    }
  };

  const handleRestoreDefaultsClick = async () => {
    if (!onRestoreEmbeddedEpias) return;
    setRestoringDefaults(true);
    setUploadStatus(null);
    try {
      await onRestoreEmbeddedEpias();
    } finally {
      setRestoringDefaults(false);
    }
  };

  // Aggregate live summary metrics across discovered nearby/country farms
  const validMeasurements = nearbyFarms
    .map((f) => measurements[f.id])
    .filter((m): m is LiveFarmMeasurement => Boolean(m && m.status === 'ok'));

  const measuredCapacityMw = nearbyFarms.reduce((acc, f) => {
    const m = measurements[f.id];
    if (!m || m.status !== 'ok') return acc;
    const effCap =
      m.livePowerMW > 0 && m.capacityFactorPct > 0
        ? Math.max(f.mw, m.livePowerMW / (m.capacityFactorPct / 100))
        : Math.max(f.mw, m.livePowerMW);
    return acc + effCap;
  }, 0);
  const totalCapacityMw = nearbyFarms.reduce((acc, f) => acc + f.mw, 0);
  const totalLiveMw = validMeasurements.reduce((acc, m) => acc + m.livePowerMW, 0);
  const avgCfPct =
    measuredCapacityMw > 0
      ? Number(Math.min(100, (totalLiveMw / measuredCapacityMw) * 100).toFixed(1))
      : 0;

  const displayedFarms = nearbyFarms.slice(0, visibleCount);
  const hasMoreFarms = nearbyFarms.length > visibleCount;

  const handleLoadMoreFarms = async () => {
    const nextCount = Math.min(nearbyFarms.length, visibleCount + 18);
    const newlyVisible = nearbyFarms
      .slice(visibleCount, nextCount)
      .filter((f) => !measurements[f.id]);
    setVisibleCount(nextCount);
    if (newlyVisible.length > 0 && onMeasureAdditionalFarms) {
      setLoadingMore(true);
      try {
        await onMeasureAdditionalFarms(newlyVisible);
      } finally {
        setLoadingMore(false);
      }
    }
  };

  const windSamples = validMeasurements
    .map((m) => m.windSpeed100mMs)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  const avgWindMs =
    windSamples.length > 0
      ? Number((windSamples.reduce((a, b) => a + b, 0) / windSamples.length).toFixed(1))
      : null;

  const totalHourlyGrossUsd = validMeasurements.reduce((acc, m) => acc + m.hourlyGrossRevenueUsd, 0);
  const totalDailyGrossUsd = validMeasurements.reduce((acc, m) => acc + m.dailyGrossRevenueUsd, 0);
  const totalDailyNetProfitUsd = validMeasurements.reduce((acc, m) => acc + m.dailyNetProfitUsd, 0);
  const totalTrySummary = validMeasurements.reduce(
    (acc, m) => {
      const tr = resolveTryFinancials(m);
      return {
        hourlyGrossTry: acc.hourlyGrossTry + tr.hourlyGrossTry,
        dailyGrossTry: acc.dailyGrossTry + tr.dailyGrossTry,
        dailyNetTry: acc.dailyNetTry + tr.dailyNetTry,
      };
    },
    { hourlyGrossTry: 0, dailyGrossTry: 0, dailyNetTry: 0 }
  );

  // National EPİAŞ RES live revenue calculation (using matched Tarih+Saat PTF or fallback latest valid PTF)
  const effectiveNationalTryPerMWh = epiasPtf
    ? (epiasNationalRes?.matchedPtfTryPerMWh ?? displayedTryPerMWh)
    : displayedTryPerMWh;
  const effectiveNationalUsdPerMWh = epiasPtf
    ? (epiasNationalRes?.matchedPtfUsdPerMWh ?? electricityPriceUsdMWh)
    : electricityPriceUsdMWh;

  const nationalResFinancials = epiasNationalRes
    ? (() => {
        const hourlyGrossUsd = Number(
          (epiasNationalRes.liveGenerationMw * effectiveNationalUsdPerMWh).toFixed(2)
        );
        const dailyGrossUsd = Number((hourlyGrossUsd * 24).toFixed(2));
        const hourlyNetUsd = Number((hourlyGrossUsd * (1 - DEFAULT_FARM_OPEX_RATIO)).toFixed(2));
        const dailyNetUsd = Number((dailyGrossUsd * (1 - DEFAULT_FARM_OPEX_RATIO)).toFixed(2));
        const hourlyGrossTry = Number(
          (epiasNationalRes.liveGenerationMw * effectiveNationalTryPerMWh).toFixed(2)
        );
        const hourlyNetTry = Number((hourlyGrossTry * (1 - DEFAULT_FARM_OPEX_RATIO)).toFixed(2));
        const dailyGrossTry = Number((hourlyGrossTry * 24).toFixed(2));
        const dailyNetTry = Number((dailyGrossTry * (1 - DEFAULT_FARM_OPEX_RATIO)).toFixed(2));
        return {
          hourlyGrossUsd,
          dailyGrossUsd,
          hourlyNetUsd,
          dailyNetUsd,
          hourlyGrossTry,
          hourlyNetTry,
          dailyGrossTry,
          dailyNetTry,
        };
      })()
    : null;

  const uploadedPtfFileName = manualMarketData?.ptf
    ? (manualMarketData.ptfFileName ?? manualMarketData.ptf.fileName ?? manualMarketData.fileName)
    : null;
  const uploadedResFileName =
    manualMarketData && (manualMarketData.nationalRes || manualMarketData.farms.length > 0)
      ? (manualMarketData.resFileName ??
        manualMarketData.nationalRes?.fileName ??
        manualMarketData.fileName)
      : null;

  const sourceBadgeLabel =
    activeSource === 'market_proxy'
      ? language === 'tr'
        ? 'Canlı: EPİAŞ / Piyasa Proxy'
        : 'Live: EPİAŞ / Market Proxy'
      : activeSource === 'manual_upload'
        ? language === 'tr'
          ? 'EPİAŞ / Manuel Piyasa Verisi'
          : 'EPİAŞ / Manual Market Data'
        : language === 'tr'
          ? 'Canlı: Open-Meteo 100m Rüzgar'
          : 'Live: Open-Meteo 100m Wind';

  const sourceBadgeClass =
    activeSource === 'market_proxy'
      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300'
      : activeSource === 'manual_upload'
        ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
        : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300';

  const updatedTimeText = updatedAtIso
    ? new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
        new Date(updatedAtIso)
      )
    : null;

  return (
    <section
      className="mt-8 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-xs"
      data-testid="nearby-wind-farms-panel"
    >
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/70 flex items-center justify-center shrink-0">
              <Globe2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            </div>
            <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {language === 'tr'
                ? 'Küresel Aktif Rüzgar Santrali Canlı Ölçüm Motoru'
                : 'Global Operating Wind Farm Live Radar'}
            </h2>
            <span
              data-testid="nearby-source-badge"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-semibold ${sourceBadgeClass}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" aria-hidden="true" />
              <span>{sourceBadgeLabel}</span>
              {updatedTimeText && <span className="opacity-70 font-mono">· {updatedTimeText}</span>}
            </span>

            {/* EPİAŞ Real PTF Active Badge */}
            {epiasPtf && (
              <span
                data-testid="epias-real-ptf-badge"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border bg-cyan-50 dark:bg-sky-950/60 border-cyan-200 dark:border-sky-700 text-[#073b4c] dark:text-sky-200 text-[11px] font-semibold"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                <span>
                  {language === 'tr' ? 'EPİAŞ Gerçek PTF Aktif' : 'EPİAŞ Real PTF Active'}
                </span>
                <span className="font-mono text-[10px] opacity-85">
                  · ₺{epiasPtf.tryPerMWh.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {language === 'tr'
              ? `${datasetStats.countryCount} ülke · ${datasetStats.totalCount.toLocaleString(locale)} aktif rüzgar santrali veritabanı · Seçili koordinat (${lat.toFixed(3)}°, ${lng.toFixed(3)}°) çevresi anlık 100m rüzgar ve gelir hesabı.`
              : `${datasetStats.countryCount} countries · ${datasetStats.totalCount.toLocaleString(locale)} operating wind farms database · Real-time 100m wind & revenue radar around (${lat.toFixed(3)}°, ${lng.toFixed(3)}°).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Live FX Rate Pill + Refresh */}
          <div
            data-testid="panel-live-fx"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-200"
          >
            <Coins className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
            <span>
              1$=₺{fxRates.usdToTry.toFixed(2)} · 1€=₺{fxRates.eurToTry.toFixed(2)}
            </span>
            <button
              type="button"
              onClick={() => void onRefreshFxRates(true)}
              disabled={fxRates.loading}
              aria-label={language === 'tr' ? 'Döviz kurlarını yenile' : 'Refresh exchange rates'}
              title={
                fxRates.source === 'live_api'
                  ? `${language === 'tr' ? 'Canlı API kuru' : 'Live API FX'} (${fxRates.updatedDate ?? ''})`
                  : language === 'tr'
                    ? 'Referans kur (yenilemek için tıklayın)'
                    : 'Reference FX (click to refresh)'
              }
              className="p-0.5 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 ${fxRates.loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>

          {/* Market Proxy / Manual API Settings Button */}
          <button
            type="button"
            onClick={openModal}
            data-testid="market-api-settings-btn"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#08829c]/60 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
            <span>{language === 'tr' ? 'Canlı Piyasa API Ayarı' : 'Live Market API Settings'}</span>
            {(marketProxyUrl.trim() || manualMarketData || epiasPtf) && (
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" aria-hidden="true" />
            )}
          </button>

          {/* Primary Measure Button */}
          <button
            type="button"
            onClick={() => onMeasureNearby()}
            disabled={loading}
            data-testid="panel-measure-nearby-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-65 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:cursor-wait whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {loading
                ? language === 'tr'
                  ? 'Canlı Ölçülüyor...'
                  : 'Measuring Live...'
                : language === 'tr'
                  ? 'Yakındaki Santralleri Canlı Ölç'
                  : 'Measure Nearby Farms Live'}
            </span>
          </button>
        </div>
      </div>

      {/* Filter & Editable Regional Electricity Unit Price Toolbar */}
      <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl bg-slate-50/90 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 px-3.5 sm:px-4 py-3">
        {/* Radius Selector */}
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            {language === 'tr' ? 'Tarama Yarıçapı:' : 'Scan Radius:'}
          </span>
          <div
            className="inline-flex flex-wrap items-center rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 p-0.5 font-mono text-[11px] sm:text-xs max-w-full"
            role="group"
            aria-label={language === 'tr' ? 'Tarama yarıçapı seçici' : 'Scan radius selector'}
          >
            {NEARBY_RADIUS_OPTIONS.map((r) => {
              const active = radiusKm === r;
              return (
                <button
                  key={String(r)}
                  type="button"
                  onClick={() => onRadiusChange(r)}
                  aria-pressed={active}
                  data-testid={`panel-radius-${r}-btn`}
                  className={`px-2 sm:px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-emerald-600 text-white dark:bg-emerald-400 dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {formatScanRadiusLabel(r, language)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Editable Regional Electricity Price ($/MWh + TL/MWh) + Regional Quick Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="regional-mwh-price"
            className="text-xs font-semibold text-slate-600 dark:text-slate-300"
          >
            {language === 'tr' ? 'Bölgesel Elektrik Fiyatı:' : 'Regional Power Price:'}
          </label>
          <div
            className={`inline-flex items-center rounded-lg border bg-white dark:bg-slate-950 overflow-hidden ${
              epiasPtf
                ? 'border-[#08829c] dark:border-sky-400 ring-1 ring-[#08829c]/20 dark:ring-sky-400/20'
                : 'border-slate-200 dark:border-slate-700'
            }`}
          >
            <span className="px-2 text-xs font-mono text-slate-500 dark:text-slate-400">$</span>
            <input
              id="regional-mwh-price"
              type="number"
              min={5}
              max={600}
              step={0.01}
              value={electricityPriceUsdMWh}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (Number.isFinite(v) && v >= 0 && v <= 1000) {
                  onElectricityPriceChange(v);
                }
              }}
              data-testid="regional-price-input"
              className="w-18 py-1 bg-transparent font-mono text-xs font-bold text-slate-900 dark:text-white focus:outline-none text-right pr-1"
            />
            <span className="px-2 py-1 bg-slate-100 dark:bg-slate-900 text-[11px] font-mono text-slate-500 dark:text-slate-400 border-l border-slate-200 dark:border-slate-700">
              /MWh
            </span>
          </div>

          {/* Live TL/MWh Readout synced with EPİAŞ PTF or FX */}
          <span
            data-testid="regional-price-try-readout"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border font-mono text-[11px] font-semibold tabular-nums ${
              epiasPtf
                ? 'bg-cyan-50 dark:bg-sky-950/60 border-cyan-200 dark:border-sky-800 text-[#073b4c] dark:text-sky-200'
                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
            }`}
            title={
              epiasPtf?.observedAt
                ? `EPİAŞ PTF (${epiasPtf.observedAt})`
                : language === 'tr'
                  ? 'Güncel TL/MWh karşılığı'
                  : 'Current TRY/MWh equivalent'
            }
          >
            ₺
            {displayedTryPerMWh.toLocaleString('tr-TR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
            /MWh
          </span>

          <div className="hidden sm:flex items-center gap-1">
            {REGIONAL_PRICE_PRESETS.map((preset) => {
              const isSelected =
                !epiasPtf && Math.abs(electricityPriceUsdMWh - preset.priceUsdPerMWh) < 0.5;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onElectricityPriceChange(preset.priceUsdPerMWh)}
                  className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-50 dark:bg-sky-950/60 border-[#08829c] dark:border-sky-400 text-[#073b4c] dark:text-sky-200 font-semibold'
                      : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                  }`}
                >
                  {language === 'tr' ? preset.labelTr : preset.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Gentle Proxy Fallback Info */}
      {proxyFallbackUsed && (
        <div
          role="status"
          data-testid="proxy-fallback-notice"
          className="mt-3 rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>
            {language === 'tr'
              ? 'Özel Piyasa Proxy adresine erişilemediği için otomatik olarak Open-Meteo 100m canlı rüzgar verisine geçildi.'
              : 'Custom Market Proxy could not be reached; automatically fell back to Open-Meteo 100m live wind.'}
          </span>
        </div>
      )}

      {/* EPİAŞ National RES Live Generation & Revenue Strip (from uploaded EPİAŞ RES CSV/JSON or Proxy) */}
      {epiasNationalRes && nationalResFinancials && (
        <div
          data-testid="epias-national-res-card"
          className="mt-4 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/40 dark:bg-indigo-950/25 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-indigo-200/60 dark:border-indigo-800/50">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200 text-[11px] font-semibold">
                <Radio className="w-3 h-3" aria-hidden="true" />
                <span>
                  {epiasNationalRes.source === 'epias_proxy'
                    ? language === 'tr'
                      ? 'EPİAŞ 10dk Canlı Türkiye RES'
                      : 'EPİAŞ Live 10m National Wind'
                    : language === 'tr'
                      ? 'EPİAŞ Gerçek Türkiye RES Verisi'
                      : 'EPİAŞ Real National Wind Data'}
                </span>
              </span>
              {epiasNationalRes.matchedSlotKey && !epiasNationalRes.usedLatestPtfFallback ? (
                <span
                  data-testid="epias-matched-date-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 font-mono text-[10px] font-semibold text-emerald-800 dark:text-emerald-200"
                >
                  {language === 'tr' ? 'Eşleşen Veri:' : 'Matched:'}{' '}
                  {epiasNationalRes.matchedSlotKey}
                </span>
              ) : epiasNationalRes.usedLatestPtfFallback ? (
                <span
                  data-testid="epias-matched-date-badge"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 font-mono text-[10px] font-semibold text-amber-800 dark:text-amber-200"
                >
                  {language === 'tr' ? 'Üretim:' : 'Gen:'} {epiasNationalRes.observedAt ?? '—'} ·{' '}
                  {language === 'tr' ? 'En Güncel PTF:' : 'Latest PTF:'}{' '}
                  {epiasNationalRes.ptfObservedAt ?? epiasPtf?.observedAt ?? 'Aktif'}
                </span>
              ) : epiasNationalRes.observedAt ? (
                <span
                  data-testid="epias-matched-date-badge"
                  className="font-mono text-[11px] text-slate-500 dark:text-slate-400"
                >
                  {epiasNationalRes.observedAt}
                </span>
              ) : null}
            </div>
            <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
              {language === 'tr' ? 'Birim Fiyat:' : 'Unit Price:'} ₺
              {effectiveNationalTryPerMWh.toLocaleString('tr-TR', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              (${effectiveNationalUsdPerMWh.toFixed(2)}/MWh)
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-lg bg-white/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Türkiye Geneli RES Üretimi' : 'National Wind Output'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-base font-bold text-emerald-700 dark:text-emerald-300">
                {epiasNationalRes.liveGenerationMw.toLocaleString(locale, {
                  maximumFractionDigits: 1,
                })}{' '}
                MW
              </p>
              <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                {epiasNationalRes.liveGenerationMw.toLocaleString(locale, {
                  maximumFractionDigits: 1,
                })}{' '}
                MWh / {language === 'tr' ? 'saat' : 'hr'}
              </p>
            </div>

            <div className="rounded-lg bg-white/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3">
              {epiasNationalRes.forecastMw !== undefined ? (
                <>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'EPİAŞ RES Tahmini / Sapma' : 'EPİAŞ Forecast / Delta'}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                    {epiasNationalRes.forecastMw.toLocaleString(locale, {
                      maximumFractionDigits: 1,
                    })}{' '}
                    MW
                  </p>
                  {epiasNationalRes.deviationMw !== undefined && (
                    <p
                      className={`text-[10px] font-mono font-semibold ${
                        epiasNationalRes.deviationMw >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {epiasNationalRes.deviationMw >= 0 ? '+' : ''}
                      {epiasNationalRes.deviationMw.toLocaleString(locale, {
                        maximumFractionDigits: 1,
                      })}{' '}
                      MW {language === 'tr' ? 'sapma' : 'delta'}
                    </p>
                  )}
                </>
              ) : epiasNationalRes.windSharePct !== undefined && epiasNationalRes.totalGenerationMw ? (
                <>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Türkiye Üretiminde RES Payı' : 'Wind Share of National Grid'}
                  </p>
                  <p
                    data-testid="epias-wind-share-value"
                    className="mt-1 font-mono tabular-nums text-base font-bold text-[#08829c] dark:text-sky-400"
                  >
                    %{epiasNationalRes.windSharePct.toLocaleString(locale, {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                  </p>
                  <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                    {language === 'tr' ? 'Toplam:' : 'Total:'}{' '}
                    {Math.round(epiasNationalRes.totalGenerationMw).toLocaleString(locale)} MW
                    {epiasNationalRes.averageGenerationMw
                      ? ` · ${language === 'tr' ? 'Ort:' : 'Avg:'} ${Math.round(
                          epiasNationalRes.averageGenerationMw
                        ).toLocaleString(locale)} MW`
                      : ''}
                  </p>
                </>
              ) : epiasNationalRes.averageGenerationMw !== undefined ? (
                <>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Dönem Ort. / Pik RES' : 'Period Avg / Peak Wind'}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                    {epiasNationalRes.averageGenerationMw.toLocaleString(locale, {
                      maximumFractionDigits: 1,
                    })}{' '}
                    MW
                  </p>
                  {epiasNationalRes.peakGenerationMw !== undefined && (
                    <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {language === 'tr' ? 'Pik:' : 'Peak:'}{' '}
                      {epiasNationalRes.peakGenerationMw.toLocaleString(locale, {
                        maximumFractionDigits: 1,
                      })}{' '}
                      MW
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Veri Kaydı' : 'Data Rows'}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-base font-bold text-slate-900 dark:text-white">
                    {epiasNationalRes.rowCount ?? 1} {language === 'tr' ? 'saat' : 'hrs'}
                  </p>
                </>
              )}
            </div>

            <div className="rounded-lg bg-white/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Saatlik Brüt Piyasa Geliri' : 'Hourly Gross Market Rev'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {currency === 'TRY'
                  ? formatTry(nationalResFinancials.hourlyGrossTry, true)
                  : formatPanelMoney(nationalResFinancials.hourlyGrossUsd, undefined, true)}
              </p>
              <p className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                {language === 'tr' ? 'Net:' : 'Net:'}{' '}
                {currency === 'TRY'
                  ? formatTry(nationalResFinancials.hourlyNetTry, true)
                  : formatPanelMoney(nationalResFinancials.hourlyNetUsd, undefined, true)}
              </p>
            </div>

            <div className="rounded-lg bg-white/90 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 p-3">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Günlük Brüt / Tahmini Net Kâr' : 'Daily Gross / Est. Net'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {currency === 'TRY'
                  ? formatTry(nationalResFinancials.dailyGrossTry, true)
                  : formatPanelMoney(nationalResFinancials.dailyGrossUsd, undefined, true)}
              </p>
              <p className="text-[10px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                {language === 'tr' ? 'Net:' : 'Net:'}{' '}
                {currency === 'TRY'
                  ? formatTry(nationalResFinancials.dailyNetTry, true)
                  : formatPanelMoney(nationalResFinancials.dailyNetUsd, undefined, true)}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* EPİAŞ Direct Plant Generation / Proxy farms[] Cards (for plants outside current radius or pre-scan) */}
      {extraMarketFarms.length > 0 && (
        <div
          data-testid="epias-direct-farms-section"
          className="mt-4 rounded-xl border border-cyan-200/80 dark:border-sky-800/70 bg-cyan-50/35 dark:bg-sky-950/20 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-cyan-200/60 dark:border-sky-800/50">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
              <span>
                {language === 'tr'
                  ? `EPİAŞ Gerçek Santral Üretim ve Gelir Kartları (${extraMarketFarms.length})`
                  : `EPİAŞ Real Plant Generation & Revenue Cards (${extraMarketFarms.length})`}
              </span>
            </h3>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
              {epiasPtf
                ? `PTF ₺${epiasPtf.tryPerMWh.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/MWh`
                : `$${electricityPriceUsdMWh.toFixed(2)}/MWh`}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {extraMarketFarms.slice(0, 9).map((ef, idx) => {
              const liveMw = ef.livePowerMW ?? 0;
              const capMw = ef.capacityMw && ef.capacityMw > 0 ? ef.capacityMw : Math.max(liveMw, 1);
              const priceUsd = ef.priceUsdPerMWh ?? electricityPriceUsdMWh;
              const overrideGrossUsd =
                ef.estimatedHourlyRevenueTry !== undefined
                  ? ef.estimatedHourlyRevenueTry / safeUsdToTry
                  : undefined;
              const calc = computeFinancialsFromLivePower(
                capMw,
                liveMw,
                priceUsd,
                DEFAULT_FARM_OPEX_RATIO,
                overrideGrossUsd
              );
              const efTry = resolveTryFinancials({
                hourlyMWh: calc.hourlyMWh,
                hourlyGrossRevenueUsd: calc.hourlyGrossRevenueUsd,
                estimatedHourlyRevenueTry: ef.estimatedHourlyRevenueTry,
                priceTryPerMWh: ef.priceTryPerMWh ?? epiasPtf?.tryPerMWh,
              });

              return (
                <article
                  key={`${ef.name}-${idx}`}
                  data-testid="epias-direct-farm-card"
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/75 p-3.5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {ef.name}
                      </h4>
                      <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                        {ef.capacityMw
                          ? `${ef.capacityMw} MW ${language === 'tr' ? 'Kurulu' : 'Installed'}`
                          : language === 'tr'
                            ? 'EPİAŞ Gerçek Ölçüm'
                            : 'EPİAŞ Real Feed'}
                        {ef.observedAt ? ` · ${ef.observedAt}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                      {calc.hourlyMWh.toFixed(2)} MWh/s
                    </span>
                  </div>

                  {ef.forecastMW !== undefined && (
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      <span>{language === 'tr' ? 'EPİAŞ Tahmin:' : 'EPİAŞ Forecast:'}</span>
                      <span>{ef.forecastMW.toFixed(2)} MW</span>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="rounded-md bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {language === 'tr' ? 'Saatlik Brüt / Net' : 'Hourly Gross / Net'}
                      </p>
                      <p className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatPanelMoney(calc.hourlyGrossRevenueUsd, efTry.hourlyGrossTry)}
                      </p>
                      <p className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Net: {formatPanelMoney(calc.hourlyNetProfitUsd, efTry.hourlyNetTry)}
                      </p>
                    </div>
                    <div className="rounded-md bg-slate-50 dark:bg-slate-900/70 px-2.5 py-1.5">
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {language === 'tr' ? 'Günlük Brüt / Net' : 'Daily Gross / Net'}
                      </p>
                      <p className="font-mono font-bold text-slate-900 dark:text-white">
                        {formatPanelMoney(calc.dailyGrossRevenueUsd, efTry.dailyGrossTry)}
                      </p>
                      <p className="font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Net: {formatPanelMoney(calc.dailyNetProfitUsd, efTry.dailyNetTry)}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div
          className="mt-5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-8 flex flex-col items-center justify-center text-center gap-2.5"
          data-testid="nearby-loading-state"
        >
          <Loader2 className="w-7 h-7 text-emerald-600 dark:text-emerald-400 animate-spin" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
            {language === 'tr'
              ? `${datasetStats.totalCount.toLocaleString(locale)} küresel santral taranıyor ve anlık 100m rüzgar verileri çekiliyor...`
              : `Scanning ${datasetStats.totalCount.toLocaleString(locale)} global wind farms and fetching live 100m wind data...`}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {radiusKm === 'all_turkey'
              ? language === 'tr'
                ? 'Tüm Türkiye aktif RES veritabanı taranıyor'
                : 'Scanning all operating wind farms across Türkiye'
              : `${siteTitle} · ${radiusKm} km ${language === 'tr' ? 'yarıçap' : 'radius'}`}
          </p>
        </div>
      )}

      {/* Idle State (Before First Scan) */}
      {!loading && !hasScanned && !error && (
        <div className="mt-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/35 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {language === 'tr'
                ? 'Dünyanın herhangi bir noktasındaki veya tüm Türkiye’deki gerçek santralleri canlı ölçün'
                : 'Measure real operating wind farms live anywhere on Earth or across all Türkiye'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
              {language === 'tr'
                ? 'Haritada bir konum seçin veya "Tüm Türkiye" seçeneğini aktif edip "Yakındaki Santralleri Canlı Ölç" butonuna basın. Aktif santrallerin anlık 100m rüzgarı, tahmini türbin sınıfı, MW üretimi, kapasite faktörü ve güncel döviz kuruyla saatlik/günlük geliri canlı hesaplanır.'
                : 'Pick any location on the map or select "All Türkiye" and click "Measure Nearby Farms Live" to see live 100m wind speed, real-time MW output, capacity factor, and hourly/daily revenue at live FX rates.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onMeasureNearby()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-400 dark:hover:bg-emerald-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Activity className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === 'tr' ? 'Şimdi Canlı Tara' : 'Scan Live Now'}</span>
          </button>
        </div>
      )}

      {/* Empty Radius State */}
      {!loading && hasScanned && nearbyFarms.length === 0 && !error && (
        <div
          className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/40 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          data-testid="nearby-empty-state"
        >
          <div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {radiusKm === 'all_turkey'
                ? language === 'tr'
                  ? 'Türkiye kapsamında kayıtlı aktif rüzgar santrali bulunamadı.'
                  : 'No operating wind farms found across Türkiye.'
                : language === 'tr'
                  ? `${radiusKm} km yarıçapında kayıtlı aktif rüzgar santrali bulunamadı.`
                  : `No operating wind farms found within ${radiusKm} km.`}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {language === 'tr'
                ? 'Tarama yarıçapını büyütebilir, "Tüm Türkiye" seçeneğini seçebilir veya haritada farklı bir rüzgar koridoru tıklayabilirsiniz.'
                : 'Try expanding the scan radius, selecting "All Türkiye", or picking another wind corridor on the map.'}
            </p>
          </div>
          {radiusKm !== 'all_turkey' && (
            <button
              type="button"
              onClick={() => {
                const nextScope: NearbyRadiusKm = radiusKm < 250 ? 250 : 'all_turkey';
                onRadiusChange(nextScope);
                onMeasureNearby(nextScope);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#08829c] hover:bg-[#066b80] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <span>
                {radiusKm < 250
                  ? language === 'tr'
                    ? '250 km ile Yeniden Tara'
                    : 'Rescan at 250 km'
                  : language === 'tr'
                    ? 'Tüm Türkiye’yi Tara'
                    : 'Scan All Türkiye'}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Live Results: Summary KPI Strip + Nearby Farm Cards */}
      {!loading && hasScanned && nearbyFarms.length > 0 && (
        <div className="mt-5 space-y-5" data-testid="nearby-results-container">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/65 border border-slate-200/80 dark:border-slate-800 p-3.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {radiusKm === 'all_turkey'
                  ? language === 'tr'
                    ? 'Tüm Türkiye Aktif RES'
                    : 'All Türkiye Operating Farms'
                  : language === 'tr'
                    ? 'Yakındaki Aktif Santral'
                    : 'Nearby Operating Farms'}
              </p>
              <p
                data-testid="nearby-total-count-kpi"
                className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-slate-900 dark:text-white"
              >
                {nearbyFarms.length.toLocaleString(locale)}{' '}
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  · {Math.round(totalCapacityMw).toLocaleString(locale)} MW
                </span>
              </p>
              {validMeasurements.length < nearbyFarms.length && (
                <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                  {radiusKm === 'all_turkey'
                    ? language === 'tr'
                      ? `En büyük ${validMeasurements.length} santral canlı ölçüldü`
                      : `Top ${validMeasurements.length} largest measured live`
                    : language === 'tr'
                      ? `En yakın ${validMeasurements.length} santral canlı ölçüldü`
                      : `Closest ${validMeasurements.length} farms measured live`}
                </p>
              )}
            </div>

            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/70 p-3.5">
              <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                {language === 'tr' ? 'Anlık Toplam Üretim' : 'Combined Live Output'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-emerald-700 dark:text-emerald-300">
                {totalLiveMw.toFixed(1)} MW{' '}
                <span className="text-xs font-medium opacity-80">
                  ({totalLiveMw.toFixed(1)} MWh/s)
                </span>
              </p>
            </div>

            <div className="rounded-xl bg-cyan-50/70 dark:bg-sky-950/35 border border-cyan-200/80 dark:border-sky-800/70 p-3.5">
              <p className="text-[11px] font-medium text-[#073b4c] dark:text-sky-300">
                {language === 'tr' ? 'Ortalama Canlı CF / Rüzgar' : 'Avg Live CF / 100m Wind'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-base sm:text-lg font-bold text-[#08829c] dark:text-sky-300">
                %{avgCfPct.toFixed(1)}{' '}
                {avgWindMs !== null && (
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    · {avgWindMs.toFixed(1)} m/s
                  </span>
                )}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50/90 dark:bg-slate-900/65 border border-slate-200/80 dark:border-slate-800 p-3.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Günlük Brüt Gelir / Net Kâr' : 'Daily Gross Rev / Net Profit'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                {formatPanelMoney(totalDailyGrossUsd, totalTrySummary.dailyGrossTry, true)}{' '}
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  / {formatPanelMoney(totalDailyNetProfitUsd, totalTrySummary.dailyNetTry, true)}
                </span>
              </p>
              <p className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Saatlik Brüt:' : 'Hourly Gross:'}{' '}
                {formatPanelMoney(totalHourlyGrossUsd, totalTrySummary.hourlyGrossTry)}
              </p>
            </div>
          </div>

          {/* Nearby Wind Farm Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {displayedFarms.map((farm) => {
              const m = measurements[farm.id];
              const isOk = m && m.status === 'ok';
              const cf = isOk ? m.capacityFactorPct : 0;
              const cfBarColor =
                cf >= 45
                  ? 'bg-emerald-500'
                  : cf >= 20
                    ? 'bg-[#08829c] dark:bg-sky-400'
                    : 'bg-amber-500';

              const localizedName = formatWindFarmDisplayName(farm.n, language);
              const localizedProvince = formatWindFarmProvince(farm.p, language);
              const localizedCountry = formatWindFarmCountry(farm.c, language);
              const locationLabel = localizedProvince
                ? `${localizedProvince}, ${localizedCountry}`
                : localizedCountry;
              const ownerInfo = parseWindFarmOwner(farm.o, language);
              const engDetails = estimateFarmEngineeringDetails(
                farm.mw,
                isOk ? m.livePowerMW : null
              );
              const coordLabel =
                language === 'tr'
                  ? `${Math.abs(farm.lat).toFixed(3)}°${farm.lat >= 0 ? 'K' : 'G'}, ${Math.abs(farm.lng).toFixed(3)}°${farm.lng >= 0 ? 'D' : 'B'}`
                  : `${Math.abs(farm.lat).toFixed(3)}°${farm.lat >= 0 ? 'N' : 'S'}, ${Math.abs(farm.lng).toFixed(3)}°${farm.lng >= 0 ? 'E' : 'W'}`;

              return (
                <article
                  key={farm.id}
                  data-testid="nearby-farm-card"
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 p-4 flex flex-col justify-between gap-3 hover:border-emerald-400/60 dark:hover:border-emerald-500/50 transition-colors"
                >
                  <div>
                    {/* Title, Location, Coordinates & Distance */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          data-testid="nearby-farm-title"
                          className="text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2"
                          title={localizedName}
                        >
                          {localizedName}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300 truncate">
                          {locationLabel}
                        </p>
                        <p className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          {coordLabel}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-[11px] font-semibold px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                        {farm.distanceKm} km
                      </span>
                    </div>

                    {/* Detailed Technical Specifications (Capacity, Scale, Est. Turbines, Operator) */}
                    <div className="mt-2.5 rounded-lg bg-white/75 dark:bg-slate-950/55 border border-slate-200/75 dark:border-slate-800/80 px-3 py-2 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          {language === 'tr' ? 'Kurulu Güç / Ölçek' : 'Capacity / Scale'}
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white text-right">
                          {farm.mw} MW{' '}
                          <span className="font-sans text-[10px] font-semibold text-[#08829c] dark:text-sky-400">
                            · {language === 'tr' ? engDetails.scaleLabelTr : engDetails.scaleLabelEn}
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400">
                          {language === 'tr' ? 'Tahmini Türbin Parkı' : 'Est. Turbine Fleet'}
                        </span>
                        <span className="font-mono text-slate-700 dark:text-slate-200 text-right">
                          ~{engDetails.estimatedTurbineCount}{' '}
                          {language === 'tr' ? 'Türbin' : 'Turbines'}{' '}
                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            ({language === 'tr' ? engDetails.turbineClassTr : engDetails.turbineClassEn})
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 shrink-0">
                          {language === 'tr' ? 'İşletmeci / Yatırımcı' : 'Operator / Owner'}
                        </span>
                        <span
                          className="text-slate-700 dark:text-slate-200 font-medium truncate max-w-[195px] text-right"
                          title={farm.o || ownerInfo.operator}
                        >
                          {ownerInfo.operator}
                          {ownerInfo.sharePct !== null && (
                            <span className="ml-1 font-mono text-[10px] text-emerald-700 dark:text-emerald-400">
                              (%{ownerInfo.sharePct})
                            </span>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Live Wind, Power Output & Capacity Factor Bar */}
                    <div className="mt-2.5 rounded-lg bg-white dark:bg-slate-950/75 border border-slate-200/80 dark:border-slate-800 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 font-mono font-semibold text-slate-700 dark:text-slate-200">
                          <Wind className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                          {isOk && m.windSpeed100mMs !== null
                            ? `${m.windSpeed100mMs.toFixed(1)} m/s (100m)`
                            : m?.epiasMatched
                              ? language === 'tr'
                                ? 'EPİAŞ Gerçek Üretim'
                                : 'EPİAŞ Real Output'
                              : language === 'tr'
                                ? 'Piyasa Ölçümü'
                                : 'Market Feed'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                          {isOk ? `${m.livePowerMW.toFixed(1)} MW` : '—'}
                        </span>
                      </div>

                      {isOk && m.forecastMW !== undefined && (
                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          <span>{language === 'tr' ? 'EPİAŞ Tahmin:' : 'EPİAŞ Forecast:'}</span>
                          <span>{m.forecastMW.toFixed(1)} MW</span>
                        </div>
                      )}

                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="text-slate-500 dark:text-slate-400">
                            {language === 'tr' ? 'Anlık Kapasite Faktörü' : 'Live Capacity Factor'}
                          </span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white">
                            {isOk ? `%${m.capacityFactorPct.toFixed(1)}` : '—'}
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${cfBarColor}`}
                            style={{ width: `${Math.min(100, Math.max(0, cf))}%` }}
                          />
                        </div>
                      </div>

                      {/* Daily MWh, Equivalent Households & CO2 Offset */}
                      {isOk && engDetails.dailyMWh !== null && (
                        <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800/80 grid grid-cols-3 gap-1.5 text-[10px] font-mono tabular-nums text-center">
                          <div className="rounded bg-slate-50 dark:bg-slate-900/70 px-1.5 py-1">
                            <p className="text-slate-400 font-sans">
                              {language === 'tr' ? 'Günlük Üretim' : 'Daily Est.'}
                            </p>
                            <p className="font-bold text-slate-800 dark:text-slate-100">
                              {Math.round(engDetails.dailyMWh).toLocaleString(locale)} MWh
                            </p>
                          </div>
                          <div className="rounded bg-slate-50 dark:bg-slate-900/70 px-1.5 py-1">
                            <p className="text-slate-400 font-sans">
                              {language === 'tr' ? 'Eşdeğer Hane' : 'Eq. Homes'}
                            </p>
                            <p className="font-bold text-[#08829c] dark:text-sky-400">
                              ~{(engDetails.equivalentHomes ?? 0).toLocaleString(locale)}
                            </p>
                          </div>
                          <div className="rounded bg-slate-50 dark:bg-slate-900/70 px-1.5 py-1">
                            <p className="text-slate-400 font-sans">
                              {language === 'tr' ? 'CO₂ Tasarrufu' : 'CO₂ Saved'}
                            </p>
                            <p className="font-bold text-emerald-700 dark:text-emerald-400">
                              {Math.round(engDetails.dailyCo2Tons ?? 0).toLocaleString(locale)}{' '}
                              {language === 'tr' ? 't/gün' : 't/day'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Revenue & Net Profit Grid */}
                    {isOk && (() => {
                      const mTry = resolveTryFinancials(m);
                      return (
                        <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-lg bg-white/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/90 px-2.5 py-2">
                            <p className="text-slate-500 dark:text-slate-400">
                              {language === 'tr' ? 'Saatlik Brüt / Net' : 'Hourly Gross / Net'}
                            </p>
                            <p className="mt-0.5 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                              {formatPanelMoney(m.hourlyGrossRevenueUsd, mTry.hourlyGrossTry)}
                            </p>
                            <p className="font-mono tabular-nums text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              {language === 'tr' ? 'Net:' : 'Net:'}{' '}
                              {formatPanelMoney(m.hourlyNetProfitUsd, mTry.hourlyNetTry)}
                            </p>
                          </div>

                          <div className="rounded-lg bg-white/80 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800/90 px-2.5 py-2">
                            <p className="text-slate-500 dark:text-slate-400">
                              {language === 'tr' ? 'Günlük Brüt / Net' : 'Daily Gross / Net'}
                            </p>
                            <p className="mt-0.5 font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                              {formatPanelMoney(m.dailyGrossRevenueUsd, mTry.dailyGrossTry)}
                            </p>
                            <p className="font-mono tabular-nums text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              {language === 'tr' ? 'Net:' : 'Net:'}{' '}
                              {formatPanelMoney(m.dailyNetProfitUsd, mTry.dailyNetTry)}
                            </p>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[11px]">
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {isOk
                        ? m.source === 'market_proxy'
                          ? 'EPİAŞ / Piyasa Proxy'
                          : m.source === 'manual_upload'
                            ? m.epiasMatched
                              ? 'EPİAŞ Gerçek Veri'
                              : 'Manuel Veri'
                            : epiasPtf
                              ? 'Open-Meteo 100m · EPİAŞ PTF'
                              : 'Open-Meteo 100m'
                        : language === 'tr'
                          ? 'Ölçüm bekleniyor'
                          : 'Awaiting live feed'}
                    </span>

                    <button
                      type="button"
                      onClick={() => onFocusFarmLocation(farm)}
                      className="inline-flex items-center gap-1 font-semibold text-[#08829c] dark:text-sky-400 hover:underline cursor-pointer"
                    >
                      <Crosshair className="w-3 h-3" aria-hidden="true" />
                      <span>{language === 'tr' ? 'Haritada Seç' : 'Focus on Map'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Load More Button for All Türkiye / Large Result Sets */}
          {hasMoreFarms && (
            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={() => void handleLoadMoreFarms()}
                disabled={loadingMore}
                data-testid="nearby-load-more-btn"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-500/60 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
              >
                {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                <span>
                  {language === 'tr'
                    ? `Daha Fazla Santral Göster (${displayedFarms.length}/${nearbyFarms.length})`
                    : `Show More Farms (${displayedFarms.length}/${nearbyFarms.length})`}
                </span>
              </button>
            </div>
          )}

          <p className="text-[11px] text-slate-400 dark:text-slate-500">
            {language === 'tr'
              ? '* Tahmini Net Kâr, bölgesel O&M, şebeke kullanım ve dengesizlik gideri (%22) düşülerek güncel canlı döviz kuruyla hesaplanır.'
              : '* Estimated Net Profit reflects ~22% regional O&M, grid, and balancing expenses converted using live API exchange rates.'}
          </p>
        </div>
      )}

      {/* ============================================================== */}
      {/* MODAL: CANLI PİYASA API AYARI (EPİAŞ / ENTSO-E Proxy + Upload) */}
      {/* ============================================================== */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="market-api-modal-title"
          data-testid="market-api-modal"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                <h3
                  id="market-api-modal-title"
                  className="font-display text-base font-bold text-slate-900 dark:text-white"
                >
                  {language === 'tr'
                    ? 'Canlı Piyasa API Ayarı (Hibrit Mod)'
                    : 'Live Market API Settings (Hybrid Mode)'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label={language === 'tr' ? 'Kapat' : 'Close'}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveProxyAndMeasure} className="p-5 space-y-5">
              {/* Custom Backend Proxy URL + Test Connection Button */}
              <div className="space-y-2">
                <label
                  htmlFor="custom-market-proxy-url"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {language === 'tr'
                    ? 'Özel Backend Proxy URL (EPİAŞ / ENTSO-E vb.)'
                    : 'Custom Backend Proxy URL (EPİAŞ / ENTSO-E, etc.)'}
                </label>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    id="custom-market-proxy-url"
                    type="url"
                    value={proxyDraft}
                    onChange={(e) => {
                      setProxyDraft(e.target.value);
                      if (proxyTestResult) setProxyTestResult(null);
                    }}
                    placeholder="https://proxy.alanadiniz.com/api/epias-live"
                    data-testid="market-proxy-url-input"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#08829c]"
                  />

                  <button
                    type="button"
                    onClick={() => void handleTestProxyConnection()}
                    disabled={proxyTesting}
                    data-testid="test-proxy-connection-btn"
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#08829c]/60 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    {proxyTesting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    ) : (
                      <Radio className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    )}
                    <span>
                      {proxyTesting
                        ? language === 'tr'
                          ? 'Test Ediliyor...'
                          : 'Testing...'
                        : language === 'tr'
                          ? 'Bağlantıyı Test Et'
                          : 'Test Connection'}
                    </span>
                  </button>
                </div>

                {/* Proxy Test Result Badge (Clean non-error Open-Meteo status when empty/unreachable) */}
                {proxyTestResult && (
                  <div
                    role="status"
                    data-testid="proxy-test-status-badge"
                    className={`rounded-xl border px-3 py-2 text-[11px] flex flex-col gap-1 ${
                      proxyTestResult.status === 'proxy_connected'
                        ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200'
                        : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {proxyTestResult.status === 'proxy_connected'
                          ? language === 'tr'
                            ? `EPİAŞ Proxy Bağlantısı Aktif (${proxyTestResult.latencyMs ?? 0} ms)`
                            : `EPİAŞ Proxy Connected (${proxyTestResult.latencyMs ?? 0} ms)`
                          : language === 'tr'
                            ? 'Open-Meteo 100m Canlı Rüzgar Modu Aktif'
                            : 'Open-Meteo 100m Live Wind Mode Active'}
                      </span>
                    </div>

                    {proxyTestResult.status === 'open_meteo_empty' && (
                      <p className="text-[10px] opacity-85">
                        {language === 'tr'
                          ? 'Proxy URL boş olduğu için sistem kesintisiz Open-Meteo 100m canlı rüzgar verisiyle çalışıyor.'
                          : 'No proxy URL configured; engine runs seamlessly on Open-Meteo 100m live wind.'}
                      </p>
                    )}

                    {proxyTestResult.status === 'open_meteo_fallback' && (
                      <p className="text-[10px] opacity-85">
                        {language === 'tr'
                          ? 'Proxy adresine şu an erişilemedi; hata vermeden otomatik Open-Meteo 100m canlı rüzgar modu aktif tutuldu.'
                          : 'Proxy URL is currently unreachable; Open-Meteo 100m live wind mode remains active with zero disruption.'}
                      </p>
                    )}

                    {proxyTestResult.status === 'proxy_connected' && proxyTestResult.snapshot && (
                      <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] pt-0.5">
                        {proxyTestResult.snapshot.ptf && (
                          <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/70">
                            PTF: ₺
                            {proxyTestResult.snapshot.ptf.tryPerMWh.toLocaleString('tr-TR', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            / ${proxyTestResult.snapshot.ptf.usdPerMWh.toFixed(2)}
                          </span>
                        )}
                        {proxyTestResult.snapshot.nationalRes && (
                          <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/70">
                            RES:{' '}
                            {proxyTestResult.snapshot.nationalRes.liveGenerationMw.toLocaleString(
                              locale,
                              { maximumFractionDigits: 1 }
                            )}{' '}
                            MW
                            {proxyTestResult.snapshot.nationalRes.forecastMw !== undefined
                              ? ` (${language === 'tr' ? 'Tahmin' : 'Forecast'}: ${proxyTestResult.snapshot.nationalRes.forecastMw.toLocaleString(
                                  locale,
                                  { maximumFractionDigits: 1 }
                                )} MW)`
                              : ''}
                          </span>
                        )}
                        {proxyTestResult.snapshot.farms.length > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/70">
                            {proxyTestResult.snapshot.farms.length}{' '}
                            {language === 'tr' ? 'santral' : 'farms'}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-lg px-2.5 py-1.5 leading-relaxed">
                  EPİAŞ Proxy JSON: ptf_try_mwh, ptf_usd_mwh, national_res_mw, forecast_mw, farms[]
                </p>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {language === 'tr'
                    ? 'Güvenlik gereği tarayıcıda hiçbir EPİAŞ şifresi veya API anahtarı tutulmaz. Proxy adresi boşsa veya erişilemezse sistem hata vermeden otomatik olarak Open-Meteo 100m canlı rüzgar moduna geçer.'
                    : 'No market credentials or API secrets are stored in the browser. If empty or unreachable, the engine seamlessly falls back to Open-Meteo 100m live wind.'}
                </p>
              </div>

              {/* Manual Hourly Generation / Price JSON or CSV Upload */}
              <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5">
                    <FileSpreadsheet className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    {language === 'tr'
                      ? 'Manuel Saatlik Üretim / Fiyat Yükle (EPİAŞ CSV / JSON)'
                      : 'Upload Manual Hourly Generation / Price (EPİAŞ CSV / JSON)'}
                  </span>
                  {manualMarketData && (
                    <button
                      type="button"
                      onClick={handleClearManualData}
                      data-testid="clear-manual-market-btn"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                      <span>{language === 'tr' ? 'Temizle' : 'Clear'}</span>
                    </button>
                  )}
                </div>

                <input
                  ref={manualFileInputRef}
                  type="file"
                  multiple
                  accept=".json,.csv,application/json,text/csv"
                  onChange={handleManualFileUpload}
                  className="sr-only"
                  data-testid="manual-market-file-input"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => manualFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    <span>
                      {language === 'tr'
                        ? 'EPİAŞ CSV / JSON Seç (Çoklu)'
                        : 'Choose EPİAŞ CSV / JSON (Multi)'}
                    </span>
                  </button>

                  {onRestoreEmbeddedEpias && (!uploadedPtfFileName || !uploadedResFileName) && (
                    <button
                      type="button"
                      onClick={() => void handleRestoreDefaultsClick()}
                      disabled={restoringDefaults}
                      data-testid="restore-embedded-epias-btn"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-200 dark:border-sky-800 bg-cyan-50/70 hover:bg-cyan-100/80 dark:bg-sky-950/40 dark:hover:bg-sky-950/70 text-[11px] font-semibold text-[#073b4c] dark:text-sky-200 cursor-pointer disabled:opacity-60"
                    >
                      {restoringDefaults ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {language === 'tr'
                          ? 'Varsayılan EPİAŞ CSV Yükle'
                          : 'Load Default EPİAŞ CSVs'}
                      </span>
                    </button>
                  )}

                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr'
                      ? 'PTF + Üretim dosyalarını birlikte veya sırayla seçebilirsiniz'
                      : 'Select PTF + Generation files together or one by one'}
                  </span>
                </div>

                {/* Separate Auto-Detected Loaded File Badges (Individually Removable) */}
                {(uploadedPtfFileName || uploadedResFileName) && (
                  <div
                    data-testid="uploaded-market-file-badges"
                    className="flex flex-wrap items-center gap-1.5 pt-0.5"
                  >
                    {uploadedPtfFileName && (
                      <span
                        data-testid="uploaded-ptf-badge"
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-cyan-50 dark:bg-sky-950/60 border border-cyan-200 dark:border-sky-800 text-[11px] font-semibold text-[#073b4c] dark:text-sky-200 max-w-full"
                        title={uploadedPtfFileName}
                      >
                        <span className="truncate">
                          ✓ {language === 'tr' ? 'PTF Yüklendi' : 'PTF Loaded'} (
                          {uploadedPtfFileName})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSinglePart('ptf')}
                          data-testid="remove-ptf-badge-btn"
                          aria-label={language === 'tr' ? 'PTF dosyasını kaldır' : 'Remove PTF file'}
                          className="p-0.5 rounded hover:bg-cyan-200/70 dark:hover:bg-sky-800/80 text-[#073b4c] dark:text-sky-200 cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    )}
                    {uploadedResFileName && (
                      <span
                        data-testid="uploaded-res-badge"
                        className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[11px] font-semibold text-emerald-800 dark:text-emerald-200 max-w-full"
                        title={uploadedResFileName}
                      >
                        <span className="truncate">
                          ✓ {language === 'tr' ? 'Üretim Yüklendi' : 'Generation Loaded'} (
                          {uploadedResFileName})
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSinglePart('res')}
                          data-testid="remove-res-badge-btn"
                          aria-label={language === 'tr' ? 'Üretim dosyasını kaldır' : 'Remove Generation file'}
                          className="p-0.5 rounded hover:bg-emerald-200/70 dark:hover:bg-emerald-800/80 text-emerald-800 dark:text-emerald-200 cursor-pointer shrink-0"
                        >
                          <X className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    )}
                  </div>
                )}

                {/* Matched Tarih + Saat / Fallback Date Status */}
                {manualMarketData?.dateMatch && (
                  <div
                    data-testid="manual-date-match-info"
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-mono ${
                      manualMarketData.dateMatch.status === 'exact_match'
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/35 border-emerald-200/90 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-200'
                        : manualMarketData.dateMatch.status === 'latest_ptf_fallback'
                          ? 'bg-amber-50/80 dark:bg-amber-950/35 border-amber-200/90 dark:border-amber-800/70 text-amber-800 dark:text-amber-200'
                          : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {manualMarketData.dateMatch.status === 'exact_match' ? (
                      <span>
                        {language === 'tr' ? 'Eşleşen Veri Tarihi:' : 'Matched Data Date:'}{' '}
                        <strong>{manualMarketData.dateMatch.matchedSlotKey}</strong>
                        {manualMarketData.dateMatch.matchedHourCount > 1
                          ? ` (${manualMarketData.dateMatch.matchedHourCount} ${
                              language === 'tr' ? 'ortak saat' : 'matched hrs'
                            })`
                          : ''}
                      </span>
                    ) : manualMarketData.dateMatch.status === 'latest_ptf_fallback' ? (
                      <span>
                        {language === 'tr'
                          ? `Ortak saat bulunamadı · En Güncel PTF (${
                              manualMarketData.dateMatch.ptfSlotKey ?? 'Aktif'
                            }) uygulandı · Üretim: ${manualMarketData.dateMatch.resSlotKey ?? '—'}`
                          : `No exact hour overlap · Using latest PTF (${
                              manualMarketData.dateMatch.ptfSlotKey ?? 'Active'
                            }) · Gen: ${manualMarketData.dateMatch.resSlotKey ?? '—'}`}
                      </span>
                    ) : manualMarketData.dateMatch.status === 'ptf_only' ? (
                      <span>
                        {language === 'tr' ? 'PTF Veri Tarihi:' : 'PTF Data Date:'}{' '}
                        <strong>{manualMarketData.dateMatch.ptfSlotKey ?? '—'}</strong>
                      </span>
                    ) : (
                      <span>
                        {language === 'tr' ? 'Üretim Veri Tarihi:' : 'Generation Data Date:'}{' '}
                        <strong>{manualMarketData.dateMatch.resSlotKey ?? '—'}</strong>
                      </span>
                    )}
                  </div>
                )}

                {/* Active Loaded Summary Readout (always visible when PTF or RES is loaded) */}
                {uploadStatus?.type === 'err' ? (
                  <p
                    data-testid="manual-upload-status"
                    className="text-[11px] font-medium text-rose-600 dark:text-rose-400"
                  >
                    {uploadStatus.text}
                  </p>
                ) : manualMarketData && (manualMarketData.ptf || manualMarketData.nationalRes || manualMarketData.farms.length > 0) ? (
                  <p
                    data-testid="manual-upload-status"
                    className="text-[11px] font-medium font-mono text-emerald-700 dark:text-emerald-300"
                  >
                    {[
                      manualMarketData.ptf
                        ? `PTF: ₺${manualMarketData.ptf.tryPerMWh.toLocaleString('tr-TR', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })} / $${manualMarketData.ptf.usdPerMWh.toFixed(2)}/MWh`
                        : null,
                      manualMarketData.nationalRes
                        ? `${language === 'tr' ? 'RES' : 'Wind'}: ${manualMarketData.nationalRes.liveGenerationMw.toLocaleString(
                            locale,
                            { maximumFractionDigits: 1 }
                          )} MW`
                        : null,
                      manualMarketData.farms.length > 0
                        ? `${manualMarketData.farms.length} ${language === 'tr' ? 'santral' : 'plants'}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : uploadStatus ? (
                  <p
                    data-testid="manual-upload-status"
                    className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    {uploadStatus.text}
                  </p>
                ) : null}

                <div className="font-mono text-[10px] text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 rounded-lg px-2.5 py-2 space-y-1 overflow-x-auto">
                  <p>EPİAŞ PTF: Tarih;Saat;PTF (TL/MWh);PTF (USD/MWh) · price, priceUsd</p>
                  <p>EPİAŞ RES: Tarih;Saat;Rüzgar / Üretim(MW);Tahmin(MW);powerPlantName</p>
                  <p>Standart: name,generation_mwh,price_usd_mwh,wind_speed_ms</p>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                {proxyDraft.trim() ? (
                  <button
                    type="button"
                    onClick={() => {
                      setProxyDraft('');
                      setProxyTestResult(null);
                      onSaveMarketProxyUrl('');
                    }}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 cursor-pointer"
                  >
                    {language === 'tr' ? 'Proxy’yi Sıfırla' : 'Clear Proxy'}
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {language === 'tr' ? 'Vazgeç' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    data-testid="save-market-api-btn"
                    className="px-4 py-2 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    {language === 'tr' ? 'Kaydet ve Uygula' : 'Save & Apply'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
