import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  CheckCircle2,
  Compass,
  FileText,
  Leaf,
  Loader2,
  MapPin,
  ShieldAlert,
  Wind,
  Zap,
} from 'lucide-react';
import {
  TURBINE_CATALOG,
  TURBINE_CATEGORIES,
  type CurrencyCode,
  type TurbineCatalogItem,
  type TurbineCategoryId,
} from './analysisConfig';
import {
  computeFinancialSensitivityMatrix,
  formatCurrencyAmount,
  formatPaybackStatus,
  type EngineeringAnalysisResult,
} from './windPhysics';
import {
  Cashflow20YearChart,
  DiurnalWindSolarChart,
  HourlyNetMeteringBarChart,
  MiniTurbineGeometrySvg,
  MonthlyWindGenerationChart,
  TurbinePowerCurveChart,
  WeibullDistributionChart,
  WindRose16Chart,
} from './EngineeringCharts';
import { AnalysisComparisonView } from './AnalysisComparisonView';
import { TermHelpButton } from './TermHelpButton';
import { clampTurbineCount } from './customTurbine';
import type { SavedAnalysisRecord } from './analysisHistory';
import type { ExplainableAiReport } from '../ai/aiClient';

export type AnalysisTabId = 'physics' | 'grid' | 'finance' | 'compare';

interface AnalysisTabsProps {
  activeTab: AnalysisTabId;
  onTabChange: (tab: AnalysisTabId) => void;
  language: 'tr' | 'en';
  currency: CurrencyCode;
  result: EngineeringAnalysisResult;
  selectedTurbine: TurbineCatalogItem;
  turbineCount: number;
  onSelectTurbine: (turbine: TurbineCatalogItem) => void;
  onTurbineCountChange: (count: number) => void;
  onHubHeightChange: (hubHeightM: number) => void;
  onToggleZeroExportBess: () => void;
  manualIncentivePct: number;
  onManualIncentivePctChange: (pct: number) => void;
  aiReport: ExplainableAiReport | null;
  aiLoading: boolean;
  aiError: string | null;
  onGenerateAiReport: () => void;
  savedAnalyses: SavedAnalysisRecord[];
  comparedIds: string[];
  activeAnalysisId: string | null;
  onToggleCompareId: (id: string) => void;
  onOpenSavedAnalysis: (record: SavedAnalysisRecord) => void;
  onDeleteSavedAnalysis: (id: string) => void;
  onStartNewAnalysis: () => void;
}

