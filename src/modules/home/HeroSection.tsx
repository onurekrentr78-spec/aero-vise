import { ArrowRight } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { SampleAnalysisCard } from './SampleAnalysisCard';
import { HeroBreezeStreams, WindTurbineIllustration } from './WindTurbineAnimation';

export function HeroSection() {
  const { t, navigateTo } = useAppSettings();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#077b96] via-[#0e9ab3] via-66% to-slate-50 dark:from-[#041226] dark:via-[#082144] dark:via-70% dark:to-[#07111f] min-h-[auto] lg:min-h-[88vh] flex items-center pt-28 pb-16 sm:pt-34 sm:pb-24 lg:pt-36 lg:pb-32 xl:pt-44 xl:pb-40">
      {/* Subtle atmospheric breeze wisps traveling from far left toward the turbine */}
      <HeroBreezeStreams />

      {/* Soft atmospheric depth only in dark mode so light mode stays clean camgöbeği */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden dark:block absolute -top-24 -left-24 w-[620px] h-[620px] rounded-full bg-sky-400/8 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 sm:gap-12 lg:gap-8 xl:gap-10 items-center">
          {/* LEFT: Responsive headline + lead + stationary Analiz CTA */}
          <div className="lg:col-span-6 xl:col-span-5 min-w-0 relative z-20 text-left">
            <h1 className="font-display font-bold tracking-tight text-balance leading-[1.06] text-[clamp(2.25rem,4.6vw,4.85rem)]">
              <span className="bg-gradient-to-r from-white via-[#f2fcff] to-[#dcf5fa] bg-clip-text text-transparent">
                {t.hero.headlinePrefix}
              </span>{' '}
              <span className="text-white/95">{t.hero.headlineRest}</span>
            </h1>

            <p className="mt-5 sm:mt-7 max-w-[38ch] text-base sm:text-xl lg:text-[1.22rem] xl:text-[1.45rem] leading-[1.55] text-white/95 dark:text-slate-100/95 font-normal">
              {t.hero.leadBeforeSkyWord}
              {t.hero.skyWord}
              {t.hero.leadAfterSkyWord}
            </p>

            {/* Completely stationary Analiz CTA button (no scale/bounce/movement) */}
            <div className="mt-7 sm:mt-9 lg:mt-10 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => navigateTo('analysis')}
                className="inline-flex items-center justify-center gap-3 w-full sm:w-auto px-8 py-4 sm:px-9 sm:py-4 xl:px-11 xl:py-4.5 rounded-2xl bg-white text-[#07667d] hover:bg-cyan-50 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 font-semibold text-lg sm:text-xl shadow-[0_10px_28px_rgba(6,58,74,0.22)] transition-colors duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span>{t.hero.ctaAnalyze}</span>
                <ArrowRight className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* RIGHT: Sample Analysis Card cleanly separated from left text, with Wind Turbine beside it on xl+ */}
          <div className="lg:col-span-6 xl:col-span-7 min-w-0 relative flex items-center justify-center lg:justify-end min-h-0 sm:min-h-[420px] lg:min-h-[480px]">
            <div className="relative w-full flex items-center justify-center lg:justify-end xl:pr-44 2xl:pr-52">
              {/* Sample Analysis Card */}
              <div className="relative z-10 w-full max-w-[440px] xl:max-w-[468px] shrink-0">
                <SampleAnalysisCard />
              </div>

              {/* Wind Turbine positioned cleanly to the right on xl+ viewports so it never pushes the card onto left text */}
              <div className="hidden xl:block pointer-events-none absolute -right-12 2xl:-right-16 -top-32 2xl:-top-40 z-0 opacity-95">
                <WindTurbineIllustration />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
