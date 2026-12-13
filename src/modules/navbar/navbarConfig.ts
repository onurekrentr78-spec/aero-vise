import type { AppRoute } from '../../context/AppSettingsContext';
import type { SiteTranslations } from '../../i18n/translations';

export interface NavItemConfig {
  id: string;
  labelKey: keyof SiteTranslations['nav'];
  targetRoute: AppRoute;
  sectionId?: string;
}

/**
 * Extensible navigation registry (--NAVİGASYON BARI).
 * Add, reorder, or redirect links here without modifying Navbar rendering logic.
 */
export const NAVBAR_ITEMS: NavItemConfig[] = [
  { id: 'analysis', labelKey: 'analysis', targetRoute: 'analysis' },
  { id: 'how-it-works', labelKey: 'howItWorks', targetRoute: 'home', sectionId: 'nasil-calisir' },
  { id: 'sources', labelKey: 'sources', targetRoute: 'home', sectionId: 'kaynak' },
  { id: 'faq', labelKey: 'faq', targetRoute: 'home', sectionId: 'sss' },
  { id: 'contact', labelKey: 'contact', targetRoute: 'home', sectionId: 'iletisim' },
];
