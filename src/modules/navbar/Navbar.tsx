import { useEffect, useState } from 'react';
import { LogIn, LogOut, Menu, Moon, RefreshCw, Sun, X } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useFirebaseAuth } from '../../context/FirebaseAuthContext';
import type { CurrencyCode } from '../analysis/analysisConfig';
import { NAVBAR_ITEMS } from './navbarConfig';

const CURRENCIES: { code: CurrencyCode; symbol: string; label: string }[] = [
  { code: 'USD', symbol: '$', label: 'USD' },
  { code: 'TRY', symbol: '₺', label: 'TL' },
  { code: 'EUR', symbol: '€', label: 'EUR' },
];

export function AeroViseLogoMark({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle cx="18" cy="18" r="2.6" fill="currentColor" />
      <path
        d="M18 15.2L16.3 5.4C16.1 4.2 17.5 3.6 18.2 4.6L21.4 12.9C21.8 13.9 21.1 15.1 20 15.2H18Z"
        fill="currentColor"
      />
      <path
        d="M20.4 19.3L29.6 22.8C30.7 23.2 30.5 24.7 29.3 24.8L20.5 23.6C19.4 23.4 18.7 22.3 19.2 21.3L20.4 19.3Z"
        fill="currentColor"
        fillOpacity="0.88"
      />
      <path
        d="M15.6 19.3L9.4 26.8C8.6 27.7 7.3 26.8 7.8 25.7L12.7 17.9C13.3 17 14.6 17 15.2 17.9L15.6 19.3Z"
        fill="currentColor"
        fillOpacity="0.76"
      />
      <path
        d="M17.3 22.5L16.8 32.2H19.2L18.7 22.5H17.3Z"
        fill="currentColor"
        fillOpacity="0.45"
      />
    </svg>
  );
}

