import { useEffect } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export type LegalTabId = 'disclaimer' | 'kvkk' | 'privacy';

interface LegalModalProps {
  open: boolean;
  activeTab: LegalTabId;
  language: 'tr' | 'en';
  onTabChange: (tab: LegalTabId) => void;
  onClose: () => void;
}

export function LegalModal({
  open,
  activeTab,
  language,
  onTabChange,
  onClose,
}: LegalModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isTr = language === 'tr';

  return (
    <div
      className="fixed inset-0 z-[2100] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      data-testid="legal-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[700px] max-h-[88vh] flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-700 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#073b4c] dark:bg-[#07111f] px-5 py-4 flex items-center justify-between gap-4 border-b border-white/10">
          <h2
            id="legal-modal-title"
            className="font-display text-base font-bold text-white flex items-center gap-2"
          >
            <ShieldCheck className="w-4 h-4 text-[#38d9f0] shrink-0" aria-hidden="true" />
            <span>
              {isTr
                ? 'Yasal Bilgilendirme, KVKK & Gizlilik'
                : 'Legal Disclaimer, KVKK & Privacy Policy'}
            </span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={isTr ? 'Kapat' : 'Close'}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-4 flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          {(
            [
              {
                id: 'disclaimer',
                tr: 'Yatırım Tavsiyesi Değildir',
                en: 'Not Investment Advice',
              },
              {
                id: 'kvkk',
                tr: 'KVKK Aydınlatma Metni',
                en: 'KVKK Data Protection',
              },
              {
                id: 'privacy',
                tr: 'Gizlilik & Çerez Politikası',
                en: 'Privacy & Storage Policy',
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {isTr ? tab.tr : tab.en}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
          {activeTab === 'disclaimer' && (
            <>
              <p className="font-bold text-amber-700 dark:text-amber-300">
                {isTr
                  ? 'ÖNEMLİ UYARI: BU PLATFORMDA YER ALAN HESAPLAMALAR VE RAPORLAR YATIRIM TAVSİYESİ DEĞİLDİR.'
                  : 'IMPORTANT NOTICE: CALCULATIONS AND REPORTS ON THIS PLATFORM DO NOT CONSTITUTE INVESTMENT ADVICE.'}
              </p>
              <p>
                {isTr
                  ? 'AeroVise tarafından üretilen yıllık enerji üretimi (AEP), kapasite faktörü, geri dönüş süresi (ROI), NPV, IRR, TEİAŞ trafo mesafesi ve yapay zeka yorumları; ECMWF ERA5 / Open-Meteo uydu reanaliz verileri, kamuya açık üretici türbin katalogları ve IEC 61400-12-1 tabanlı ön fizibilite modelleriyle oluşturulan bilgilendirme amaçlı tahminlerdir.'
                  : 'Annual Energy Production (AEP), capacity factor, payback period, NPV, IRR, substation distance estimates, and AI engineering summaries produced by AeroVise are informational pre-feasibility estimates based on ERA5 / Open-Meteo reanalysis data, published turbine specifications, and IEC 61400-12-1 models.'}
              </p>
              <p>
                {isTr
                  ? 'Nihai yatırım kararı (FID), finansman veya ihale başvurusu öncesinde; sahada en az 12 aylık direk/LiDAR rüzgar ölçümü, yetkili mühendislik firmalarınca mikro konumlandırma (CFD/WAsP), güncel EPDK / TEİAŞ / EDAŞ resmi bağlantı kapasite teyidi ve ÇED/SHGM izin süreçlerinin tamamlanması gereklidir.'
                  : 'Prior to any Final Investment Decision (FID), financing, or permitting submission, on-site 12-month met-mast/LiDAR wind measurement, certified micro-siting (CFD/WAsP), official utility grid capacity confirmation, and environmental/aviation permitting must be obtained.'}
              </p>
            </>
          )}

          {activeTab === 'kvkk' && (
            <>
              <p className="font-bold text-slate-900 dark:text-white">
                {isTr
                  ? '6698 Sayılı Kişisel Verilerin Korunması Kanunu (KVKK) Aydınlatma Metni'
                  : 'Personal Data Protection Notice (KVKK Law No. 6698)'}
              </p>
              <p>
                {isTr
                  ? 'AeroVise platformu üzerinde isteğe bağlı olarak Google hesabınızla oturum açmanız halinde yalnızca adınız, e-posta adresiniz ve profil fotoğrafınız; kaydettiğiniz rüzgar ön fizibilite analizlerini cihazlarınız arasında senkronize etmek amacıyla güvenli bulut veritabanında (Firebase) işlenir.'
                  : 'When you optionally sign in with Google on AeroVise, only your name, email address, and profile photo are processed to synchronize your saved wind pre-feasibility analyses across devices in secure cloud storage (Firebase).'}
              </p>
              <p>
                {isTr
                  ? 'Tapu / Belge Yükleme ve AI Okuma: İsteğe bağlı olarak yüklediğiniz tapu belgesi görselleri veya PDF dosyaları yalnızca ada/parsel/alan bilgilerinin çıkarılması amacıyla anlık olarak işlenir; AeroVise sunucularında kalıcı olarak depolanmaz, üçüncü taraflarla pazarlama amacıyla paylaşılmaz.'
                  : 'Title Deed (Tapu) Upload & AI Extraction: Optionally uploaded deed images or PDFs are processed ephemerally solely to extract parcel metadata and are never permanently stored on AeroVise servers or shared for marketing.'}
              </p>
              <p>
                {isTr
                  ? 'Konum İzni (Geolocation): "Mevcut Konumum" veya "Mevcut Konumumu Tara" butonlarına tıkladığınızda tarayıcı konum veriniz yalnızca seçili koordinatın rüzgar potansiyelini sorgulamak için anlık kullanılır; arka planda takip edilmez.'
                  : 'Geolocation Permission: When clicking "My Location" or "Scan My Location", your browser coordinates are used strictly on-demand to query local ERA5 wind potential and are never tracked in the background.'}
              </p>
              <p>
                {isTr
                  ? 'KVKK Madde 11 kapsamındaki veri erişim, düzeltme ve silme talepleriniz için iletisim@aerovise.energy adresinden bize ulaşabilirsiniz.'
                  : 'For data access, correction, or deletion requests under data protection regulations, contact iletisim@aerovise.energy.'}
              </p>
            </>
          )}

          {activeTab === 'privacy' && (
            <>
              <p className="font-bold text-slate-900 dark:text-white">
                {isTr
                  ? 'Gizlilik, Yerel Depolama ve Paylaşım Politikası'
                  : 'Privacy, Local Storage & Shared Link Policy'}
              </p>
              <p>
                {isTr
                  ? 'Tema, dil, para birimi ve yerel analiz geçmişiniz oturum açmadığınız sürece yalnızca kendi tarayıcınızın localStorage alanında tutulur. Yüklediğiniz EPİAŞ CSV/JSON dosyaları tarayıcınızda işlenir.'
                  : 'Theme, language, currency, and local analysis history stay strictly inside your browser localStorage unless you choose to sign in. Uploaded EPİAŞ CSV/JSON files are parsed client-side.'}
              </p>
              <p>
                {isTr
                  ? '"Paylaş" butonuyla oluşturduğunuz salt okunur bağlantılar yalnızca saha koordinatı, türbin modeli ve analiz parametrelerini içerir; tapu dosyanız veya özel kişisel verileriniz paylaşım linkine dahil edilmez.'
                  : 'Read-only links created with the Share button contain only coordinates, turbine model, and analysis parameters; uploaded deed files and personal account data are never included in shared links.'}
              </p>
            </>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>iletisim@aerovise.energy</span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-slate-900 dark:bg-sky-400 text-white dark:text-slate-950 font-semibold cursor-pointer"
          >
            {isTr ? 'Anladım' : 'Got It'}
          </button>
        </div>
      </div>
    </div>
  );
}
