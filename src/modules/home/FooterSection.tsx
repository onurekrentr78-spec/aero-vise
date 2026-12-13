import { useState } from 'react';
import { AlertTriangle, MessageSquare, ShieldCheck } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { AeroViseLogoMark } from '../navbar/Navbar';
import { LegalModal, type LegalTabId } from './LegalModal';

const CONTACT_EMAIL = 'iletisim@aerovise.energy';

export function FooterSection() {
  const { t, language, isAiDismissed, setIsAiDismissed, navigateTo } = useAppSettings();
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<LegalTabId>('disclaimer');

  const openLegal = (tab: LegalTabId) => {
    setLegalTab(tab);
    setLegalOpen(true);
  };

  return (
    <footer
      id="iletisim"
      className="scroll-mt-20 bg-white dark:bg-[#050d18] border-t border-slate-200/90 dark:border-slate-800/90"
    >
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 lg:px-12 py-12 sm:py-14">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 pb-8 border-b border-slate-200/80 dark:border-slate-800/80">
          <div>
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('home');
              }}
              className="inline-flex items-center gap-2.5 text-slate-900 dark:text-white"
            >
              <AeroViseLogoMark className="w-6 h-6 text-[#08829c] dark:text-sky-400" />
              <span className="font-display text-lg font-bold tracking-tight">AeroVise</span>
            </a>
            <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-400 max-w-md">
              {t.footer.tagline}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.footer.contactLabel}
            </span>
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              data-testid="footer-contact-email"
              className="text-sm font-medium text-slate-900 dark:text-white hover:text-[#08829c] dark:hover:text-sky-300 transition-colors"
            >
              {CONTACT_EMAIL}
            </a>
          </div>
        </div>

        {/* Yatırım Tavsiyesi Değildir — Pre-Feasibility Legal Disclaimer Strip */}
        <div
          data-testid="investment-disclaimer-banner"
          className="mt-6 rounded-xl bg-amber-50/80 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 px-4 py-3 flex items-start gap-2.5 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200/90"
        >
          <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong className="font-semibold">
              {language === 'tr' ? 'Yatırım Tavsiyesi Değildir:' : 'Not Investment Advice:'}
            </strong>{' '}
            {language === 'tr'
              ? 'Bu platformda sunulan rüzgar hızı, yıllık enerji üretimi (AEP), maliyet, geri dönüş süresi ve yapay zeka değerlendirmeleri ERA5 uydu reanaliz verileri ve IEC 61400-12-1 ön fizibilite modelleriyle oluşturulan bilgilendirme amaçlı tahminlerdir. Kesin yatırım kararı öncesinde sahada direk/LiDAR rüzgar ölçümü ve resmi TEİAŞ/EPDK kapasite teyidi alınmalıdır.'
              : 'Wind speed, annual energy production (AEP), CAPEX, payback, and AI assessments presented on this platform are informational pre-feasibility estimates derived from ERA5 reanalysis and IEC 61400-12-1 models. Conduct on-site LiDAR/met-mast measurement and official grid capacity verification prior to any final investment decision.'}
          </p>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>{t.footer.copyright}</p>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            {isAiDismissed && (
              <button
                type="button"
                onClick={() => setIsAiDismissed(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#08829c] dark:text-sky-400 hover:underline cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.footer.reopenAi}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openLegal('kvkk')}
              data-testid="footer-kvkk-btn"
              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
              <span>{language === 'tr' ? 'KVKK Aydınlatma' : 'KVKK Notice'}</span>
            </button>
            <button
              type="button"
              onClick={() => openLegal('privacy')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {language === 'tr' ? 'Gizlilik Politikası' : 'Privacy Policy'}
            </button>
            <button
              type="button"
              onClick={() => openLegal('disclaimer')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {language === 'tr' ? 'Sorumluluk Reddi' : 'Disclaimer'}
            </button>
            <a
              href="/analiz"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('analysis');
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.analysis}
            </a>
            <a
              href="/#nasil-calisir"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('home', { sectionId: 'nasil-calisir' });
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.howItWorks}
            </a>
            <a
              href="/#sss"
              onClick={(e) => {
                e.preventDefault();
                navigateTo('home', { sectionId: 'sss' });
              }}
              className="hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              {t.nav.faq}
            </a>
          </div>
        </div>
      </div>

      <LegalModal
        open={legalOpen}
        activeTab={legalTab}
        language={language}
        onTabChange={setLegalTab}
        onClose={() => setLegalOpen(false)}
      />
    </footer>
  );
}
