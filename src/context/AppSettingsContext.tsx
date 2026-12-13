import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  FX_RATES_FROM_USD,
  updateLiveFxRates,
  type CurrencyCode,
} from '../modules/analysis/analysisConfig';
import { TRANSLATIONS, type Language, type SiteTranslations } from '../i18n/translations';

export type ThemeMode = 'light' | 'dark';
export type AppRoute = 'home' | 'analysis';

export interface LiveFxState {
  ratesFromUsd: Record<CurrencyCode, number>;
  usdToTry: number;
  eurToTry: number;
  source: 'live_api' | 'fallback';
  provider: string | null;
  updatedDate: string | null;
  loading: boolean;
}

interface AppSettingsContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => void;
  fxRates: LiveFxState;
  refreshFxRates: (force?: boolean) => Promise<void>;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: SiteTranslations;
  route: AppRoute;
  navigateTo: (route: AppRoute, options?: { sectionId?: string; presetSiteId?: string }) => void;
  selectedPresetSiteId: string;
  setSelectedPresetSiteId: (id: string) => void;
  aiContextSummary: string;
  setAiContextSummary: (summary: string) => void;
  isAiDismissed: boolean;
  setIsAiDismissed: (dismissed: boolean) => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

function readInitialRoute(): AppRoute {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  const search = window.location.search;
  if (
    path.startsWith('/analiz') ||
    hash.startsWith('#/analiz') ||
    search.includes('share=') ||
    search.includes('r=')
  ) {
    return 'analysis';
  }
  return 'home';
}

function readStored<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const val = window.localStorage.getItem(key) as T | null;
    if (val && allowed.includes(val)) return val;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

const FX_STORAGE_KEY = 'aerovise_live_fx_cache_v1';

