import React from 'react';
import { Check, Loader2 } from 'lucide-react';

export interface AnalysisLoadingStep {
  id: string;
  labelTr: string;
  labelEn: string;
}

export const ANALYSIS_LOADING_STEPS: AnalysisLoadingStep[] = [
  {
    id: 'era5',
    labelTr: 'ERA5 saatlik rüzgar ve rakım verileri alınıyor (8.760 saat)',
    labelEn: 'Fetching ERA5 hourly wind and elevation data (8,760 hours)',
  },
  {
    id: 'physics',
    labelTr: 'Weibull dağılımı, Hellmann kayması ve türbin güç eğrisi hesaplanıyor',
    labelEn: 'Computing Weibull distribution, Hellmann shear & turbine power curve',
  },
  {
    id: 'grid',
    labelTr: 'EPDK saatlik mahsuplaşma, 2x limit ve TEİAŞ şebeke katmanı işleniyor',
    labelEn: 'Evaluating EPDK hourly net-metering, 2x limit & TEIAS substation layer',
  },
  {
    id: 'finance',
    labelTr: '20 yıllık nakit akışı, teşvikler ve SKDM raporu hazırlanıyor',
    labelEn: 'Compiling 20-year cashflow, incentives & CBAM report',
  },
];

interface AnalysisLoadingScreenProps {
  language: 'tr' | 'en';
  siteTitle: string;
  lat: number;
  lng: number;
  turbineLabel: string;
  hubHeightM: number;
  activeStepIndex: number;
  progressPct: number;
}

export function AnalysisLoadingScreen({
  language,
  siteTitle,
  lat,
  lng,
  turbineLabel,
  hubHeightM,
  activeStepIndex,
  progressPct,
}: AnalysisLoadingScreenProps) {
  return (
    <section
      className="min-h-[72vh] flex items-center justify-center py-14 px-4"
      aria-live="polite"
      aria-busy="true"
      data-testid="analysis-loading-screen"
    >
      <div className="w-full max-w-[620px] rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-7 sm:p-10 shadow-sm">
        {/* Centered spinning AeroVise turbine emblem */}
        <div className="flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-2xl bg-cyan-50/90 dark:bg-sky-950/50 border border-cyan-200/80 dark:border-sky-800/70 flex items-center justify-center">
            <svg
              viewBox="0 0 64 64"
              className="w-12 h-12"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="32"
                y1="28"
                x2="32"
                y2="58"
                stroke="#08829c"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="dark:stroke-sky-400"
              />
              <line
                x1="22"
                y1="58"
                x2="42"
                y2="58"
                stroke="#08829c"
                strokeOpacity="0.45"
                strokeWidth="2.4"
                strokeLinecap="round"
                className="dark:stroke-sky-400"
              />
              <g
                className="aerovise-loading-rotor"
                style={{
                  transformBox: 'view-box',
                  transformOrigin: '32px 26px',
                  animation: 'aerovise-rotor-spin 2.2s linear infinite',
                }}
              >
                {[0, 120, 240].map((angle) => (
                  <path
                    key={angle}
                    d="M32 26 L30.2 8.5 C30.5 6.8 33.5 6.8 33.8 8.5 Z"
                    fill="#08829c"
                    className="dark:fill-sky-400"
                    transform={`rotate(${angle} 32 26)`}
                  />
                ))}
                <circle cx="32" cy="26" r="3.4" fill="#073b4c" className="dark:fill-white" />
              </g>
            </svg>
          </div>

          <h1 className="mt-6 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
            {language === 'tr' ? 'Analiz Başlatılıyor...' : 'Starting Analysis...'}
          </h1>

          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {siteTitle}
          </p>

          <p className="mt-1 font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {lat.toFixed(4)}°N, {lng.toFixed(4)}°E · {turbineLabel} · {hubHeightM}m Hub
          </p>
        </div>

        {/* Clean linear progress bar */}
        <div className="mt-7">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-2">
            <span className="text-slate-500 dark:text-slate-400 font-sans font-medium">
              {language === 'tr' ? 'Mühendislik Hesaplama Akışı' : 'Engineering Computation Pipeline'}
            </span>
            <span className="font-bold text-[#08829c] dark:text-sky-400">{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#08829c] dark:bg-sky-400 transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* 4 sequential pipeline steps */}
        <ol className="mt-7 space-y-3">
          {ANALYSIS_LOADING_STEPS.map((step, idx) => {
            const done = idx < activeStepIndex;
            const current = idx === activeStepIndex;
            return (
              <li
                key={step.id}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 border text-xs sm:text-sm transition-colors ${
                  done
                    ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-900/60 text-slate-900 dark:text-slate-100'
                    : current
                      ? 'bg-cyan-50/70 dark:bg-sky-950/35 border-[#08829c]/50 dark:border-sky-400/50 text-slate-900 dark:text-white font-medium'
                      : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200/70 dark:border-slate-800/80 text-slate-400 dark:text-slate-500'
                }`}
              >
                <span className="w-5 h-5 flex items-center justify-center shrink-0">
                  {done ? (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  ) : current ? (
                    <Loader2 className="w-4 h-4 text-[#08829c] dark:text-sky-400 animate-spin" aria-hidden="true" />
                  ) : (
                    <span className="font-mono text-[11px] font-semibold">0{idx + 1}</span>
                  )}
                </span>
                <span>{language === 'tr' ? step.labelTr : step.labelEn}</span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