export function AnalysisTabs({
  activeTab,
  onTabChange,
  language,
  currency,
  result,
  selectedTurbine,
  turbineCount,
  onSelectTurbine,
  onTurbineCountChange,
  onHubHeightChange,
  onToggleZeroExportBess,
  manualIncentivePct,
  onManualIncentivePctChange,
  aiReport,
  aiLoading,
  aiError,
  onGenerateAiReport,
  savedAnalyses,
  comparedIds,
  activeAnalysisId,
  onToggleCompareId,
  onOpenSavedAnalysis,
  onDeleteSavedAnalysis,
  onStartNewAnalysis,
}: AnalysisTabsProps) {
  const [catalogCategory, setCatalogCategory] = useState<TurbineCategoryId>('all');
  const [incentiveDraft, setIncentiveDraft] = useState<string>(String(manualIncentivePct));
  const [capexShiftPct, setCapexShiftPct] = useState<number>(0);

  React.useEffect(() => {
    setIncentiveDraft(String(manualIncentivePct));
  }, [manualIncentivePct]);

  const sensitivityMatrix = useMemo(
    () => computeFinancialSensitivityMatrix(result, capexShiftPct),
    [result, capexShiftPct]
  );

  const filteredTurbines =
    catalogCategory === 'all'
      ? TURBINE_CATALOG
      : TURBINE_CATALOG.filter((t) => t.category === catalogCategory);

  const tabs: Array<{ id: AnalysisTabId; labelTr: string; labelEn: string }> = [
    { id: 'physics', labelTr: '1. Rüzgar Fiziği & Türbin', labelEn: '1. Wind Physics & Turbine' },
    {
      id: 'grid',
      labelTr: '2. Saatlik Mahsuplaşma, Hibrit & Şebeke',
      labelEn: '2. Hourly Net-Metering, Hybrid & Grid',
    },
    {
      id: 'finance',
      labelTr: '3. Finans, 2026 Teşvikler & SKDM',
      labelEn: '3. Finance, 2026 Incentives & CBAM',
    },
    {
      id: 'compare',
      labelTr: `4. Karşılaştırma (${savedAnalyses.length})`,
      labelEn: `4. Compare (${savedAnalyses.length})`,
    },
  ];

  const locale = language === 'tr' ? 'tr-TR' : 'en-US';

  return (
    <section className="mt-6 space-y-6" aria-label={language === 'tr' ? 'Mühendislik analiz sekmeleri' : 'Engineering analysis tabs'}>
      {/* 4-Tab Segmented Switcher */}
      <div
        role="tablist"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-1.5 shadow-xs"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`px-3.5 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#073b4c] text-white dark:bg-sky-400 dark:text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
              }`}
            >
              {language === 'tr' ? tab.labelTr : tab.labelEn}
            </button>
          );
        })}
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: 1. Rüzgar Fiziği & Türbin                                     */}
      {/* ==================================================================== */}
      {activeTab === 'physics' && (
        <div className="space-y-6" data-testid="tab-panel-physics">
          {/* 6 KPI Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Ort. Rüzgar (Kule)' : 'Mean Wind (Hub)'}
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-xl font-bold text-[#08829c] dark:text-sky-400">
                {result.windSpeedHubMs.toFixed(2)} m/s
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>{language === 'tr' ? 'Güç Yoğunluğu' : 'Power Density'}</span>
                <TermHelpButton termId="power_density" />
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-xl font-bold text-[#08829c] dark:text-sky-400">
                {result.powerDensityWm2} W/m²
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>Weibull (k / A)</span>
                <TermHelpButton termId="weibull" />
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                k={result.weibullK} / A={result.weibullA}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>{language === 'tr' ? 'Hellmann Kayma (α)' : 'Hellmann Shear (α)'}</span>
                <TermHelpButton termId="hellmann" />
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                {result.hellmannAlpha.toFixed(3)}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>{language === 'tr' ? 'Hava Yoğunluğu' : 'Air Density'}</span>
                <TermHelpButton termId="air_density" />
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-xl font-bold text-slate-900 dark:text-white">
                {result.airDensityKgM3.toFixed(3)} kg/m³
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Hakim Rüzgar Yönü' : 'Dominant Direction'}
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-xl font-bold text-[#08829c] dark:text-sky-400">
                {result.dominantDirection}
              </p>
            </div>
          </div>

          {/* Row 1 Charts: 12-Month Dual Chart + 24-Hour Wind vs Solar */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-4">
                {language === 'tr'
                  ? '12 Aylık Rüzgar Hızı (m/s) & Net Üretim (MWh)'
                  : '12-Month Wind Speed (m/s) & Net Generation (MWh)'}
              </h3>
              <MonthlyWindGenerationChart
                monthlyNetMWh={result.monthlyNetMWh}
                monthlyWindMs={result.monthlyWindMs}
                language={language}
              />
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-4">
                {language === 'tr'
                  ? 'Gün İçi (24 Saat) Rüzgar vs. Güneş Üretim Profili (kW)'
                  : 'Diurnal (24-Hour) Wind vs. Solar Generation Profile (kW)'}
              </h3>
              <DiurnalWindSolarChart
                hourlyResKW={result.hourlyResKW}
                hourlyGesKW={result.hourlyGesKW}
              />
            </div>
          </div>

          {/* Row 2 Engineering Charts: Weibull + 16-Dir Wind Rose + Power Curve */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-3">
                {language === 'tr'
                  ? 'Weibull Rüzgar Hızı Dağılımı (%)'
                  : 'Weibull Wind Speed Distribution (%)'}
              </h3>
              <WeibullDistributionChart bins={result.weibullBins} />
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white mb-2">
                {language === 'tr'
                  ? `16 Yönlü Rüzgar Gülü (${result.hubHeightM}m)`
                  : `16-Direction Wind Rose (${result.hubHeightM}m)`}
              </h3>
              <WindRose16Chart sectors={result.windRose16} />
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {language === 'tr'
                  ? 'Seçili Türbin Güç Eğrisi (kW)'
                  : 'Selected Turbine Power Curve (kW)'}
              </h3>
              <p className="mt-1 mb-3 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {selectedTurbine.name} × {turbineCount} · Cut-in {selectedTurbine.cutInMs} · Rated {selectedTurbine.ratedMs} m/s
              </p>
              <TurbinePowerCurveChart
                points={result.powerCurvePoints}
                maxKW={result.installedCapacityKW}
                cutOutMs={selectedTurbine.cutOutMs}
              />
            </div>
          </div>

          {/* Row 3: Hub Height Comparison + Engineering Loss Chain */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <span>
                    {language === 'tr'
                      ? 'Kule Yüksekliği (Hub Height) Kıyaslaması'
                      : 'Hub Height Comparison'}
                  </span>
                  <TermHelpButton termId="hub_height" />
                </h3>
                <span className="font-mono text-[11px] text-[#08829c] dark:text-sky-400">
                  α = {result.hellmannAlpha.toFixed(3)} · GWA ×{result.gwaFactor.toFixed(2)} (Δz {result.deltaZM >= 0 ? '+' : ''}{result.deltaZM}m)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-6 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5 flex items-center gap-2.5">
                  <MiniTurbineGeometrySvg hubHeightM={result.hubHeightM} />
                  <dl className="flex-1 text-xs space-y-1.5 font-mono tabular-nums">
                    <div className="flex justify-between gap-2 whitespace-nowrap">
                      <dt className="text-slate-500 dark:text-slate-400 font-sans">Hub / Tip</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">
                        {result.hubHeightM}m / {result.tipHeightM}m
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 whitespace-nowrap">
                      <dt className="text-slate-500 dark:text-slate-400 font-sans">Rotor Ø</dt>
                      <dd className="font-semibold text-slate-900 dark:text-white">{result.rotorDiameterM} m</dd>
                    </div>
                    <div className="flex justify-between gap-2 whitespace-nowrap">
                      <dt className="text-slate-500 dark:text-slate-400 font-sans">v(hub)</dt>
                      <dd className="font-semibold text-[#08829c] dark:text-sky-400">
                        {result.windSpeedHubMs.toFixed(2)} m/s
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2 whitespace-nowrap">
                      <dt className="text-slate-500 dark:text-slate-400 font-sans">Net AEP</dt>
                      <dd className="font-semibold text-[#08829c] dark:text-sky-300">
                        {Math.round(result.netAepMWh).toLocaleString(locale)} MWh
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="sm:col-span-6 space-y-2">
                  {result.hubComparison.map((row) => (
                    <button
                      key={row.hubHeightM}
                      type="button"
                      onClick={() => onHubHeightChange(row.hubHeightM)}
                      className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-mono tabular-nums transition-colors cursor-pointer ${
                        row.isSelected
                          ? 'bg-cyan-50/70 dark:bg-sky-950/40 border-[#08829c] dark:border-sky-400 text-slate-900 dark:text-white font-semibold'
                          : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-[#08829c]/50'
                      }`}
                    >
                      <span className="font-bold">{row.hubHeightM} m</span>
                      <span className="text-[#08829c] dark:text-sky-400">{row.windSpeedMs.toFixed(2)} m/s</span>
                      <span className="font-semibold">
                        {row.netAepMWh.toLocaleString(locale)} MWh
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">{row.capacityFactorPct}%</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Engineering Loss Chain */}
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                    {language === 'tr' ? 'Mühendislik Kayıp Zinciri' : 'Engineering Loss Chain'}
                  </h3>
                  <span className="font-mono text-xs font-semibold text-[#08829c] dark:text-sky-400">
                    {language === 'tr' ? 'Net Sistem Verimi' : 'Net System Efficiency'}: {result.netSystemEfficiencyPct}%
                  </span>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {result.lossChain.map((step) => (
                    <div key={step.id} className="py-2.5 flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200">
                        {language === 'tr' ? step.labelTr : step.labelEn}
                      </span>
                      <div className="flex items-center gap-5 font-mono tabular-nums">
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          {step.lossPct.toFixed(1)}%
                        </span>
                        <span className="text-slate-900 dark:text-white font-semibold w-12 text-right">
                          {step.efficiencyPct.toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">
                  Gross {result.grossAepMWh.toLocaleString(locale)} MWh → Net
                </span>
                <span className="font-bold text-[#08829c] dark:text-sky-400">
                  {result.netAepMWh.toLocaleString(locale)} MWh/yr
                </span>
              </div>
            </div>
          </div>

          {/* Row 3.5: Multi-Turbine Wake Loss & Micro-Siting Spacing Advisory */}
          {result.wakeInfo && (
            <div
              data-testid="wake-spacing-card"
              className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Wind className="w-4 h-4 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'tr'
                        ? 'Çoklu Türbin İz (Wake) Etkisi ve Mikro Konumlandırma Mesafeleri'
                        : 'Multi-Turbine Wake Loss & Micro-Siting Spacing Geometry'}
                    </span>
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {language === 'tr'
                      ? `Hakim rüzgar ekseni (${result.wakeInfo.dominantAxis}) ve ${result.rotorDiameterM} m rotor çapı (D) baz alınarak Jensen/Park iz kaybı ve asgari türbin yerleşim aralıkları hesaplanmıştır.`
                      : `Jensen/Park array wake decay and recommended turbine spacing derived from dominant wind axis (${result.wakeInfo.dominantAxis}) and ${result.rotorDiameterM} m rotor diameter (D).`}
                  </p>
                </div>
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-sky-950/50 border border-cyan-200/80 dark:border-sky-800/70 text-[#08829c] dark:text-sky-300">
                  {result.wakeInfo.turbineCount} {language === 'tr' ? 'Türbin' : 'Turbine(s)'} · {language === 'tr' ? 'İz Kaybı' : 'Wake'}: {result.wakeInfo.wakeLossPct.toFixed(1)}%
                </span>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
                  <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Dizi Verimliliği (Array Eff.)' : 'Array Efficiency'}
                  </p>
                  <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                    %{result.wakeInfo.arrayEfficiencyPct.toFixed(1)}
                  </p>
                  <p className="mt-0.5 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {result.wakeInfo.turbineCount === 1
                      ? language === 'tr' ? 'Tek türbin baz kayıp' : 'Single-turbine baseline'
                      : language === 'tr' ? 'Çoklu türbin iz düzeltmeli' : 'Multi-turbine wake adjusted'}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
                  <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Yan Aralık (3.5D – 5D)' : 'Crosswind Spacing (3.5D–5D)'}
                  </p>
                  <p className="mt-1 text-base font-bold text-[#08829c] dark:text-sky-400">
                    {result.wakeInfo.crosswindMinM}–{result.wakeInfo.crosswindOptimalM} m
                  </p>
                  <p className="mt-0.5 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? `${result.wakeInfo.dominantAxis} yönüne dik` : `Perpendicular to ${result.wakeInfo.dominantAxis}`}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
                  <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Arka Aralık (5D – 7D)' : 'Downwind Spacing (5D–7D)'}
                  </p>
                  <p className="mt-1 text-base font-bold text-[#08829c] dark:text-sky-400">
                    {result.wakeInfo.downwindMinM}–{result.wakeInfo.downwindOptimalM} m
                  </p>
                  <p className="mt-0.5 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? `${result.wakeInfo.dominantAxis} rüzgar hattı boyunca` : `Along ${result.wakeInfo.dominantAxis} axis`}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
                  <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Önerilen Minimum Saha' : 'Recommended Min. Site Area'}
                  </p>
                  <p className="mt-1 text-base font-bold text-emerald-700 dark:text-emerald-400">
                    {result.wakeInfo.recommendedAreaHa.toLocaleString(locale)} ha
                  </p>
                  <p className="mt-0.5 font-sans text-[11px] text-slate-500 dark:text-slate-400">
                    ≈ {Math.round(result.wakeInfo.recommendedAreaHa * 10).toLocaleString(locale)}{' '}
                    {language === 'tr' ? 'dönüm' : 'decare'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Row 4: Turbine Engineering Catalog */}
          <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {language === 'tr' ? 'Türbin Mühendislik Kataloğu' : 'Turbine Engineering Catalog'}
              </h3>

              <div className="flex flex-wrap items-center gap-1.5">
                {TURBINE_CATEGORIES.map((cat) => {
                  const active = catalogCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCatalogCategory(cat.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950 font-semibold'
                          : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
                      }`}
                    >
                      {language === 'tr' ? cat.labelTr : cat.labelEn}
                    </button>
                  );
                })}

                <div className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-1">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Adet:' : 'Qty:'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    aria-label={language === 'tr' ? 'Katalog türbin adedi' : 'Catalog turbine count'}
                    value={turbineCount}
                    onChange={(e) => onTurbineCountChange(clampTurbineCount(Number(e.target.value)))}
                    className="w-12 bg-transparent font-mono text-xs font-semibold text-slate-900 dark:text-white text-center focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredTurbines.map((tp) => {
                const isSelected = tp.id === selectedTurbine.id;
                return (
                  <button
                    key={tp.id}
                    type="button"
                    onClick={() => onSelectTurbine(tp)}
                    aria-pressed={isSelected}
                    className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-50/60 dark:bg-sky-950/35 border-[#08829c] dark:border-sky-400'
                        : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-[#08829c]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {tp.name}
                      </p>
                      <span className="font-mono text-xs font-bold text-[#08829c] dark:text-sky-400 shrink-0">
                        {tp.powerBadge}
                      </span>
                    </div>
                    <p className="mt-1.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {tp.iecClass} · Rotor {tp.rotorDiameterM}m · Hub {tp.hubHeightsM.join('/')}m · ${tp.capexPerKWUsd}/kW
                    </p>
                    <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {language === 'tr' ? tp.noteTr : tp.noteEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: 2. Saatlik Mahsuplaşma, Hibrit & Şebeke                       */}
      {/* ==================================================================== */}
      {activeTab === 'grid' && (
        <div className="space-y-6" data-testid="tab-panel-grid">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 7 cols: 1 Mayıs 2026 EPDK Hourly vs Monthly Net-Metering */}
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                  <span>
                    {language === 'tr'
                      ? '1 Mayıs 2026 EPDK Saatlik vs. Aylık Mahsuplaşma Kaybı'
                      : 'May 1, 2026 EPDK Hourly vs. Monthly Net-Metering Impact'}
                  </span>
                  <TermHelpButton termId="hourly_net_metering" />
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {language === 'tr'
                    ? 'Gece ve akşam puant saatlerinde de üretebilen rüzgar enerjisi, 1 Mayıs 2026 saatlik mahsuplaşma kuralında yalnızca gündüz üreten güneşe kıyasla gelir kaybını ciddi oranda sınırlar.'
                    : 'Wind power generates across night and evening peak hours, meaningfully limiting revenue loss under the May 1, 2026 hourly net-metering framework compared to daytime-only solar.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Rüzgar (RES) Saatlik Kayıp' : 'Wind (RES) Hourly Loss'}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#08829c] dark:text-sky-400">
                    {result.resHourlyLossPct.toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Saatlik Öz Tüketim Uyumu' : 'Hourly Self-Consumption'}: {result.resHourlySelfConsumptionPct}%
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Güneş (GES) Saatlik Kayıp' : 'Solar (PV) Hourly Loss'}
                  </p>
                  <p className="mt-1 font-mono tabular-nums text-2xl font-bold text-amber-600 dark:text-amber-400">
                    {result.gesHourlyLossPct.toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {language === 'tr' ? 'Saatlik Öz Tüketim Uyumu' : 'Hourly Self-Consumption'}: {result.gesHourlySelfConsumptionPct}%
                  </p>
                </div>
              </div>

              <HourlyNetMeteringBarChart
                rows={[
                  {
                    label: language === 'tr' ? 'Rüzgar (RES)' : 'Wind (RES)',
                    lossAbsPct: Math.abs(result.resHourlyLossPct),
                    selfConsumptionPct: result.resHourlySelfConsumptionPct,
                  },
                  {
                    label: language === 'tr' ? 'Eşdeğer Güneş (GES)' : 'Equivalent Solar (PV)',
                    lossAbsPct: Math.abs(result.gesHourlyLossPct),
                    selfConsumptionPct: result.gesHourlySelfConsumptionPct,
                  },
                  {
                    label: language === 'tr' ? 'Hibrit + Batarya (BESS)' : 'Hybrid + Battery (BESS)',
                    lossAbsPct: Math.abs(result.hybridBessHourlyLossPct),
                    selfConsumptionPct: result.hybridBessSelfConsumptionPct,
                  },
                ]}
              />
            </div>

            {/* Right 5 cols: 5.1.c/h 2x Limit + TEIAS Substation Capacity */}
            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                      <span>
                        {language === 'tr'
                          ? '5.1.c / 5.1.h 2x Bedelli Üretim Limiti Kontrolü'
                          : '5.1.c / 5.1.h 2x Paid Generation Limit Check'}
                      </span>
                      <TermHelpButton termId="two_x_limit" />
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {result.withinTwoXLimit
                        ? language === 'tr'
                          ? 'Üretim, önceki yıl tüketiminin 2 katı yasal bedelli sınırının içinde.'
                          : 'Generation stays within the statutory 2x prior-year consumption paid limit.'
                        : language === 'tr'
                          ? 'Üretim 2x yasal tüketim sınırını aşıyor; fazla üretim bedelsiz YEKDEM katkısı sayılabilir.'
                          : 'Generation exceeds the 2x statutory consumption cap; surplus may be unremunerated.'}
                    </p>
                  </div>
                  {result.withinTwoXLimit ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                  )}
                </div>

                <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 font-mono tabular-nums text-xs text-slate-800 dark:text-slate-200">
                  <span>Gen: <strong>{result.netAepMWh.toFixed(1)} MWh</strong></span>
                  <span>2× Limit: <strong>{result.twoXLimitMWh.toLocaleString(locale)} MWh</strong></span>
                </div>
              </div>

              <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <span>
                      {language === 'tr'
                        ? 'TEİAŞ Trafo Merkezi Kapasite Katmanı (Aralık 2026)'
                        : 'TEIAS Substation Capacity Layer (Dec 2026)'}
                    </span>
                    <TermHelpButton termId="teias_capacity" />
                  </h3>
                  <span
                    className={`font-mono text-xs font-bold shrink-0 ${
                      result.substation.status === 'available'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : result.substation.status === 'limited'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {result.substation.status === 'available'
                      ? language === 'tr' ? 'Müsait' : 'Available'
                      : result.substation.status === 'limited'
                        ? language === 'tr' ? 'Sınırlı' : 'Limited'
                        : language === 'tr' ? 'Kritik' : 'Congested'}
                  </span>
                </div>

                <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {result.substation.name}
                  </p>
                  <p className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {language === 'tr' ? 'Kalan Kapasite' : 'Remaining'}: {result.substation.remainingMWe} MWe ({result.substation.voltageKv})
                  </p>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'tr' ? result.substation.noteTr : result.substation.noteEn}
                </p>

                <button
                  type="button"
                  onClick={onToggleZeroExportBess}
                  aria-pressed={result.zeroExportBessMode}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    result.zeroExportBessMode
                      ? 'bg-[#08829c] text-white border-[#08829c] dark:bg-sky-400 dark:text-slate-950 dark:border-sky-400'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-[#08829c]/60'
                  }`}
                >
                  <BatteryCharging className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {result.zeroExportBessMode
                      ? language === 'tr'
                        ? 'Aktif: EPDK 14353 (5.1.ç Sıfır Veriş + BESS Modu)'
                        : 'Active: EPDK 14353 (5.1.ç Zero-Export + BESS)'
                      : language === 'tr'
                        ? 'EPDK 14353: 5.1.ç Sıfır Veriş + BESS Moduna Geç'
                        : 'Switch to EPDK 14353: 5.1.ç Zero-Export + BESS'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Hybrid Comparison Matrix */}
          <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              {language === 'tr'
                ? 'Rüzgar vs. Güneş vs. Hibrit (RES+GES) vs. Hibrit + BESS'
                : 'Wind vs. Solar vs. Hybrid (Wind+PV) vs. Hybrid + BESS'}
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">{language === 'tr' ? 'Senaryo' : 'Scenario'}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{language === 'tr' ? 'Kurulu Güç' : 'Capacity'}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{language === 'tr' ? 'Yıllık Üretim' : 'Annual Gen.'}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{language === 'tr' ? 'Saatlik Öz Tüketim' : 'Hourly Self-Cons.'}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{language === 'tr' ? 'Saatlik Kayıp' : 'Hourly Loss'}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">CAPEX</th>
                    <th className="py-2.5 pl-4 font-semibold text-right">{language === 'tr' ? 'Amortisman' : 'Payback'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {result.hybridMatrix.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <td className="py-3 pr-4 font-sans font-semibold text-slate-900 dark:text-white">
                        {language === 'tr' ? row.labelTr : row.labelEn}
                      </td>
                      <td className="py-3 px-4 text-right text-slate-700 dark:text-slate-200">
                        {row.installedMW >= 1 ? `${row.installedMW.toFixed(1)} MW` : `${Math.round(row.installedMW * 1000)} kW`}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#08829c] dark:text-sky-400">
                        {row.annualGenMWh.toLocaleString(locale)} MWh
                      </td>
                      <td className="py-3 px-4 text-right text-emerald-700 dark:text-emerald-400 font-semibold">
                        {row.hourlySelfConsumptionPct}%
                      </td>
                      <td className="py-3 px-4 text-right text-rose-600 dark:text-rose-400">
                        {row.hourlyNetMeteringLossPct.toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right text-slate-800 dark:text-slate-200">
                        {formatCurrencyAmount(row.capexUsd, currency, true)}
                      </td>
                      <td className="py-3 pl-4 text-right font-bold">
                        {(() => {
                          const st = formatPaybackStatus(row.paybackYears, language);
                          return (
                            <span
                              className={
                                st.isViable
                                  ? 'text-slate-900 dark:text-white'
                                  : 'text-amber-600 dark:text-amber-400'
                              }
                            >
                              {st.text}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* TEİAŞ Substation Distance & Siting Constraint Screening */}
          {result.sitingScreening && (
            <div
              data-testid="siting-screening-card"
              className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
                    <span>
                      {language === 'tr'
                        ? 'TEİAŞ Trafo Merkezi Mesafesi & Ön Yer Seçimi Kısıt Taraması'
                        : 'TEIAS Substation Proximity & Preliminary Siting Constraint Screening'}
                    </span>
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {language === 'tr'
                      ? 'Koordinat, rakım ve toplam kanat ucu yüksekliği bazlı ön bağlantı mesafesi ve mevzuat/mania kontrol listesi.'
                      : 'Coordinate, elevation, and tip-height based grid line distance and regulatory/obstacle checklist.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 font-mono text-xs tabular-nums">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200">
                    <MapPin className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    {result.sitingScreening.nearestTeiasName} · ~{result.sitingScreening.directDistanceKm} km
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-sky-950/50 border border-cyan-200/80 dark:border-sky-800/70 text-[#08829c] dark:text-sky-300 font-semibold">
                    ENH ~{result.sitingScreening.estimatedLineKm} km · {formatCurrencyAmount(result.sitingScreening.estimatedGridCostUsd, currency, true)}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {result.sitingScreening.constraints.map((item) => {
                  const badgeClass =
                    item.severity === 'ok'
                      ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300'
                      : item.severity === 'caution'
                        ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/70 text-amber-700 dark:text-amber-300'
                        : 'bg-rose-50 dark:bg-rose-950/35 border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300';
                  const statusLabel =
                    item.severity === 'ok'
                      ? language === 'tr' ? 'Uygun' : 'Clear'
                      : item.severity === 'caution'
                        ? language === 'tr' ? 'Kontrol Gerekli' : 'Review'
                        : language === 'tr' ? 'İzin / Maliyet Etkisi' : 'Action Required';

                  return (
                    <div
                      key={item.id}
                      className="rounded-xl bg-slate-50/80 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
                          {language === 'tr' ? item.titleTr : item.titleEn}
                        </span>
                        <span className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold whitespace-nowrap ${badgeClass}`}>
                          {statusLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                        {language === 'tr' ? item.detailTr : item.detailEn}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: 3. Finans, 2026 Teşvikler & SKDM                              */}
      {/* ==================================================================== */}
      {activeTab === 'finance' && (
        <div className="space-y-6" data-testid="tab-panel-finance">
          {/* Top Financial KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>
                  {(result.manualIncentivePct ?? 0) > 0
                    ? language === 'tr'
                      ? 'Net Yatırım (Teşvikli CAPEX)'
                      : 'Net CAPEX (Post-Incentive)'
                    : language === 'tr'
                      ? 'Toplam Yatırım (CAPEX)'
                      : 'Total CAPEX'}
                </span>
                <TermHelpButton termId="capex_opex" />
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-slate-900 dark:text-white">
                {formatCurrencyAmount(
                  (result.manualIncentivePct ?? 0) > 0
                    ? result.effectiveCapexAfterIncentiveUsd
                    : result.totalCapexUsd,
                  currency,
                  true
                )}
              </p>
              {(result.manualIncentivePct ?? 0) > 0 ? (
                <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-mono">
                  {language === 'tr'
                    ? `Brüt: ${formatCurrencyAmount(result.totalCapexUsd, currency, true)} (-%${result.manualIncentivePct})`
                    : `Gross: ${formatCurrencyAmount(result.totalCapexUsd, currency, true)} (-${result.manualIncentivePct}%)`}
                </p>
              ) : (
                result.bessCapexUsd > 0 && (
                  <p className="mt-1 text-[11px] text-[#08829c] dark:text-sky-400 font-mono">
                    + BESS {formatCurrencyAmount(result.bessCapexUsd, currency, true)}
                  </p>
                )
              )}
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Yıllık Net Nakit Akışı (1. Yıl)' : 'Year-1 Net Cashflow'}
              </p>
              <p
                className={`mt-1.5 font-mono tabular-nums text-2xl font-bold ${
                  result.annualNetCashflowUsd < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-[#08829c] dark:text-sky-400'
                }`}
              >
                {formatCurrencyAmount(result.annualNetCashflowUsd, currency, true)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                OPEX: {formatCurrencyAmount(result.annualOpexUsd, currency, true)}/{language === 'tr' ? 'yıl' : 'yr'}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Amortisman Süresi' : 'Payback Period'}
              </p>
              {(() => {
                const hasIncentive = (result.manualIncentivePct ?? 0) > 0;
                const effectivePayback = hasIncentive
                  ? result.paybackAfterIncentiveYears
                  : result.paybackYears;
                const st = formatPaybackStatus(effectivePayback, language, result.annualNetCashflowUsd);
                const baseSt = hasIncentive
                  ? formatPaybackStatus(result.paybackYears, language, result.annualNetCashflowUsd)
                  : null;
                return (
                  <>
                    <p
                      data-testid="finance-payback-value"
                      className={`mt-1.5 font-mono tabular-nums font-bold ${
                        st.isViable
                          ? 'text-2xl text-slate-900 dark:text-white'
                          : 'text-xl text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {st.text}
                    </p>
                    {st.reason && (
                      <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400/90 leading-snug">
                        {st.reason}
                      </p>
                    )}
                    {hasIncentive && baseSt && (
                      <p
                        data-testid="finance-post-incentive-payback"
                        className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400 font-mono"
                      >
                        {language === 'tr'
                          ? `%${result.manualIncentivePct} teşvikli · Teşviksiz: ${baseSt.text}`
                          : `${result.manualIncentivePct}% incentive · Base: ${baseSt.text}`}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>{language === 'tr' ? '20 Yıllık NPV / IRR' : '20-Year NPV / IRR'}</span>
                <TermHelpButton termId="irr_npv" />
              </p>
              <p
                className={`mt-1.5 font-mono tabular-nums text-2xl font-bold ${
                  result.npv20YrUsd < 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {formatCurrencyAmount(result.npv20YrUsd, currency, true)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                IRR: %{result.irrPct} (r=8%)
              </p>
            </div>
          </div>

          {/* 20-Year Cashflow + Manual Percentage Incentive & SKDM */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
                {language === 'tr'
                  ? '20 Yıllık Kümülatif Nakit Akışı Projeksiyonu'
                  : '20-Year Cumulative Cashflow Projection'}
              </h3>
              <Cashflow20YearChart data={result.cashflow20Yr} currency={currency} />
            </div>

            <div className="lg:col-span-5 space-y-5">
              {/* Manual Percentage-Only Investment Incentive */}
              <div
                data-testid="manual-incentive-card"
                className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    <span>
                      {language === 'tr'
                        ? 'Manuel Yatırım Teşvik Oranı (%)'
                        : 'Manual Investment Incentive (%)'}
                    </span>
                    <TermHelpButton termId="ipard" />
                  </h3>
                  <span
                    data-testid="finance-incentive-badge"
                    className={`font-mono text-[11px] font-semibold ${
                      manualIncentivePct > 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {manualIncentivePct > 0
                      ? `%${manualIncentivePct}`
                      : language === 'tr'
                        ? 'Teşvik Yok (%0)'
                        : 'No Incentive (0%)'}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {language === 'tr'
                    ? 'Teşvik otomatik uygulanmaz. Varsa kendi hibe veya teşvik oranınızı yüzdelik (%) olarak manuel girerek yatırım tutarına ve geri dönüş süresine etkisini anlık hesaplayın.'
                    : 'Incentives are not applied automatically. Enter your own grant or incentive percentage (%) manually to calculate its impact on CAPEX and payback.'}
                </p>

                <div className="flex items-center gap-2 pt-0.5">
                  <label
                    htmlFor="finance-manual-incentive-input"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
                  >
                    {language === 'tr' ? 'Teşvik Yüzdesi:' : 'Incentive Rate:'}
                  </label>
                  <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 overflow-hidden">
                    <input
                      id="finance-manual-incentive-input"
                      data-testid="finance-manual-incentive-input"
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={incentiveDraft}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setIncentiveDraft(raw);
                        if (raw.trim() === '') {
                          onManualIncentivePctChange(0);
                          return;
                        }
                        const parsed = Number(raw);
                        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 100) {
                          onManualIncentivePctChange(parsed);
                        }
                      }}
                      onBlur={() => {
                        const parsed = Number(incentiveDraft);
                        const clamped = Number.isFinite(parsed)
                          ? Math.max(0, Math.min(100, Number(parsed.toFixed(1))))
                          : 0;
                        setIncentiveDraft(String(clamped));
                        onManualIncentivePctChange(clamped);
                      }}
                      className="w-20 px-3 py-1.5 bg-transparent font-mono text-sm font-bold text-right text-slate-900 dark:text-white focus:outline-none"
                    />
                    <span className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">
                      %
                    </span>
                  </div>

                  {manualIncentivePct > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setIncentiveDraft('0');
                        onManualIncentivePctChange(0);
                      }}
                      data-testid="finance-incentive-reset-btn"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      {language === 'tr' ? 'Sıfırla' : 'Reset'}
                    </button>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 font-sans">
                      {language === 'tr'
                        ? `Manuel Teşvik Tutarı (%${result.manualIncentivePct ?? 0})`
                        : `Manual Incentive Amount (${result.manualIncentivePct ?? 0}%)`}
                    </span>
                    <span
                      data-testid="finance-incentive-grant-amount"
                      className="font-bold text-emerald-700 dark:text-emerald-400"
                    >
                      {formatCurrencyAmount(result.ipardEstimatedGrantUsd, currency, true)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 font-sans">
                      {language === 'tr' ? 'Teşvik Sonrası Efektif CAPEX' : 'Effective CAPEX After Incentive'}
                    </span>
                    <span
                      data-testid="finance-effective-capex"
                      className="font-bold text-slate-900 dark:text-white"
                    >
                      {formatCurrencyAmount(result.effectiveCapexAfterIncentiveUsd, currency, true)}
                    </span>
                  </div>
                </div>
              </div>

              {/* SKDM / CBAM */}
              <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Leaf className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span>{language === 'tr' ? 'SKDM (AB CBAM) Karbon Avantajı' : 'CBAM (SKDM) Carbon Advantage'}</span>
                    <TermHelpButton termId="skdm_cbam" />
                  </h3>
                  <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    €80 / tCO₂
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1 font-mono tabular-nums">
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                      {language === 'tr' ? 'Yıllık CO₂ Tasarrufu' : 'Annual CO₂ Offset'}
                    </p>
                    <p className="mt-1 text-base font-bold text-slate-900 dark:text-white">
                      {result.co2OffsetTonsPerYear.toLocaleString(locale)} t
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 p-3 border border-slate-200/70 dark:border-slate-800">
                    <p className="text-[11px] font-sans text-slate-500 dark:text-slate-400">
                      {language === 'tr' ? 'Yıllık SKDM Kazancı' : 'Annual CBAM Value'}
                    </p>
                    <p className="mt-1 text-base font-bold text-emerald-700 dark:text-emerald-400">
                      {formatCurrencyAmount(result.skdmAnnualBenefitUsd, currency, true)}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Financial Sensitivity Matrix (Wind x Tariff x CAPEX) */}
          <div
            data-testid="sensitivity-matrix-card"
            className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  {language === 'tr'
                    ? 'Finansal Duyarlılık Matrisi (Rüzgar Hızı × Elektrik Fiyatı × CAPEX)'
                    : 'Financial Sensitivity Matrix (Wind Speed × Electricity Price × CAPEX)'}
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {language === 'tr'
                    ? 'Saha rüzgar hızı (-%10 / Baz / +%10) ve elektrik birim tarifesi (-%20 / Baz / +%20) sapmalarına göre geri dönüş süresi ve IRR stres testi.'
                    : 'Payback period and IRR stress test across wind speed (-10% / Base / +10%) and electricity tariff (-20% / Base / +20%) scenarios.'}
                </p>
              </div>

              <div
                className="inline-flex items-center rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-0.5 text-xs font-mono"
                role="group"
                aria-label={language === 'tr' ? 'CAPEX duyarlılık kayması' : 'CAPEX sensitivity shift'}
              >
                {[-10, 0, 10].map((shift) => {
                  const active = capexShiftPct === shift;
                  return (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => setCapexShiftPct(shift)}
                      aria-pressed={active}
                      data-testid={`sensitivity-capex-${shift}-btn`}
                      className={`px-2.5 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950'
                          : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      CAPEX {shift === 0 ? (language === 'tr' ? 'Baz' : 'Base') : `${shift > 0 ? '+' : ''}${shift}%`}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3 font-semibold">
                      {language === 'tr' ? 'Rüzgar Hızı \\ Tarife' : 'Wind Speed \\ Tariff'}
                    </th>
                    {sensitivityMatrix.tariffDeltas.map((tDelta) => (
                      <th key={tDelta} className="py-2.5 px-3 font-mono font-semibold text-center">
                        {tDelta === 0
                          ? language === 'tr' ? 'Baz Tarife (0%)' : 'Base Tariff (0%)'
                          : `${language === 'tr' ? 'Tarife' : 'Tariff'} ${tDelta > 0 ? '+' : ''}${tDelta}%`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {sensitivityMatrix.cells.map((rowCells, rIdx) => {
                    const wDelta = sensitivityMatrix.windDeltas[rIdx];
                    return (
                      <tr key={wDelta}>
                        <td className="py-3 pr-3 font-sans font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {wDelta === 0
                            ? language === 'tr' ? 'Baz Rüzgar (0%)' : 'Base Wind (0%)'
                            : `${language === 'tr' ? 'Rüzgar' : 'Wind'} ${wDelta > 0 ? '+' : ''}${wDelta}%`}
                        </td>
                        {rowCells.map((cell) => {
                          const isBase = cell.windDeltaPct === 0 && cell.tariffDeltaPct === 0 && capexShiftPct === 0;
                          const cellBg =
                            cell.viability === 'strong'
                              ? 'bg-emerald-50/75 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-800/60'
                              : cell.viability === 'moderate'
                                ? 'bg-amber-50/75 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-800/60'
                                : 'bg-rose-50/75 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/60';
                          return (
                            <td key={cell.tariffDeltaPct} className="p-2 text-center">
                              <div
                                className={`rounded-xl border px-3 py-2 ${cellBg} ${
                                  isBase ? 'ring-2 ring-[#08829c] dark:ring-sky-400' : ''
                                }`}
                              >
                                <p className="text-sm font-bold">
                                  {formatPaybackStatus(cell.paybackYears, language).text}
                                </p>
                                <p className="text-[10px] opacity-85 mt-0.5">
                                  IRR %{cell.irrPct.toFixed(1)}
                                </p>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pro Detailed Engineering & Financial Assumptions + 20-Year Ledger */}
          <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {language === 'tr'
                  ? 'Detaylı Mühendislik Varsayımları & 20 Yıllık Nakit Akışı Tablosu'
                  : 'Detailed Engineering Assumptions & 20-Year Cashflow Ledger'}
              </h3>
              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                {language === 'tr'
                  ? 'İskonto %8 · Yıllık Degradasyon %0.5 · OPEX %2.6/yıl (+%1/yıl)'
                  : 'Discount 8% · Annual Degradation 0.5% · OPEX 2.6%/yr (+1%/yr)'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono tabular-nums">
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  {language === 'tr' ? 'Brüt / Net AEP' : 'Gross / Net AEP'}
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {Math.round(result.grossAepMWh).toLocaleString(locale)} / {Math.round(result.netAepMWh).toLocaleString(locale)} MWh
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  {language === 'tr' ? 'Türbin Çalışma Aralığı' : 'Turbine Wind Range'}
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {selectedTurbine.cutInMs}–{selectedTurbine.ratedMs}–{selectedTurbine.cutOutMs} m/s
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  {language === 'tr' ? 'Teşvik Sonrası CAPEX' : 'Post-Incentive CAPEX'}
                </p>
                <p className="mt-1 font-semibold text-emerald-700 dark:text-emerald-400">
                  {formatCurrencyAmount(result.effectiveCapexAfterIncentiveUsd, currency, true)}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3">
                <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                  {language === 'tr' ? 'Birim Yatırım Maliyeti' : 'Unit CAPEX'}
                </p>
                <p className="mt-1 font-semibold text-slate-900 dark:text-white">
                  {formatCurrencyAmount(selectedTurbine.capexPerKWUsd, currency)} / kW
                </p>
              </div>
            </div>

            <div className="overflow-x-auto max-h-[260px] overflow-y-auto border border-slate-200/80 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2.5 px-4 font-sans font-semibold">{language === 'tr' ? 'Yıl' : 'Year'}</th>
                    <th className="py-2.5 px-4 font-sans font-semibold text-right">
                      {language === 'tr' ? 'Verim Katsayısı' : 'Retention'}
                    </th>
                    <th className="py-2.5 px-4 font-sans font-semibold text-right">
                      {language === 'tr' ? 'Yıllık Net Nakit Akışı' : 'Annual Net Cashflow'}
                    </th>
                    <th className="py-2.5 px-4 font-sans font-semibold text-right">
                      {language === 'tr' ? 'Kümülatif Bakiye' : 'Cumulative Balance'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {result.cashflow20Yr.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/35">
                      <td className="py-2 px-4 font-semibold text-slate-900 dark:text-white">
                        {language === 'tr' ? `${row.year}. Yıl` : `Year ${row.year}`}
                      </td>
                      <td className="py-2 px-4 text-right text-slate-500 dark:text-slate-400">
                        %{(Math.pow(0.995, row.year - 1) * 100).toFixed(1)}
                      </td>
                      <td className="py-2 px-4 text-right text-[#08829c] dark:text-sky-400 font-semibold">
                        {formatCurrencyAmount(row.annualUsd, currency)}
                      </td>
                      <td
                        className={`py-2 px-4 text-right font-semibold ${
                          row.cumulativeUsd >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrencyAmount(row.cumulativeUsd, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 04. Explainable AI Engineering Report */}
          <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span>
                    {language === 'tr'
                      ? '04. Açıklanabilir AI Fizibilite Değerlendirmesi'
                      : '04. Explainable AI Feasibility Review'}
                  </span>
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {language === 'tr'
                    ? 'Canlı ERA5 rüzgar fiziği, saatlik mahsuplaşma ve finansal metrikleri temel alarak saha özelinde şeffaf mühendislik yorumu üretir.'
                    : 'Generates a grounded engineering pre-feasibility review from live ERA5 wind physics, hourly net-metering, and financial outputs.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onGenerateAiReport}
                disabled={aiLoading}
                data-testid="pro-ai-report-btn"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#073b4c] hover:bg-[#052c39] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer shrink-0"
              >
                {aiLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                <span>
                  {aiLoading
                    ? language === 'tr' ? 'Değerlendirme hazırlanıyor...' : 'Generating review...'
                    : language === 'tr' ? 'AI Değerlendirmesi Oluştur' : 'Generate AI Review'}
                </span>
              </button>
            </div>

            {aiError && (
              <div
                role="alert"
                data-testid="pro-ai-report-error"
                className="mt-3 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
              >
                {aiError}
              </div>
            )}

            {aiReport && (
              <div
                data-testid="pro-ai-report-result"
                className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs"
              >
                <div className="md:col-span-3 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {aiReport.summary}
                </div>
                <div>
                  <p className="font-semibold text-emerald-700 dark:text-emerald-400 mb-1.5">
                    {language === 'tr' ? 'Güçlü Yönler' : 'Strengths'}
                  </p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {aiReport.strengths.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-amber-700 dark:text-amber-400 mb-1.5">
                    {language === 'tr' ? 'Dikkat Edilmesi Gerekenler' : 'Key Considerations'}
                  </p>
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {aiReport.considerations.map((c, idx) => (
                      <li key={idx}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-semibold text-[#08829c] dark:text-sky-400 mb-1.5">
                    {language === 'tr' ? 'Önerilen Sonraki Adım' : 'Recommended Next Step'}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {aiReport.nextStep}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ==================================================================== */}
      {/* TAB 4: 4. Analiz Karşılaştırma                                       */}
      {/* ==================================================================== */}
      {activeTab === 'compare' && (
        <div data-testid="tab-panel-compare">
          <AnalysisComparisonView
            savedAnalyses={savedAnalyses}
            selectedIds={comparedIds}
            activeAnalysisId={activeAnalysisId}
            language={language}
            currency={currency}
            onToggleSelect={onToggleCompareId}
            onOpenAnalysis={onOpenSavedAnalysis}
            onDeleteAnalysis={onDeleteSavedAnalysis}
            onStartNewAnalysis={onStartNewAnalysis}
          />
        </div>
      )}
    </section>
  );
}
