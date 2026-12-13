import { ArrowRight, FileText } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';

export function HowItWorksSection() {
  const { t, navigateTo } = useAppSettings();

  return (
    <section
      id="nasil-calisir"
      className="scroll-mt-20 py-24 sm:py-28 bg-slate-50 dark:bg-[#07111f]"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left column: Sticky editorial statement */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <p className="text-sm font-semibold text-[#08829c] dark:text-sky-400">
              {t.howItWorks.eyebrow}
            </p>
            <h2 className="mt-3 font-display font-bold tracking-tight text-balance text-[clamp(1.85rem,3vw,2.6rem)] leading-[1.15] text-slate-900 dark:text-white">
              {t.howItWorks.leftStatement}
            </h2>
            <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-[46ch]">
              {t.howItWorks.leftSubcopy}
            </p>
          </div>

          {/* Right column: Ordered steps ending in final Report */}
          <div className="lg:col-span-7">
            <ol className="relative space-y-4">
              {t.howItWorks.steps.map((step) => {
                if (step.isReport) {
                  return (
                    <li
                      key={step.number}
                      className="rounded-2xl bg-[#08829c] dark:bg-sky-950/80 border border-[#08829c] dark:border-sky-500/40 p-6 sm:p-7 text-white"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-baseline gap-4">
                          <span className="font-mono tabular-nums text-sm font-semibold text-sky-200">
                            {step.number}
                          </span>
                          <div>
                            <h3 className="font-display text-xl font-bold text-white flex items-center gap-2">
                              <span>{step.title}</span>
                              <FileText className="w-4 h-4 text-sky-200" aria-hidden="true" />
                            </h3>
                            <p className="mt-2 text-sm sm:text-base leading-relaxed text-white/90">
                              {step.description}
                            </p>
                            <p className="mt-3 text-xs text-sky-100/85 font-medium">
                              {step.detail}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5 pl-9">
                        <button
                          type="button"
                          onClick={() => navigateTo('analysis')}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-[#076c84] hover:bg-cyan-50 dark:bg-sky-400 dark:text-slate-950 dark:hover:bg-sky-300 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>{t.howItWorks.reportCta}</span>
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  );
                }

                return (
                  <li
                    key={step.number}
                    className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200/90 dark:border-slate-800 p-6 transition-colors hover:border-[#08829c]/40 dark:hover:border-sky-500/40"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="font-mono tabular-nums text-sm font-semibold text-[#08829c] dark:text-sky-400 shrink-0">
                        {step.number}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                          {step.title}
                        </h3>
                        <p className="mt-1.5 text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                          {step.description}
                        </p>
                        <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                          {step.detail}
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