function readCachedFxState(): LiveFxState {
  try {
    const raw = window.localStorage.getItem(FX_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LiveFxState>;
      if (
        parsed.ratesFromUsd &&
        typeof parsed.ratesFromUsd.TRY === 'number' &&
        typeof parsed.ratesFromUsd.EUR === 'number' &&
        parsed.ratesFromUsd.TRY > 1 &&
        parsed.ratesFromUsd.EUR > 0.1
      ) {
        updateLiveFxRates(parsed.ratesFromUsd);
        return {
          ratesFromUsd: { ...FX_RATES_FROM_USD },
          usdToTry:
            typeof parsed.usdToTry === 'number' ? parsed.usdToTry : parsed.ratesFromUsd.TRY,
          eurToTry:
            typeof parsed.eurToTry === 'number'
              ? parsed.eurToTry
              : Number((parsed.ratesFromUsd.TRY / parsed.ratesFromUsd.EUR).toFixed(4)),
          source: parsed.source === 'live_api' ? 'live_api' : 'fallback',
          provider: parsed.provider ?? null,
          updatedDate: parsed.updatedDate ?? null,
          loading: true,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    ratesFromUsd: { ...FX_RATES_FROM_USD },
    usdToTry: FX_RATES_FROM_USD.TRY,
    eurToTry: Number((FX_RATES_FROM_USD.TRY / FX_RATES_FROM_USD.EUR).toFixed(4)),
    source: 'fallback',
    provider: null,
    updatedDate: null,
    loading: true,
  };
}

function persistFxState(state: LiveFxState): void {
  try {
    window.localStorage.setItem(FX_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function AppSettingsProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() =>
    readStored('aerovise_theme', ['light', 'dark'] as const, 'light')
  );
  const [currency, setCurrencyState] = useState<CurrencyCode>(() =>
    readStored('aerovise_currency', ['TRY', 'USD', 'EUR'] as const, 'TRY')
  );
  const [language, setLanguageState] = useState<Language>(() =>
    readStored('aerovise_lang', ['tr', 'en'] as const, 'tr')
  );
  const [route, setRoute] = useState<AppRoute>(readInitialRoute);
  const [selectedPresetSiteId, setSelectedPresetSiteId] = useState<string>('cesme');
  const [aiContextSummary, setAiContextSummary] = useState<string>('');
  const [isAiDismissed, setIsAiDismissed] = useState<boolean>(false);
  const [fxRates, setFxRates] = useState<LiveFxState>(readCachedFxState);

  const refreshFxRates = useCallback(async (force = false) => {
    setFxRates((prev) => ({ ...prev, loading: true }));

    const applyLiveRates = (
      eur: number,
      tryRate: number,
      provider: string,
      updatedDate: string | null
    ) => {
      updateLiveFxRates({ USD: 1, EUR: eur, TRY: tryRate });
      const nextState: LiveFxState = {
        ratesFromUsd: { ...FX_RATES_FROM_USD },
        usdToTry: Number(tryRate.toFixed(4)),
        eurToTry: Number((tryRate / eur).toFixed(4)),
        source: 'live_api',
        provider,
        updatedDate,
        loading: false,
      };
      persistFxState(nextState);
      setFxRates(nextState);
    };

    try {
      const res = await fetch(`/api/fx-rates${force ? '?force=1' : ''}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as {
        provider?: string;
        updatedDate?: string;
        ratesFromUsd?: { USD: number; EUR: number; TRY: number };
      };
      if (data.ratesFromUsd && data.ratesFromUsd.TRY > 0 && data.ratesFromUsd.EUR > 0) {
        applyLiveRates(
          data.ratesFromUsd.EUR,
          data.ratesFromUsd.TRY,
          data.provider ?? 'api',
          data.updatedDate ?? null
        );
        return;
      }
      throw new Error('Invalid FX payload');
    } catch {
      // Secondary direct browser fallbacks (CORS-enabled, no API key required)
      const directEndpoints = [
        {
          name: 'exchangerate-api',
          url: 'https://open.er-api.com/v6/latest/USD',
        },
        {
          name: 'frankfurter-ecb',
          url: 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=TRY,EUR',
        },
      ];
      for (const ep of directEndpoints) {
        try {
          const directRes = await fetch(ep.url);
          if (!directRes.ok) continue;
          const directJson = (await directRes.json()) as {
            date?: string;
            time_last_update_utc?: string;
            rates?: { EUR?: number; TRY?: number };
          };
          const eur = directJson.rates?.EUR;
          const tryRate = directJson.rates?.TRY;
          if (typeof eur === 'number' && typeof tryRate === 'number' && eur > 0 && tryRate > 0) {
            applyLiveRates(
              eur,
              tryRate,
              ep.name,
              directJson.date ?? directJson.time_last_update_utc?.slice(0, 16) ?? null
            );
            return;
          }
        } catch {
          // Try next provider
        }
      }
      setFxRates((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    void refreshFxRates(false);
    const intervalId = window.setInterval(() => {
      void refreshFxRates(false);
    }, 10 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, [refreshFxRates]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('aerovise_theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      window.localStorage.setItem('aerovise_lang', language);
    } catch {
      // ignore
    }
  }, [language]);

  useEffect(() => {
    try {
      window.localStorage.setItem('aerovise_currency', currency);
    } catch {
      // ignore
    }
  }, [currency]);

  useEffect(() => {
    const onPopState = () => {
      setRoute(readInitialRoute());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
  }, []);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
  }, []);

  const navigateTo = useCallback(
    (nextRoute: AppRoute, options?: { sectionId?: string; presetSiteId?: string }) => {
      if (options?.presetSiteId) {
        setSelectedPresetSiteId(options.presetSiteId);
      }

      setRoute(nextRoute);

      const targetPath =
        nextRoute === 'analysis'
          ? '/analiz'
          : options?.sectionId
            ? `/#${options.sectionId}`
            : '/';

      try {
        window.history.pushState({}, '', targetPath);
      } catch {
        // ignore if sandbox restricts pushState
      }

      if (nextRoute === 'analysis') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (options?.sectionId) {
        window.setTimeout(() => {
          const el = document.getElementById(options.sectionId!);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }, 60);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    []
  );

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      theme,
      toggleTheme,
      currency,
      setCurrency,
      fxRates,
      refreshFxRates,
      language,
      setLanguage,
      t: TRANSLATIONS[language],
      route,
      navigateTo,
      selectedPresetSiteId,
      setSelectedPresetSiteId,
      aiContextSummary,
      setAiContextSummary,
      isAiDismissed,
      setIsAiDismissed,
    }),
    [
      theme,
      toggleTheme,
      currency,
      setCurrency,
      fxRates,
      refreshFxRates,
      language,
      setLanguage,
      route,
      navigateTo,
      selectedPresetSiteId,
      aiContextSummary,
      isAiDismissed,
    ]
  );

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider');
  }
  return ctx;
}