export function Navbar() {
  const {
    theme,
    toggleTheme,
    currency,
    setCurrency,
    fxRates,
    refreshFxRates,
    language,
    setLanguage,
    t,
    route,
    navigateTo,
  } = useAppSettings();
  const { user, authBusy, signInWithGoogle, signOutUser } = useFirebaseAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const isOverBlueSky = route === 'home';
  const fxTooltip =
    language === 'tr'
      ? `Güncel Kur (${fxRates.source === 'live_api' ? 'Canlı API' : 'Referans'}): 1$ = ₺${fxRates.usdToTry.toFixed(2)} · 1€ = ₺${fxRates.eurToTry.toFixed(2)}`
      : `Live FX (${fxRates.source === 'live_api' ? 'Live API' : 'Ref'}): $1 = ₺${fxRates.usdToTry.toFixed(2)} · €1 = ₺${fxRates.eurToTry.toFixed(2)}`;

  const brandTextClass = isOverBlueSky
    ? 'text-white'
    : 'text-slate-900 dark:text-white';

  const navLinkClass = isOverBlueSky
    ? 'text-white/90 hover:text-white after:bg-white'
    : 'text-slate-700 hover:text-[#08829c] dark:text-slate-200 dark:hover:text-sky-300 after:bg-[#08829c] dark:after:bg-sky-300';

  const controlShellClass = isOverBlueSky
    ? 'bg-white/12 border border-white/25 text-white backdrop-blur-sm'
    : 'bg-slate-100/90 border border-slate-200/90 text-slate-700 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-200';

  const activePillClass = isOverBlueSky
    ? 'bg-white text-[#076c84] font-semibold'
    : 'bg-white text-slate-900 shadow-xs font-semibold dark:bg-sky-400 dark:text-slate-950';

  const inactivePillClass = isOverBlueSky
    ? 'text-white/85 hover:text-white'
    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white';

  const themeSquareClass = isOverBlueSky
    ? 'bg-white/15 hover:bg-white/25 border border-white/30 text-white'
    : 'bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 dark:text-amber-300';

  return (
    <header
      className={`w-full z-40 bg-transparent ${
        isOverBlueSky ? 'absolute top-0 left-0 right-0' : 'relative'
      }`}
    >
      <div
        className={`max-w-[1440px] mx-auto px-4 sm:px-8 lg:pl-14 lg:pr-10 flex items-center justify-between gap-3 sm:gap-5 ${
          isOverBlueSky ? 'h-20 sm:h-24 lg:h-28' : 'h-16 sm:h-20'
        }`}
      >
        {/* Left side: Logo + Name slightly inset from left, space, then 5 nav links */}
        <div className="flex items-center min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              navigateTo('home');
            }}
            className={`inline-flex items-center whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white rounded-md ${
              isOverBlueSky ? 'gap-2.5 sm:gap-3.5' : 'gap-2 sm:gap-2.5'
            } ${brandTextClass}`}
          >
            <AeroViseLogoMark
              className={isOverBlueSky ? 'w-8 h-8 sm:w-9 sm:h-9 lg:w-10 lg:h-10 shrink-0' : 'w-7 h-7 shrink-0'}
            />
            <span
              className={`font-display font-bold tracking-tight ${
                isOverBlueSky ? 'text-xl sm:text-2xl lg:text-[1.85rem]' : 'text-lg sm:text-xl'
              }`}
            >
              AeroVise
            </span>
          </a>

          {/* Breathing space between logo+name and links */}
          <nav
            aria-label="Primary"
            className={`hidden lg:flex items-center ${
              isOverBlueSky ? 'gap-4 xl:gap-5 2xl:gap-7 ml-5 xl:ml-8 2xl:ml-12' : 'gap-4 xl:gap-6 ml-5 xl:ml-10'
            }`}
          >
            {NAVBAR_ITEMS.map((item) => {
              const isActive = item.targetRoute === 'analysis' && route === 'analysis';
              return (
                <a
                  key={item.id}
                  href={
                    item.targetRoute === 'analysis'
                      ? '/analiz'
                      : item.sectionId
                        ? `/#${item.sectionId}`
                        : '/'
                  }
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(item.targetRoute, { sectionId: item.sectionId });
                  }}
                  className={`relative py-1.5 font-medium whitespace-nowrap shrink-0 transition-colors after:content-[''] after:absolute after:left-0 after:right-0 after:bottom-0 after:h-[2px] after:transition-transform after:origin-left ${
                    isOverBlueSky ? 'text-sm xl:text-[1.05rem]' : 'text-sm'
                  } ${
                    isActive ? 'after:scale-x-100 font-semibold' : 'after:scale-x-0 hover:after:scale-x-100'
                  } ${navLinkClass}`}
                >
                  {t.nav[item.labelKey]}
                </a>
              );
            })}
          </nav>
        </div>

        {/* Right side: Desktop & Tablet controls + Tablet/Mobile Hamburger */}
        <div className="flex items-center shrink-0 gap-2 sm:gap-2.5 lg:gap-3">
          {/* Tablet & Desktop controls (md+) */}
          <div className={`hidden md:flex items-center shrink-0 ${isOverBlueSky ? 'gap-2.5 xl:gap-3.5' : 'gap-2 xl:gap-2.5'}`}>
            {/* Language: Turkish / English */}
            <div
              role="group"
              aria-label="Language"
              className={`inline-flex items-center p-0.5 lg:p-1 rounded-xl ${
                isOverBlueSky ? 'text-xs lg:text-sm' : 'text-xs p-0.5 rounded-lg'
              } ${controlShellClass}`}
            >
              <button
                type="button"
                onClick={() => setLanguage('tr')}
                aria-pressed={language === 'tr'}
                className={`rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isOverBlueSky ? 'px-2.5 py-1.5 lg:px-3.5 lg:py-2' : 'px-2.5 py-1.5 rounded-md'
                } ${
                  language === 'tr' ? activePillClass : inactivePillClass
                }`}
              >
                TR
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                aria-pressed={language === 'en'}
                className={`rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isOverBlueSky ? 'px-2.5 py-1.5 lg:px-3.5 lg:py-2' : 'px-2.5 py-1.5 rounded-md'
                } ${
                  language === 'en' ? activePillClass : inactivePillClass
                }`}
              >
                EN
              </button>
            </div>

            {/* Live USD & EUR Exchange Rates readout (visible on xl+ or lg+ analysis; also in hamburger drawer for mobile/tablet) */}
            <div
              title={fxTooltip}
              data-testid="live-fx-ticker"
              className={`hidden items-center gap-2 font-mono tabular-nums whitespace-nowrap shrink-0 ${
                isOverBlueSky
                  ? '2xl:inline-flex px-3 py-2 rounded-xl text-xs sm:text-[13px] bg-white/12 border border-white/25 text-white backdrop-blur-sm'
                  : 'xl:inline-flex px-2.5 py-1.5 rounded-lg text-[11px] bg-slate-100/90 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                fxRates.source === 'live_api' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
              aria-hidden="true"
            />
            <span>
              $ <strong>₺{fxRates.usdToTry.toFixed(2)}</strong>
            </span>
            <span className={isOverBlueSky ? 'text-white/45' : 'text-slate-300 dark:text-slate-600'}>
              ·
            </span>
            <span>
              € <strong>₺{fxRates.eurToTry.toFixed(2)}</strong>
            </span>
            <button
              type="button"
              onClick={() => void refreshFxRates(true)}
              disabled={fxRates.loading}
              aria-label={language === 'tr' ? 'Dolar ve Euro kurlarını güncelle' : 'Refresh USD and EUR rates'}
              title={fxTooltip}
              className={`p-0.5 rounded transition-colors cursor-pointer ${
                isOverBlueSky
                  ? 'text-white/80 hover:text-white hover:bg-white/15'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-700'
              }`}
            >
              <RefreshCw
                className={`w-3 h-3 ${fxRates.loading ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>

            {/* Currency: USD / TRY / EUR */}
            <div
              role="group"
              aria-label="Currency"
              title={fxTooltip}
              className={`inline-flex items-center p-0.5 lg:p-1 rounded-xl font-mono ${
                isOverBlueSky ? 'text-xs lg:text-sm' : 'text-xs p-0.5 rounded-lg'
              } ${controlShellClass}`}
            >
              {CURRENCIES.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => setCurrency(c.code)}
                  aria-pressed={currency === c.code}
                  aria-label={c.label}
                  title={fxTooltip}
                  className={`rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isOverBlueSky ? 'px-2.5 py-1.5 lg:px-3.5 lg:py-2' : 'px-2.5 py-1.5 rounded-md'
                  } ${
                    currency === c.code ? activePillClass : inactivePillClass
                  }`}
                >
                  {c.symbol}
                </button>
              ))}
            </div>
            {/* Google Cloud Sync Account Control (md+) */}
            {user ? (
              <div
                data-testid="navbar-user-badge"
                className={`inline-flex items-center gap-1.5 rounded-xl px-2 py-1 ${controlShellClass}`}
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName || 'User'}
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-lg object-cover shrink-0"
                  />
                ) : (
                  <span className="w-6 h-6 rounded-lg bg-[#08829c] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </span>
                )}
                <span className="hidden xl:inline max-w-[92px] truncate text-xs font-medium">
                  {user.displayName?.split(' ')[0] || user.email?.split('@')[0]}
                </span>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  disabled={authBusy}
                  aria-label={language === 'tr' ? 'Oturumu kapat' : 'Sign out'}
                  title={language === 'tr' ? 'Oturumu kapat' : 'Sign out'}
                  className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                disabled={authBusy}
                data-testid="navbar-google-signin-btn"
                title={
                  language === 'tr'
                    ? 'Analizlerinizi bulutta senkronize etmek için Google ile giriş yapın'
                    : 'Sign in with Google to sync analyses in the cloud'
                }
                className={`inline-flex items-center gap-1.5 rounded-xl font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isOverBlueSky
                    ? 'px-3 py-2 text-xs lg:text-sm bg-white/15 hover:bg-white/25 border border-white/30 text-white backdrop-blur-sm'
                    : 'px-3 py-1.5 text-xs bg-[#08829c] hover:bg-[#066b80] text-white dark:bg-sky-400 dark:hover:bg-sky-300 dark:text-slate-950'
                }`}
              >
                <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{language === 'tr' ? 'Giriş Yap' : 'Sign In'}</span>
              </button>
            )}
          </div>

          {/* Theme toggle (always visible on mobile, tablet & desktop) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? t.nav.themeToDark : t.nav.themeToLight}
            title={theme === 'light' ? t.nav.themeToDark : t.nav.themeToLight}
            className={`inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 ${
              isOverBlueSky ? 'w-10 h-10 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl' : 'w-10 h-10 rounded-xl'
            } ${themeSquareClass}`}
          >
            {theme === 'light' ? (
              <Moon className={isOverBlueSky ? 'w-[18px] h-[18px] lg:w-5 lg:h-5' : 'w-[18px] h-[18px]'} aria-hidden="true" />
            ) : (
              <Sun className={isOverBlueSky ? 'w-[18px] h-[18px] lg:w-5 lg:h-5' : 'w-[18px] h-[18px]'} aria-hidden="true" />
            )}
          </button>

          {/* Hamburger menu button: visible on BOTH Mobile (<768px) and Tablet (768px-1023px) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileOpen}
            aria-controls="responsive-nav-drawer"
            data-testid="hamburger-menu-btn"
            className={`lg:hidden w-10 h-10 rounded-xl inline-flex items-center justify-center transition-colors cursor-pointer ${themeSquareClass}`}
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile & Tablet Navigation Drawer (<1024px) */}
      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden fixed inset-0 top-16 sm:top-20 z-30 bg-slate-950/35 backdrop-blur-[2px]"
          />
          <div
            id="responsive-nav-drawer"
            data-testid="responsive-nav-drawer"
            className="lg:hidden relative z-40 mx-3 sm:mx-8 mt-1 p-4 sm:p-5 rounded-2xl bg-white/98 dark:bg-[#0d192b]/98 border border-slate-200 dark:border-slate-700/90 shadow-2xl backdrop-blur-md"
          >
            <nav className="flex flex-col gap-1" aria-label="Mobile and tablet navigation">
              {NAVBAR_ITEMS.map((item) => {
                const isActive = item.targetRoute === 'analysis' && route === 'analysis';
                return (
                  <a
                    key={item.id}
                    href={
                      item.targetRoute === 'analysis'
                        ? '/analiz'
                        : item.sectionId
                          ? `/#${item.sectionId}`
                          : '/'
                    }
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileOpen(false);
                      navigateTo(item.targetRoute, { sectionId: item.sectionId });
                    }}
                    className={`px-3.5 py-2.5 rounded-xl text-base font-medium transition-colors flex items-center justify-between ${
                      isActive
                        ? 'bg-cyan-50 dark:bg-sky-950/60 text-[#08829c] dark:text-sky-300 font-semibold'
                        : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-[#08829c] dark:hover:text-sky-300'
                    }`}
                  >
                    <span>{t.nav[item.labelKey]}</span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-[#08829c] dark:bg-sky-400" aria-hidden="true" />
                    )}
                  </a>
                );
              })}
            </nav>

            {/* Mobile-only Language & Currency toggles (hidden on md+ tablet where header shows them) */}
            <div className="md:hidden mt-3.5 pt-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => setLanguage('tr')}
                  className={`px-3 py-1.5 rounded-md cursor-pointer ${
                    language === 'tr'
                      ? 'bg-white dark:bg-sky-400 text-slate-900 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  TR
                </button>
                <button
                  type="button"
                  onClick={() => setLanguage('en')}
                  className={`px-3 py-1.5 rounded-md cursor-pointer ${
                    language === 'en'
                      ? 'bg-white dark:bg-sky-400 text-slate-900 font-semibold'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  EN
                </button>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                {CURRENCIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setCurrency(c.code)}
                    className={`px-3 py-1.5 rounded-md cursor-pointer ${
                      currency === c.code
                        ? 'bg-white dark:bg-sky-400 text-slate-900 font-semibold'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {c.symbol}
                  </button>
                ))}
              </div>
            </div>

            {/* Live FX ticker inside drawer for mobile & tablet */}
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    fxRates.source === 'live_api' ? 'bg-emerald-500' : 'bg-amber-400'
                  }`}
                  aria-hidden="true"
                />
                <span>
                  1$ = ₺{fxRates.usdToTry.toFixed(2)} · 1€ = ₺{fxRates.eurToTry.toFixed(2)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => void refreshFxRates(true)}
                disabled={fxRates.loading}
                className="inline-flex items-center gap-1 text-[11px] font-sans font-semibold text-[#08829c] dark:text-sky-400 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${fxRates.loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{language === 'tr' ? 'Güncelle' : 'Refresh'}</span>
              </button>
            </div>

            {/* Mobile & Tablet Google Account Sync */}
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
              {user ? (
                <>
                  <div className="flex items-center gap-2 min-w-0">
                    {user.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt={user.displayName || 'User'}
                        referrerPolicy="no-referrer"
                        className="w-7 h-7 rounded-lg object-cover shrink-0"
                      />
                    ) : (
                      <span className="w-7 h-7 rounded-lg bg-[#08829c] text-white text-xs font-bold inline-flex items-center justify-center shrink-0">
                        {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {user.displayName || user.email}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400">
                        {language === 'tr' ? 'Bulut senkronizasyonu aktif' : 'Cloud sync active'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      void signOutUser();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{language === 'tr' ? 'Çıkış' : 'Sign Out'}</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    void signInWithGoogle();
                  }}
                  disabled={authBusy}
                  data-testid="drawer-google-signin-btn"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {language === 'tr'
                      ? 'Google ile Giriş Yap (Bulut Kayıt)'
                      : 'Sign in with Google (Cloud Sync)'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
