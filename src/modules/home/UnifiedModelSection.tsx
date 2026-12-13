import { useAppSettings } from '../../context/AppSettingsContext';

export function UnifiedModelSection() {
  const { t } = useAppSettings();

  return (
    <section
      id="kaynak"
      className="scroll-mt-20 py-24 sm:py-28 bg-white dark:bg-[#0b1526] border-y border-slate-200/80 dark:border-slate-800/80"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-12">
        {/* Top intro */}
        <div className="pb-12 border-b border-slate-200/80 dark:border-slate-800">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#08829c] dark:text-sky-400">
              {t.unifiedModel.eyebrow}
            </p>
            <h2 className="mt-3 font-display font-bold tracking-tight text-balance text-[clamp(1.9rem,3.2vw,2.75rem)] leading-[1.12] text-slate-900 dark:text-white">
              {t.unifiedModel.heading}
            </h2>
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              {t.unifiedModel.description}
            </p>
          </div>
        </div>

        {/* 01 - 04 Pillars Grid */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.unifiedModel.pillars.map((pillar) => (
            <div
              key={pillar.number}
              className="rounded-2xl bg-slate-50/90 dark:bg-[#0f1d33] border border-slate-200/80 dark:border-slate-800 p-7 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono tabular-nums text-sm font-semibold text-[#08829c] dark:text-sky-400">
                  {pillar.number}
                </span>
                <h3 className="mt-3 font-display text-xl font-bold text-slate-900 dark:text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Quiet Data Sources strip for the "Kaynak" nav target */}
        <div className="mt-14 pt-10 border-t border-slate-200/80 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t.unifiedModel.sourcesHeading}
          </h3>
          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.unifiedModel.sourcesList.map((src) => (
              <div key={src.name} className="space-y-1">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                  {src.name}
                </p>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {src.scope}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
