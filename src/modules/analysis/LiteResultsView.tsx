import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileText,
  Leaf,
  Loader2,
  Scale,
  Wind,
} from 'lucide-react';
import type { CurrencyCode, TurbineCatalogItem } from './analysisConfig';
import {
  formatCurrencyAmount,
  formatPaybackStatus,
  type EngineeringAnalysisResult,
} from './windPhysics';
import { MonthlyWindGenerationChart } from './EngineeringCharts';
import { TermHelpButton } from './TermHelpButton';
import type { ExplainableAiReport } from '../ai/aiClient';

interface LiteResultsViewProps {
  language: 'tr' | 'en';
  currency: CurrencyCode;
  result: EngineeringAnalysisResult;
  selectedTurbine: TurbineCatalogItem;
  turbineCount: number;
  savedCount: number;
  onSwitchToPro: () => void;
  onOpenCompare: () => void;
  aiReport: ExplainableAiReport | null;
  aiLoading: boolean;
  aiError: string | null;
  onGenerateAiReport: () => void;
}

export function LiteResultsView({
  language,
  currency,
  result,
  selectedTurbine,
  turbineCount,
  savedCount,
  onSwitchToPro,
  onOpenCompare,
  aiReport,
  aiLoading,
  aiError,
  onGenerateAiReport,
}: LiteResultsViewProps) {
  const locale = language === 'tr' ? 'tr-TR' : 'en-US';
  const coveragePct =
    result.annualConsumptionMWh > 0
      ? Math.round((result.netAepMWh / result.annualConsumptionMWh) * 100)
      : 0;

  const windGrade =
    result.windSpeedHubMs >= 7.0
      ? {
          labelTr: 'Yüksek Rüzgar Potansiyeli',
          labelEn: 'High Wind Potential',
          tone: 'text-emerald-700 dark:text-emerald-400',
          descTr: 'Seçilen konum ve kule yüksekliği ticari rüzgar üretimi için güçlü bir rüzgar koridorunda yer alıyor.',
          descEn: 'This site and hub height lie in a strong wind corridor suitable for commercial wind output.',
        }
      : result.windSpeedHubMs >= 5.2
        ? {
            labelTr: 'Orta Rüzgar Potansiyeli',
            labelEn: 'Moderate Wind Potential',
            tone: 'text-[#08829c] dark:text-sky-400',
            descTr: 'Öz tüketim ve teşvik destekli yatırımlar için değerlendirilebilir; yüksek kule ve Class III türbin avantaj sağlar.',
            descEn: 'Viable for self-consumption and incentive-backed projects; taller towers and Class III turbines improve yield.',
          }
        : {
            labelTr: 'Düşük Rüzgar Potansiyeli',
            labelEn: 'Low Wind Potential',
            tone: 'text-amber-700 dark:text-amber-400',
            descTr: 'Bu noktada ortalama rüzgar hızı sınırlı. Daha yüksek bir sırt seçilmesi veya hibrit/GES alternatifi önerilir.',
            descEn: 'Average wind speed is limited here. Consider a higher ridge location or a hybrid/solar alternative.',
          };

  const resRow = result.hybridMatrix.find((r) => r.id === 'res');
  const gesRow = result.hybridMatrix.find((r) => r.id === 'ges');
  const hasManualIncentive = (result.manualIncentivePct ?? 0) > 0;
  const displayedPaybackYears = hasManualIncentive
    ? result.paybackAfterIncentiveYears
    : result.paybackYears;
  const paybackStatus = formatPaybackStatus(displayedPaybackYears, language, result.annualNetCashflowUsd);
  const basePaybackStatus = formatPaybackStatus(result.paybackYears, language, result.annualNetCashflowUsd);
  const resRowPayback = formatPaybackStatus(resRow?.paybackYears, language);
  const gesRowPayback = formatPaybackStatus(gesRow?.paybackYears, language);

  return (
    <section
      className="mt-6 space-y-6"
      aria-label={language === 'tr' ? 'Basit analiz özeti' : 'Simple analysis summary'}
      data-testid="lite-results-view"
    >
      {/* 4 Plain-Language Headline KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <span>{language === 'tr' ? 'Yıllık Net Üretim' : 'Annual Net Generation'}</span>
            <TermHelpButton termId="net_aep" />
          </p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#08829c] dark:text-sky-400">
            {Math.round(result.netAepMWh).toLocaleString(locale)} MWh
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums inline-flex items-center gap-1">
            <span>{language === 'tr' ? 'Kapasite Faktörü' : 'Capacity Factor'}: %{result.capacityFactorPct}</span>
            <TermHelpButton termId="capacity_factor" />
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {language === 'tr' ? 'Tahmini Yatırım Tutarı' : 'Estimated Investment'}
          </p>
          <p className="mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            {formatCurrencyAmount(
              hasManualIncentive ? result.effectiveCapexAfterIncentiveUsd : result.totalCapexUsd,
              currency,
              true
            )}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
            {hasManualIncentive
              ? language === 'tr'
                ? `%${result.manualIncentivePct} teşvik sonrası · Brüt ${formatCurrencyAmount(result.totalCapexUsd, currency, true)}`
                : `After ${result.manualIncentivePct}% grant · Gross ${formatCurrencyAmount(result.totalCapexUsd, currency, true)}`
              : `${turbineCount}× ${selectedTurbine.powerBadge} · ${result.hubHeightM}m`}
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {language === 'tr' ? 'Tahmini Amortisman' : 'Estimated Payback'}
          </p>
          <p
            data-testid="lite-payback-value"
            className={`mt-2 font-mono tabular-nums font-bold ${
              paybackStatus.isViable
                ? 'text-2xl sm:text-3xl text-slate-900 dark:text-white'
                : 'text-xl sm:text-2xl text-amber-600 dark:text-amber-400'
            }`}
          >
            {paybackStatus.text}
          </p>
          {paybackStatus.reason && (
            <p className="mt-1.5 text-[11px] text-amber-700 dark:text-amber-400/90 leading-snug">
              {paybackStatus.reason}
            </p>
          )}
          {hasManualIncentive && (
            <p
              data-testid="lite-post-incentive-payback"
              className="mt-1.5 text-xs font-mono tabular-nums text-emerald-700 dark:text-emerald-400"
            >
              {language === 'tr'
                ? `%${result.manualIncentivePct} teşvikli · Teşviksiz: ${basePaybackStatus.text}`
                : `${result.manualIncentivePct}% incentive · Base: ${basePaybackStatus.text}`}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {language === 'tr' ? 'Yıllık Net Kazanç' : 'Annual Net Savings'}
          </p>
          <p
            className={`mt-2 font-mono tabular-nums text-2xl sm:text-3xl font-bold ${
              result.annualNetCashflowUsd < 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-700 dark:text-emerald-400'
            }`}
          >
            {formatCurrencyAmount(result.annualNetCashflowUsd, currency, true)}
          </p>
          <p className="mt-1.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
            {result.annualNetCashflowUsd < 0
              ? `${language === 'tr' ? 'OPEX:' : 'OPEX:'} ${formatCurrencyAmount(result.annualOpexUsd, currency, true)}/${language === 'tr' ? 'yıl' : 'yr'}`
              : `${result.co2OffsetTonsPerYear.toLocaleString(locale)} t CO₂ / ${language === 'tr' ? 'yıl' : 'yr'}`}
          </p>
        </div>
      </div>

      {/* Plain-Language Site Verdict Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center gap-2">
              <Wind className={`w-4 h-4 shrink-0 ${windGrade.tone}`} aria-hidden="true" />
              <h2 className={`font-display text-base font-bold ${windGrade.tone}`}>
                {language === 'tr' ? windGrade.labelTr : windGrade.labelEn} ·{' '}
                <span className="font-mono">{result.windSpeedHubMs.toFixed(2)} m/s</span>
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'tr' ? windGrade.descTr : windGrade.descEn}
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
              <p className="text-slate-500 dark:text-slate-400">
                {language === 'tr' ? 'Tüketim Karşılama' : 'Consumption Coverage'}
              </p>
              <p className="mt-1 font-mono tabular-nums text-lg font-bold text-slate-900 dark:text-white">
                %{coveragePct}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
              <p className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
                <span>{language === 'tr' ? 'Yasal 2× Sınır' : 'Legal 2× Cap'}</span>
                <TermHelpButton termId="two_x_limit" />
              </p>
              <p className="mt-1 font-semibold flex items-center gap-1.5 text-sm text-slate-900 dark:text-white">
                {result.withinTwoXLimit ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{language === 'tr' ? 'Uygun' : 'Within Limit'}</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                    <span>{language === 'tr' ? 'Sınır Aşımı' : 'Over Limit'}</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 2 Simple Visual Cards: 12-Month Output + Wind vs Solar Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
          <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white mb-4">
            {language === 'tr'
              ? '12 Aylık Tahmini Elektrik Üretimi (MWh)'
              : '12-Month Estimated Electricity Output (MWh)'}
          </h3>
          <MonthlyWindGenerationChart
            monthlyNetMWh={result.monthlyNetMWh}
            monthlyWindMs={result.monthlyWindMs}
            language={language}
          />
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
              {language === 'tr' ? 'Rüzgar vs. Güneş Hızlı Bakış' : 'Wind vs. Solar Quick Snapshot'}
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {language === 'tr'
                ? 'Aynı kurulu güçte rüzgar ve güneş santralinin temel özeti.'
                : 'Quick comparison of wind versus equivalent solar capacity.'}
            </p>

            <div className="mt-4 space-y-3 font-mono tabular-nums text-xs">
              {resRow && (
                <div className="rounded-xl bg-cyan-50/50 dark:bg-sky-950/30 border border-[#08829c]/40 dark:border-sky-400/40 p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-sans font-bold text-slate-900 dark:text-white">
                      {language === 'tr' ? 'Rüzgar (RES)' : 'Wind (RES)'}
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {language === 'tr' ? 'Öz Tüketim' : 'Self-Cons.'}: %{resRow.hourlySelfConsumptionPct}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#08829c] dark:text-sky-400">
                      {resRow.annualGenMWh.toLocaleString(locale)} MWh
                    </p>
                    <p
                      className={`mt-0.5 ${
                        resRowPayback.isViable
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'text-amber-600 dark:text-amber-400 font-semibold'
                      }`}
                    >
                      {resRowPayback.text}
                    </p>
                  </div>
                </div>
              )}

              {gesRow && (
                <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-sans font-bold text-slate-900 dark:text-white">
                      {language === 'tr' ? 'Eşdeğer Güneş (GES)' : 'Equivalent Solar (PV)'}
                    </p>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      {language === 'tr' ? 'Öz Tüketim' : 'Self-Cons.'}: %{gesRow.hourlySelfConsumptionPct}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-slate-900 dark:text-white">
                      {gesRow.annualGenMWh.toLocaleString(locale)} MWh
                    </p>
                    <p
                      className={`mt-0.5 ${
                        gesRowPayback.isViable
                          ? 'text-slate-600 dark:text-slate-300'
                          : 'text-amber-600 dark:text-amber-400 font-semibold'
                      }`}
                    >
                      {gesRowPayback.text}
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
                <span className="font-sans text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  <span>{language === 'tr' ? 'Yıllık SKDM Karbon Kazancı' : 'Annual CBAM Carbon Value'}</span>
                  <TermHelpButton termId="skdm_cbam" />
                </span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {formatCurrencyAmount(result.skdmAnnualBenefitUsd, currency, true)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onSwitchToPro}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#073b4c] hover:bg-[#052c39] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{language === 'tr' ? 'Pro Detaylı Rapora Geç' : 'Switch to Pro Detailed Report'}</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onOpenCompare}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-[#08829c]/60 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Scale className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {language === 'tr' ? `Karşılaştır (${savedCount})` : `Compare (${savedCount})`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact AI Executive Summary Card */}
      <div className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#08829c] dark:text-sky-400 shrink-0" aria-hidden="true" />
              <span>{language === 'tr' ? 'Kısa AI Fizibilite Özeti' : 'Quick AI Feasibility Summary'}</span>
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {language === 'tr'
                ? 'Yatırım kararınız için sade ve anlaşılır bir yapay zeka ön değerlendirmesi oluşturun.'
                : 'Generate a plain-language AI pre-feasibility takeaway for your investment decision.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGenerateAiReport}
            disabled={aiLoading}
            data-testid="lite-ai-report-btn"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer shrink-0"
          >
            {aiLoading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>
              {aiLoading
                ? language === 'tr' ? 'Hazırlanıyor...' : 'Generating...'
                : language === 'tr' ? 'Özet Yorum Oluştur' : 'Generate Summary'}
            </span>
          </button>
        </div>

        {aiError && (
          <div
            role="alert"
            data-testid="lite-ai-report-error"
            className="mt-3 rounded-xl border border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/35 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300"
          >
            {aiError}
          </div>
        )}

        {aiReport && (
          <div
            data-testid="lite-ai-report-result"
            className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2 text-sm text-slate-700 dark:text-slate-200 leading-relaxed"
          >
            <p>{aiReport.summary}</p>
            <p className="text-xs font-medium text-[#08829c] dark:text-sky-400">
              {language === 'tr' ? 'Önerilen Adım: ' : 'Next Step: '}
              {aiReport.nextStep}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
