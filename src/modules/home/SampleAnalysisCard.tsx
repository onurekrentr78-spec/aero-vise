import { useMemo } from 'react';
import { MapPin, Wind } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { DEFAULT_TARIFF_USD_PER_KWH, PRESET_WIND_SITES } from '../analysis/analysisConfig';
import { calculateWindFeasibility, formatCurrencyAmount, formatPaybackStatus } from '../analysis/windPhysics';

export function SampleAnalysisCard() {
  const { currency, language, t } = useAppSettings();
  const sampleSite = PRESET_WIND_SITES[0]; // Çeşme — Alaçatı

  const sampleResult = useMemo(
    () =>
      calculateWindFeasibility({
        lat: sampleSite.lat,
        lng: sampleSite.lng,
        turbinePowerMW: 3.6,
        turbineCount: 1,
        hubHeightM: 100,
        terrain: sampleSite.terrain,
        tariffUsdPerKwh: DEFAULT_TARIFF_USD_PER_KWH,
        elevationM: sampleSite.elevationM,
        baseWindSpeed80mOverride: sampleSite.baseWindSpeed80m,
      }),
    [sampleSite]
  );

  const paybackDisplay = formatPaybackStatus(sampleResult.paybackYears, language);

  return (
    <div
      className="w-full max-w-[468px] rounded-3xl bg-white/65 dark:bg-slate-900/65 border border-white/55 dark:border-slate-700/75 shadow-[0_24px_60px_rgba(0,44,104,0.22)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.48)] backdrop-blur-md p-5 sm:p-7 lg:p-8 text-slate-900 dark:text-slate-100"
      data-testid="hero-sample-analysis"
    >
      <div className="pb-4 sm:pb-5 border-b border-slate-300/60 dark:border-slate-700/70">
        <p className="text-sm sm:text-base font-semibold text-[#06697f] dark:text-sky-300">
          {t.hero.sampleTitle}
        </p>
        <p className="mt-1 sm:mt-1.5 text-base sm:text-lg font-semibold text-slate-900 dark:text-white flex items-center gap-2 leading-snug">
          <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-[#06697f] dark:text-sky-300 shrink-0" aria-hidden="true" />
          <span>{t.hero.sampleSubtitle}</span>
        </p>
      </div>

      {/* Primary KPI grid */}
      <div className="grid grid-cols-2 gap-x-4 sm:gap-x-6 gap-y-5 sm:gap-y-6 py-5 sm:py-6">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">{t.hero.installedPower}</p>
          <p className="mt-1 sm:mt-1.5 font-mono tabular-nums text-2xl sm:text-[1.75rem] xl:text-[2rem] leading-tight font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            {sampleResult.installedCapacityMW.toFixed(1)} MW
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">{t.hero.annualProduction}</p>
          <p className="mt-1 sm:mt-1.5 font-mono tabular-nums text-2xl sm:text-[1.75rem] xl:text-[2rem] leading-tight font-semibold text-slate-900 dark:text-white whitespace-nowrap">
            {sampleResult.annualEnergyGWh.toFixed(1)} GWh
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">{t.hero.estPayback}</p>
          <p
            data-testid="sample-payback-years"
            className="mt-1 sm:mt-1.5 font-mono tabular-nums text-2xl sm:text-[1.75rem] xl:text-[2rem] leading-tight font-semibold text-[#06697f] dark:text-sky-300 whitespace-nowrap"
          >
            {paybackDisplay.text}
          </p>
        </div>

        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">{t.hero.estRevenue}</p>
          <p
            className="mt-1 sm:mt-1.5 font-mono tabular-nums text-2xl sm:text-[1.75rem] xl:text-[2rem] leading-tight font-semibold text-slate-900 dark:text-white whitespace-nowrap"
            data-testid="sample-annual-revenue"
          >
            {formatCurrencyAmount(sampleResult.annualNetCashflowUsd, currency, true)}
          </p>
        </div>
      </div>

      {/* Compact monthly sparkline bar preview */}
      <div className="pt-4 sm:pt-5 border-t border-slate-300/60 dark:border-slate-700/70">
        <div className="flex flex-wrap items-center justify-between text-xs sm:text-base text-slate-700 dark:text-slate-300 mb-3 gap-2">
          <span className="inline-flex items-center gap-1.5 sm:gap-2 font-medium">
            <Wind className="w-4 h-4 text-[#06697f] dark:text-sky-300 shrink-0" aria-hidden="true" />
            {t.hero.windSpeedLabel}
          </span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {sampleResult.windSpeedHubMs.toFixed(1)} m/s · CF {sampleResult.capacityFactorPct}%
          </span>
        </div>

        <div className="grid grid-cols-12 items-end gap-1 sm:gap-1.5 h-12 sm:h-14" aria-hidden="true">
          {sampleResult.monthlyDistributionMWh.map((val, idx) => {
            const min = Math.min(...sampleResult.monthlyDistributionMWh);
            const max = Math.max(...sampleResult.monthlyDistributionMWh);
            const pct = Math.round(35 + ((val - min) / Math.max(1, max - min)) * 65);
            return (
              <div
                key={idx}
                className="rounded-t-xs bg-[#08829c]/80 dark:bg-sky-400/75 transition-all"
                style={{ height: `${pct}%` }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
