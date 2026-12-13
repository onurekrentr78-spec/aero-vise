import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';

export function FaqSection() {
  const { t } = useAppSettings();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="sss"
      className="scroll-mt-20 py-24 sm:py-28 bg-slate-50 dark:bg-[#07111f]"
    >
      <div className="max-w-[960px] mx-auto px-6 sm:px-10">
        <div className="max-w-2xl">
          <h2 className="font-display font-bold tracking-tight text-balance text-[clamp(1.85rem,3vw,2.5rem)] leading-[1.15] text-slate-900 dark:text-white">
            {t.faq.heading}
          </h2>
          <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.faq.subtitle}
          </p>
        </div>

        <div className="mt-10 divide-y divide-slate-200 dark:divide-slate-800 border-y border-slate-200 dark:border-slate-800">
          {t.faq.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.question} className="py-5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#08829c] rounded-md"
                >
                  <span className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-500 dark:text-slate-400 shrink-0 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-[#08829c] dark:text-sky-400' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <p className="mt-3.5 pr-8 text-[15px] leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
