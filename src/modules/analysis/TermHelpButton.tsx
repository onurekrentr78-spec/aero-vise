import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle, Loader2, Sparkles, X } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { requestAiTermExplanation } from '../ai/aiClient';
import { TECHNICAL_TERMS, type TechnicalTermId } from './technicalTerms';

// Cache AI detailed explanations per term + language during session
const aiTermCache = new Map<string, string>();

interface TermHelpButtonProps {
  termId: TechnicalTermId;
  className?: string;
}

export function TermHelpButton({ termId, className = '' }: TermHelpButtonProps) {
  const { language, aiContextSummary } = useAppSettings();
  const entry = TECHNICAL_TERMS[termId];

  const [open, setOpen] = useState(false);
  const [aiDetail, setAiDetail] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const title = language === 'tr' ? entry.titleTr : entry.titleEn;
  const shortDef = language === 'tr' ? entry.shortTr : entry.shortEn;
  const cacheKey = `${termId}:${language}`;

  useEffect(() => {
    if (!open) return;
    const cached = aiTermCache.get(cacheKey);
    if (cached) {
      setAiDetail(cached);
    } else {
      setAiDetail(null);
    }
    setAiError(null);

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, cacheKey]);

  const handleRequestMore = async () => {
    if (aiLoading) return;
    const cached = aiTermCache.get(cacheKey);
    if (cached) {
      setAiDetail(cached);
      return;
    }

    setAiLoading(true);
    setAiError(null);
    try {
      const { explanation } = await requestAiTermExplanation({
        term: title,
        shortDefinition: shortDef,
        context: aiContextSummary,
        language,
      });
      if (explanation) {
        aiTermCache.set(cacheKey, explanation);
        setAiDetail(explanation);
      }
    } catch (err: unknown) {
      setAiError(
        err instanceof Error
          ? err.message
          : language === 'tr'
            ? 'AI açıklaması alınamadı.'
            : 'Could not load AI explanation.'
      );
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        data-testid={`term-help-${termId}`}
        aria-label={
          language === 'tr' ? `${title} hakkında teknik yardım` : `Technical help for ${title}`
        }
        title={language === 'tr' ? 'Teknik terim açıklaması' : 'Technical term help'}
        className={`inline-flex items-center justify-center w-4 h-4 rounded-full text-slate-400 hover:text-[#08829c] dark:text-slate-500 dark:hover:text-sky-400 hover:bg-cyan-50 dark:hover:bg-sky-950/60 transition-colors cursor-pointer align-middle shrink-0 no-print ${className}`}
      >
        <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[1200] flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby={`term-help-title-${termId}`}
            data-testid={`term-help-popover-${termId}`}
            onClick={() => setOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-7 h-7 rounded-lg bg-cyan-50 dark:bg-sky-950/60 border border-cyan-200/80 dark:border-sky-800/70 flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                  </div>
                  <h3
                    id={`term-help-title-${termId}`}
                    className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug"
                  >
                    {title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label={language === 'tr' ? 'Yardım penceresini kapat' : 'Close help dialog'}
                  data-testid="term-help-close-btn"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Body */}
              <div className="px-5 py-4 space-y-4 max-h-[70vh] overflow-y-auto">
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {shortDef}
                </p>

                {!aiDetail && !aiLoading && (
                  <button
                    type="button"
                    onClick={handleRequestMore}
                    data-testid="term-help-more-btn"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs sm:text-sm font-semibold transition-colors cursor-pointer shadow-xs"
                  >
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {language === 'tr'
                        ? 'Daha Fazla (AI ile Detaylı Anlat)'
                        : 'Learn More (Detailed AI Explanation)'}
                    </span>
                  </button>
                )}

                {aiLoading && (
                  <div
                    className="flex items-center gap-2.5 rounded-xl bg-cyan-50/70 dark:bg-sky-950/35 border border-cyan-200/80 dark:border-sky-800/60 px-4 py-3 text-xs sm:text-sm text-[#073b4c] dark:text-sky-200"
                    data-testid="term-help-ai-loading"
                  >
                    <Loader2 className="w-4 h-4 animate-spin shrink-0 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                    <span>
                      {language === 'tr'
                        ? 'Yapay zeka sahanıza özel detaylı anlatım hazırlıyor...'
                        : 'AI is preparing a detailed explanation tailored to your site...'}
                    </span>
                  </div>
                )}

                {aiError && (
                  <div
                    role="alert"
                    data-testid="term-help-ai-error"
                    className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/70 px-4 py-3 text-xs text-rose-700 dark:text-rose-300"
                  >
                    {aiError}
                  </div>
                )}

                {aiDetail && (
                  <div
                    data-testid="term-help-ai-detail"
                    className="rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-4 space-y-2"
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#08829c] dark:text-sky-400">
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {language === 'tr'
                          ? 'AI Detaylı Teknik Anlatım'
                          : 'Detailed AI Technical Explanation'}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                      {aiDetail}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
