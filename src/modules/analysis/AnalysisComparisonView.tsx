import React, { useMemo } from 'react';
import {
  Award,
  Check,
  ExternalLink,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react';
import type { CurrencyCode } from './analysisConfig';
import { formatCurrencyAmount, formatPaybackStatus } from './windPhysics';
import {
  MAX_COMPARISON_ITEMS,
  computeComparisonWinners,
  type SavedAnalysisRecord,
} from './analysisHistory';

const SERIES_COLORS = ['#08829c', '#0f766e', '#2563eb', '#d97706'] as const;
const MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface AnalysisComparisonViewProps {
  savedAnalyses: SavedAnalysisRecord[];
  selectedIds: string[];
  activeAnalysisId: string | null;
  language: 'tr' | 'en';
  currency: CurrencyCode;
  onToggleSelect: (id: string) => void;
  onOpenAnalysis: (record: SavedAnalysisRecord) => void;
  onDeleteAnalysis: (id: string) => void;
  onStartNewAnalysis: () => void;
}

function formatShortDate(iso: string, language: 'tr' | 'en'): string {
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

export function AnalysisComparisonView({
  savedAnalyses,
  selectedIds,
  activeAnalysisId,
  language,
  currency,
  onToggleSelect,
  onOpenAnalysis,
  onDeleteAnalysis,
  onStartNewAnalysis,
}: AnalysisComparisonViewProps) {
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const months = language === 'tr' ? MONTHS_TR : MONTHS_EN;

  const comparedRecords = useMemo(() => {
    const map = new Map(savedAnalyses.map((r) => [r.id, r]));
    return selectedIds
      .map((id) => map.get(id))
      .filter((r): r is SavedAnalysisRecord => Boolean(r));
  }, [savedAnalyses, selectedIds]);

  const winners = useMemo(
    () => computeComparisonWinners(comparedRecords),
    [comparedRecords]
  );

  // Chart scaling for Annual AEP horizontal bars
  const maxAep = useMemo(
    () => Math.max(10, ...comparedRecords.map((r) => r.result.netAepMWh)),
    [comparedRecords]
  );

  // Chart scaling for 12-Month overlay line chart
  const maxMonthlyMWh = useMemo(() => {
    let m = 10;
    for (const r of comparedRecords) {
      for (const v of r.result.monthlyNetMWh) {
        if (v > m) m = v;
      }
    }
    return Math.ceil(m * 1.12);
  }, [comparedRecords]);

  const getEffectivePayback = (r: SavedAnalysisRecord) =>
    (r.result.manualIncentivePct ?? r.manualIncentivePct ?? 0) > 0
      ? r.result.paybackAfterIncentiveYears
      : r.result.paybackYears;

  const winnerTag = (isWinner: boolean) =>
    isWinner ? (
      <span className="ml-1.5 font-sans text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
        {language === 'tr' ? '· En İyi' : '· Best'}
      </span>
    ) : null;

  return (
    <div className="space-y-6" data-testid="analysis-comparison-view">
      {/* Saved Analyses Selector Panel */}
      <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Scale className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
              <span>
                {language === 'tr'
                  ? 'Önceki Analizler ve Karşılaştırma Seçimi'
                  : 'Previous Analyses & Comparison Selection'}
              </span>
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {language === 'tr'
                ? `Kayıtlı analizlerinizden en fazla ${MAX_COMPARISON_ITEMS} tanesini seçerek yan yana kıyaslayın (${comparedRecords.length}/${MAX_COMPARISON_ITEMS} seçili).`
                : `Select up to ${MAX_COMPARISON_ITEMS} saved analyses to compare side by side (${comparedRecords.length}/${MAX_COMPARISON_ITEMS} selected).`}
            </p>
          </div>

          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === 'tr' ? 'Yeni Analiz Ekle' : 'Add New Analysis'}</span>
          </button>
        </div>

        {savedAnalyses.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {language === 'tr'
                ? 'Henüz kayıtlı bir analiz bulunmuyor.'
                : 'No saved analyses yet.'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {language === 'tr'
                ? 'Haritadan bir konum seçip analizi başlattığınızda sonuçlar otomatik kaydedilir.'
                : 'Select a location on the map and start an analysis to save it automatically.'}
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {savedAnalyses.map((rec) => {
              const selIndex = selectedIds.indexOf(rec.id);
              const isSelected = selIndex !== -1;
              const color = isSelected ? SERIES_COLORS[selIndex % SERIES_COLORS.length] : undefined;
              const isActive = rec.id === activeAnalysisId;

              return (
                <div
                  key={rec.id}
                  className={`rounded-xl border p-3.5 transition-colors flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-cyan-50/50 dark:bg-sky-950/30 border-[#08829c] dark:border-sky-400'
                      : 'bg-slate-50/70 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleSelect(rec.id)}
                      aria-pressed={isSelected}
                      aria-label={
                        language === 'tr'
                          ? `${rec.siteTitle} analizini karşılaştırmaya ekle/çıkar`
                          : `Toggle ${rec.siteTitle} in comparison`
                      }
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        isSelected
                          ? 'text-white border-transparent'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600'
                      }`}
                      style={isSelected && color ? { backgroundColor: color } : undefined}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {rec.siteTitle}
                        </p>
                        {isActive && (
                          <span className="text-[10px] font-semibold text-[#08829c] dark:text-sky-400 shrink-0">
                            {language === 'tr' ? 'Aktif' : 'Current'}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 truncate">
                        {rec.turbineCount}× {rec.turbineName} · {rec.hubHeightM}m
                      </p>
                      <p className="mt-1 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {rec.result.windSpeedHubMs.toFixed(2)} m/s ·{' '}
                        <strong>{Math.round(rec.result.netAepMWh).toLocaleString(locale)} MWh</strong> ·{' '}
                        {formatPaybackStatus(getEffectivePayback(rec), language, rec.result.annualNetCashflowUsd).text}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800/80 text-[11px]">
                    <span className="font-mono text-slate-400 dark:text-slate-500">
                      {formatShortDate(rec.createdAt, language)}
                    </span>
                    <div className="flex items-center gap-2">
                      {!isActive && (
                        <button
                          type="button"
                          onClick={() => onOpenAnalysis(rec)}
                          className="inline-flex items-center gap-1 font-semibold text-[#08829c] dark:text-sky-400 hover:underline cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                          <span>{language === 'tr' ? 'Sonucu Aç' : 'Open'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteAnalysis(rec.id)}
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
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fewer than 2 selected prompt */}
      {comparedRecords.length < 2 ? (
        <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-8 text-center">
          <p className="font-display text-base font-bold text-slate-900 dark:text-white">
            {language === 'tr'
              ? 'Yan yana karşılaştırma için en az 2 analiz seçin'
              : 'Select at least 2 analyses for side-by-side comparison'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {language === 'tr'
              ? 'Farklı bir konum, türbin modeli veya kule yüksekliği ile yeni bir analiz çalıştırarak önceki analizlerinizle detaylı şekilde kıyaslayabilirsiniz.'
              : 'Run another analysis with a different location, turbine model, or hub height to compare against your previous runs.'}
          </p>
          <button
            type="button"
            onClick={onStartNewAnalysis}
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{language === 'tr' ? 'Yeni Analiz Başlat' : 'Start New Analysis'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Winner Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              {
                label: language === 'tr' ? 'En Yüksek Net Üretim' : 'Highest Net AEP',
                winnerId: winners.bestAepId,
                valueFn: (r: SavedAnalysisRecord) =>
                  `${Math.round(r.result.netAepMWh).toLocaleString(locale)} MWh/yıl`,
              },
              {
                label: language === 'tr' ? 'En Kısa Amortisman' : 'Shortest Payback',
                winnerId: winners.bestPaybackId,
                valueFn: (r: SavedAnalysisRecord) =>
                  formatPaybackStatus(getEffectivePayback(r), language, r.result.annualNetCashflowUsd).text,
              },
              {
                label: language === 'tr' ? 'En Yüksek Kapasite Faktörü' : 'Highest Capacity Factor',
                winnerId: winners.bestCfId,
                valueFn: (r: SavedAnalysisRecord) => `%${r.result.capacityFactorPct}`,
              },
              {
                label: language === 'tr' ? 'En Yüksek 20 Yıllık NPV' : 'Highest 20-Yr NPV',
                winnerId: winners.bestNpvId,
                valueFn: (r: SavedAnalysisRecord) =>
                  formatCurrencyAmount(r.result.npv20YrUsd, currency, true),
              },
            ].map((item) => {
              const rec = comparedRecords.find((r) => r.id === item.winnerId);
              return (
                <div
                  key={item.label}
                  className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4"
                >
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </p>
                  <p className="mt-1.5 font-mono tabular-nums text-lg font-bold text-[#08829c] dark:text-sky-400">
                    {rec ? item.valueFn(rec) : '—'}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                    {rec ? rec.siteTitle : '—'}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Side-by-Side Visual Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bar Chart: Annual Net AEP & Capacity Factor */}
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-4">
                {language === 'tr'
                  ? 'Yıllık Net Üretim (MWh) & Kapasite Faktörü Kıyaslaması'
                  : 'Annual Net Generation (MWh) & Capacity Factor Comparison'}
              </h3>
              <div className="space-y-4">
                {comparedRecords.map((rec, idx) => {
                  const pct = Math.max(4, Math.round((rec.result.netAepMWh / maxAep) * 100));
                  const color = SERIES_COLORS[idx % SERIES_COLORS.length];
                  return (
                    <div key={rec.id} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-xs">
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {rec.siteTitle}{' '}
                          <span className="font-normal text-slate-400 dark:text-slate-500">
                            ({rec.hubHeightM}m)
                          </span>
                        </span>
                        <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white shrink-0">
                          {Math.round(rec.result.netAepMWh).toLocaleString(locale)} MWh · CF %{rec.result.capacityFactorPct}
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Multi-line 12-Month Generation Overlay Chart */}
            <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-3">
                {language === 'tr'
                  ? '12 Aylık Üretim Eğrisi Kıyaslaması (MWh)'
                  : '12-Month Generation Curve Comparison (MWh)'}
              </h3>

              <svg
                viewBox="0 0 540 210"
                className="w-full h-auto"
                role="img"
                aria-label={language === 'tr' ? '12 aylık üretim kıyaslama grafiği' : '12-month generation comparison chart'}
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = 175 - t * 150;
                  const val = Math.round(maxMonthlyMWh * t);
                  return (
                    <g key={t}>
                      <line
                        x1="44"
                        y1={y}
                        x2="522"
                        y2={y}
                        stroke="currentColor"
                        strokeOpacity="0.1"
                        strokeDasharray="3 3"
                      />
                      <text
                        x="38"
                        y={y + 3}
                        textAnchor="end"
                        fontSize="10"
                        className="fill-slate-400 font-mono"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {months.map((m, idx) => {
                  const x = 52 + (idx / 11) * 462;
                  return (
                    <text
                      key={m}
                      x={x}
                      y="196"
                      textAnchor="middle"
                      fontSize="10"
                      className="fill-slate-500 dark:fill-slate-400 font-sans"
                    >
                      {m}
                    </text>
                  );
                })}

                {comparedRecords.map((rec, rIdx) => {
                  const color = SERIES_COLORS[rIdx % SERIES_COLORS.length];
                  const pts = rec.result.monthlyNetMWh
                    .map((val, mIdx) => {
                      const x = 52 + (mIdx / 11) * 462;
                      const y = 175 - (val / maxMonthlyMWh) * 150;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <g key={rec.id}>
                      <polyline
                        fill="none"
                        stroke={color}
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        points={pts}
                      />
                      {rec.result.monthlyNetMWh.map((val, mIdx) => {
                        const x = 52 + (mIdx / 11) * 462;
                        const y = 175 - (val / maxMonthlyMWh) * 150;
                        return (
                          <circle
                            key={`${rec.id}-${mIdx}`}
                            cx={x}
                            cy={y}
                            r="3"
                            fill={color}
                          />
                        );
                      })}
                    </g>
                  );
                })}
              </svg>

              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                {comparedRecords.map((rec, idx) => (
                  <span key={rec.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                    />
                    <span className="truncate max-w-[180px]">{rec.siteTitle}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Full Engineering & Financial Comparison Matrix Table */}
          <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mb-4">
              {language === 'tr'
                ? 'Detaylı Teknik & Finansal Karşılaştırma Tablosu'
                : 'Detailed Technical & Financial Comparison Matrix'}
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-4 font-semibold text-slate-500 dark:text-slate-400 min-w-[190px]">
                      {language === 'tr' ? 'Parametre / Metrik' : 'Parameter / Metric'}
                    </th>
                    {comparedRecords.map((rec, idx) => (
                      <th
                        key={rec.id}
                        className="py-3 px-4 font-semibold text-slate-900 dark:text-white min-w-[175px]"
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: SERIES_COLORS[idx % SERIES_COLORS.length] }}
                          />
                          <span className="truncate max-w-[180px]">{rec.siteTitle}</span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] font-normal text-slate-400 dark:text-slate-500">
                          {rec.lat.toFixed(3)}°N, {rec.lng.toFixed(3)}°E · {formatShortDate(rec.createdAt, language)}
                        </p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Türbin & Kurulu Güç' : 'Turbine & Capacity'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 font-sans text-slate-800 dark:text-slate-200">
                        <span className="font-semibold">{rec.turbineCount}× {rec.turbineName}</span>
                        <span className="block font-mono text-[11px] text-slate-500 dark:text-slate-400">
                          {rec.result.installedCapacityMW >= 1
                            ? `${rec.result.installedCapacityMW.toFixed(2)} MW`
                            : `${Math.round(rec.result.installedCapacityKW)} kW`}{' '}
                          · {rec.hubHeightM}m Hub · {rec.result.elevationM}m
                        </span>
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Ort. Rüzgar Hızı v(hub)' : 'Mean Wind Speed v(hub)'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 font-semibold text-[#08829c] dark:text-sky-400">
                        {rec.result.windSpeedHubMs.toFixed(2)} m/s
                        {winnerTag(winners.bestWindId === rec.id)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Güç Yoğunluğu & Weibull' : 'Power Density & Weibull'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 text-slate-800 dark:text-slate-200">
                        {rec.result.powerDensityWm2} W/m² · k={rec.result.weibullK}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Yıllık Net Üretim (Net AEP)' : 'Annual Net Generation (AEP)'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {Math.round(rec.result.netAepMWh).toLocaleString(locale)} MWh
                        {winnerTag(winners.bestAepId === rec.id)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Kapasite Faktörü (CF)' : 'Capacity Factor (CF)'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                        %{rec.result.capacityFactorPct}
                        {winnerTag(winners.bestCfId === rec.id)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Saatlik Öz Tüketim / Kayıp' : 'Hourly Self-Cons. / Loss'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 text-slate-800 dark:text-slate-200">
                        %{rec.result.resHourlySelfConsumptionPct} / {rec.result.resHourlyLossPct.toFixed(1)}%
                        {winnerTag(winners.bestSelfConsumptionId === rec.id)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Toplam Yatırım (CAPEX)' : 'Total Investment (CAPEX)'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 text-slate-800 dark:text-slate-200">
                        {formatCurrencyAmount(rec.result.totalCapexUsd, currency, true)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Yıllık Net Nakit Akışı' : 'Annual Net Cashflow'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 font-semibold text-[#08829c] dark:text-sky-400">
                        {formatCurrencyAmount(rec.result.annualNetCashflowUsd, currency, true)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Basit Amortisman' : 'Simple Payback'}
                    </td>
                    {comparedRecords.map((rec) => {
                      const pct = rec.result.manualIncentivePct ?? rec.manualIncentivePct ?? 0;
                      return (
                        <td key={rec.id} className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {formatPaybackStatus(rec.result.paybackYears, language, rec.result.annualNetCashflowUsd).text}
                          {winnerTag(winners.bestPaybackId === rec.id && pct === 0)}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Teşvik Sonrası Amortisman' : 'Post-Incentive Payback'}
                    </td>
                    {comparedRecords.map((rec) => {
                      const pct = rec.result.manualIncentivePct ?? rec.manualIncentivePct ?? 0;
                      return (
                        <td key={rec.id} className="py-3 px-4 text-emerald-700 dark:text-emerald-400 font-semibold">
                          {pct > 0
                            ? `${formatPaybackStatus(rec.result.paybackAfterIncentiveYears, language, rec.result.annualNetCashflowUsd).text} (%${pct})`
                            : language === 'tr'
                              ? '— (%0)'
                              : '— (0%)'}
                          {winnerTag(winners.bestPaybackId === rec.id && pct > 0)}
                        </td>
                      );
                    })}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? '20 Yıllık NPV & IRR' : '20-Year NPV & IRR'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                        {formatCurrencyAmount(rec.result.npv20YrUsd, currency, true)} (IRR %{rec.result.irrPct})
                        {winnerTag(winners.bestNpvId === rec.id)}
                      </td>
                    ))}
                  </tr>

                  <tr>
                    <td className="py-3 pr-4 font-sans font-medium text-slate-600 dark:text-slate-300">
                      {language === 'tr' ? 'Yıllık CO₂ & SKDM Kazancı' : 'Annual CO₂ & CBAM Value'}
                    </td>
                    {comparedRecords.map((rec) => (
                      <td key={rec.id} className="py-3 px-4 text-slate-800 dark:text-slate-200">
                        {rec.result.co2OffsetTonsPerYear.toLocaleString(locale)} t ·{' '}
                        {formatCurrencyAmount(rec.result.skdmAnnualBenefitUsd, currency, true)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
