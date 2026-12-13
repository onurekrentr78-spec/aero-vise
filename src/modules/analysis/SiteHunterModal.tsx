import React, { useEffect, useState } from 'react';
import { Award, Loader2, LocateFixed, MapPin, Radar, X } from 'lucide-react';
import { SITE_HUNTER_REGIONS, type SiteHunterCandidate } from './analysisConfig';

export interface RankedSiteCandidate {
  id: string;
  name: string;
  subtitle: string;
  lat: number;
  lng: number;
  windSpeed100m: number;
  powerDensity: number;
  estCfPct: number;
  elevationM: number;
  badge?: string;
  source: 'live_era5' | 'calibrated';
}

interface SiteHunterModalProps {
  open: boolean;
  language: 'tr' | 'en';
  activeRegionId: string;
  mapCenter: { lat: number; lng: number };
  onClose: () => void;
  onRegionChange: (regionId: string) => void;
  onSelectSite: (candidate: RankedSiteCandidate) => void;
}

function toRankedFallback(candidates: SiteHunterCandidate[], language: 'tr' | 'en'): RankedSiteCandidate[] {
  return candidates
    .map((c) => ({
      id: c.id,
      name: c.name,
      subtitle: language === 'tr' ? c.subtitleTr : c.subtitleEn,
      lat: c.lat,
      lng: c.lng,
      windSpeed100m: c.fallbackWind100m,
      powerDensity: c.fallbackPowerDensity,
      estCfPct: c.fallbackCfPct,
      elevationM: c.elevationM,
      badge: language === 'tr' ? c.badgeTr : c.badgeEn,
      source: 'calibrated' as const,
    }))
    .sort((a, b) => b.windSpeed100m - a.windSpeed100m || b.powerDensity - a.powerDensity);
}

export function SiteHunterModal({
  open,
  language,
  activeRegionId,
  mapCenter,
  onClose,
  onRegionChange,
  onSelectSite,
}: SiteHunterModalProps) {
  const region =
    SITE_HUNTER_REGIONS.find((r) => r.id === activeRegionId) ?? SITE_HUNTER_REGIONS[0];

  const [rows, setRows] = useState<RankedSiteCandidate[]>(() =>
    toRankedFallback(region.candidates, language)
  );
  const [scanning, setScanning] = useState(false);
  const [gpsLocating, setGpsLocating] = useState(false);
  const [scanStatus, setScanStatus] = useState<string | null>(null);

  useEffect(() => {
    setRows(toRankedFallback(region.candidates, language));
    setScanStatus(null);
  }, [region, language]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const runLiveScan = async (
    points: Array<{ id: string; name: string; subtitle: string; lat: number; lng: number; badge?: string }>
  ) => {
    setScanning(true);
    setScanStatus(null);
    try {
      const resp = await fetch('/api/wind/scan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ points }),
      });
      if (!resp.ok) {
        throw new Error('Batch API unreachable');
      }
      const data = await resp.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        const badgeById = new Map(points.map((p) => [p.id, p.badge]));
        setRows(
          data.results.map((r: RankedSiteCandidate) => ({
            ...r,
            badge: badgeById.get(r.id),
            source: 'live_era5' as const,
          }))
        );
        setScanStatus(
          language === 'tr'
            ? `Canlı Open-Meteo ERA5 toplu taraması tamamlandı (${data.results.length} nokta).`
            : `Live Open-Meteo ERA5 batch scan completed (${data.results.length} points).`
        );
      }
    } catch {
      setScanStatus(
        language === 'tr'
          ? 'Open-Meteo toplu API geçici olarak yanıt vermedi; referans ERA5 sıralaması gösteriliyor.'
          : 'Open-Meteo batch API temporarily unavailable; showing calibrated ERA5 ranking.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleScanRegion = () => {
    runLiveScan(
      region.candidates.map((c) => ({
        id: c.id,
        name: c.name,
        subtitle: language === 'tr' ? c.subtitleTr : c.subtitleEn,
        lat: c.lat,
        lng: c.lng,
        badge: language === 'tr' ? c.badgeTr : c.badgeEn,
      }))
    );
  };

  const handleScanCurrentMapArea = () => {
    const offsets = [
      { id: 'grid-c', label: language === 'tr' ? 'Harita Merkezi' : 'Map Center', dLat: 0, dLng: 0 },
      { id: 'grid-n', label: language === 'tr' ? 'Kuzey Sırt (+15 km)' : 'North Ridge (+15 km)', dLat: 0.14, dLng: 0 },
      { id: 'grid-ne', label: language === 'tr' ? 'Kuzeydoğu (+18 km)' : 'Northeast (+18 km)', dLat: 0.12, dLng: 0.16 },
      { id: 'grid-e', label: language === 'tr' ? 'Doğu Hattı (+15 km)' : 'East Axis (+15 km)', dLat: 0, dLng: 0.18 },
      { id: 'grid-se', label: language === 'tr' ? 'Güneydoğu (+18 km)' : 'Southeast (+18 km)', dLat: -0.12, dLng: 0.16 },
      { id: 'grid-s', label: language === 'tr' ? 'Güney Hattı (+15 km)' : 'South Axis (+15 km)', dLat: -0.14, dLng: 0 },
      { id: 'grid-sw', label: language === 'tr' ? 'Güneybatı (+18 km)' : 'Southwest (+18 km)', dLat: -0.12, dLng: -0.16 },
      { id: 'grid-w', label: language === 'tr' ? 'Batı Sırtı (+15 km)' : 'West Ridge (+15 km)', dLat: 0, dLng: -0.18 },
      { id: 'grid-nw', label: language === 'tr' ? 'Kuzeybatı (+18 km)' : 'Northwest (+18 km)', dLat: 0.12, dLng: -0.16 },
    ];
    runLiveScan(
      offsets.map((o) => ({
        id: o.id,
        name: o.label,
        subtitle: `${(mapCenter.lat + o.dLat).toFixed(3)}°N, ${(mapCenter.lng + o.dLng).toFixed(3)}°E`,
        lat: Number((mapCenter.lat + o.dLat).toFixed(4)),
        lng: Number((mapCenter.lng + o.dLng).toFixed(4)),
      }))
    );
  };

  const handleScanMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setScanStatus(
        language === 'tr'
          ? 'Tarayıcınız konum servislerini (Geolocation) desteklemiyor.'
          : 'Your browser does not support Geolocation.'
      );
      return;
    }

    setGpsLocating(true);
    setScanStatus(
      language === 'tr'
        ? 'Cihaz konum izni bekleniyor...'
        : 'Requesting device location permission...'
    );

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = Number(position.coords.latitude.toFixed(4));
        const userLng = Number(position.coords.longitude.toFixed(4));
        setGpsLocating(false);

        const offsets = [
          { id: 'gps-c', label: language === 'tr' ? 'Mevcut Konumunuz (GPS)' : 'Your Current Location (GPS)', dLat: 0, dLng: 0 },
          { id: 'gps-n', label: language === 'tr' ? 'Konumunuz — Kuzey (+12 km)' : 'Near You — North (+12 km)', dLat: 0.11, dLng: 0 },
          { id: 'gps-ne', label: language === 'tr' ? 'Konumunuz — Kuzeydoğu (+15 km)' : 'Near You — Northeast (+15 km)', dLat: 0.095, dLng: 0.13 },
          { id: 'gps-e', label: language === 'tr' ? 'Konumunuz — Doğu (+12 km)' : 'Near You — East (+12 km)', dLat: 0, dLng: 0.14 },
          { id: 'gps-se', label: language === 'tr' ? 'Konumunuz — Güneydoğu (+15 km)' : 'Near You — Southeast (+15 km)', dLat: -0.095, dLng: 0.13 },
          { id: 'gps-s', label: language === 'tr' ? 'Konumunuz — Güney (+12 km)' : 'Near You — South (+12 km)', dLat: -0.11, dLng: 0 },
          { id: 'gps-sw', label: language === 'tr' ? 'Konumunuz — Güneybatı (+15 km)' : 'Near You — Southwest (+15 km)', dLat: -0.095, dLng: -0.13 },
          { id: 'gps-w', label: language === 'tr' ? 'Konumunuz — Batı (+12 km)' : 'Near You — West (+12 km)', dLat: 0, dLng: -0.14 },
          { id: 'gps-nw', label: language === 'tr' ? 'Konumunuz — Kuzeybatı (+15 km)' : 'Near You — Northwest (+15 km)', dLat: 0.095, dLng: -0.13 },
        ];

        void runLiveScan(
          offsets.map((o) => ({
            id: o.id,
            name: o.label,
            subtitle: `${(userLat + o.dLat).toFixed(3)}°N, ${(userLng + o.dLng).toFixed(3)}°E`,
            lat: Number((userLat + o.dLat).toFixed(4)),
            lng: Number((userLng + o.dLng).toFixed(4)),
          }))
        );
      },
      (err) => {
        setGpsLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setScanStatus(
            language === 'tr'
              ? 'Konum erişim izni reddedildi. Tarayıcı adres çubuğundan konum iznini açıp tekrar deneyebilirsiniz.'
              : 'Location permission denied. Enable location access in your browser settings and try again.'
          );
        } else {
          setScanStatus(
            language === 'tr'
              ? 'Mevcut konum alınamadı (zaman aşımı veya konum servisi kapalı).'
              : 'Unable to retrieve your current location (timeout or location unavailable).'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const top3 = rows.slice(0, 3);

  return (
    <div
      className="fixed inset-0 z-[2000] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-hunter-title"
      data-testid="site-hunter-modal"
    >
      <div className="w-full max-w-[880px] max-h-[90vh] flex flex-col rounded-2xl overflow-hidden bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-700 shadow-2xl">
        {/* Top header bar */}
        <div className="bg-[#073b4c] dark:bg-[#07111f] px-6 py-4 flex items-start justify-between gap-4 border-b border-white/10">
          <div>
            <h2
              id="site-hunter-title"
              className="font-display text-base sm:text-lg font-bold text-white flex items-center gap-2"
            >
              <Radar className="w-5 h-5 text-[#38d9f0] dark:text-sky-400 shrink-0" aria-hidden="true" />
              <span>
                {language === 'tr'
                  ? 'Bölgedeki En İyi Rüzgar Noktasını Tara (Site Hunter)'
                  : 'Scan Best Wind Site in Region (Site Hunter)'}
              </span>
            </h2>
            <p className="mt-1 text-xs text-cyan-100/80 dark:text-slate-300">
              {language === 'tr'
                ? 'Seçili il/bölgedeki yüksek sırtları ve ilçeleri tek bir canlı Open-Meteo toplu API sorgusuyla tarar ve en verimli noktayı bulur.'
                : 'Scans ridges and districts across the selected region via a single live Open-Meteo batch API request to rank top sites.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'tr' ? 'Kapat' : 'Close'}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Controls row */}
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={region.id}
              onChange={(e) => onRegionChange(e.target.value)}
              aria-label={language === 'tr' ? 'Bölge seçimi' : 'Region selection'}
              className="flex-1 min-w-[210px] px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-medium text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
            >
              {SITE_HUNTER_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {language === 'tr' ? r.labelTr : r.labelEn}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleScanRegion}
              disabled={scanning}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Radar className="w-4 h-4" />}
              <span>{language === 'tr' ? 'Bölgeyi Canlı Tara' : 'Live Scan Region'}</span>
            </button>

            <button
              type="button"
              onClick={handleScanCurrentMapArea}
              disabled={scanning || gpsLocating}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <MapPin className="w-4 h-4 text-[#08829c] dark:text-sky-400" />
              <span>{language === 'tr' ? 'Mevcut Harita Alanını Tara' : 'Scan Current Map Area'}</span>
            </button>

            <button
              type="button"
              onClick={handleScanMyLocation}
              disabled={scanning || gpsLocating}
              data-testid="site-hunter-gps-btn"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700/80 bg-emerald-50/75 dark:bg-emerald-950/35 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-950/60 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {gpsLocating ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <LocateFixed className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {gpsLocating
                  ? language === 'tr'
                    ? 'Konum Alınıyor...'
                    : 'Locating...'
                  : language === 'tr'
                    ? 'Mevcut Konumumu Tara'
                    : 'Scan My Location'}
              </span>
            </button>
          </div>

          {scanStatus && (
            <p className="text-xs font-medium text-[#08829c] dark:text-sky-400 bg-cyan-50/70 dark:bg-sky-950/40 border border-cyan-200/70 dark:border-sky-800/50 rounded-lg px-3 py-2">
              {scanStatus}
            </p>
          )}

          {/* Top 3 summary cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            {top3.map((item, idx) => (
              <div
                key={item.id}
                className={`rounded-xl p-4 border ${
                  idx === 0
                    ? 'bg-cyan-50/60 dark:bg-sky-950/35 border-[#08829c]/60 dark:border-sky-400/60'
                    : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span
                    className={
                      idx === 0
                        ? 'font-bold text-[#08829c] dark:text-sky-400'
                        : 'font-semibold text-slate-500 dark:text-slate-400'
                    }
                  >
                    {idx === 0 ? '#1 TOP SITE' : `#${idx + 1}`}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">{item.elevationM} m</span>
                </div>
                <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white truncate">
                  {item.name}
                </p>
                <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-lg font-bold text-[#08829c] dark:text-sky-300">
                    {item.windSpeed100m.toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">m/s</span>
                  <span className="text-[11px] text-slate-600 dark:text-slate-300 ml-1">
                    CF {item.estCfPct}% · {item.powerDensity} W/m²
                  </span>
                </div>
                {item.badge && (
                  <p className="mt-2 text-[11px] text-[#08829c] dark:text-sky-400 flex items-center gap-1 truncate">
                    <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.badge}</span>
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Ranked candidates table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3.5 font-semibold">{language === 'tr' ? 'Sıra' : 'Rank'}</th>
                    <th className="py-2.5 px-3.5 font-semibold">{language === 'tr' ? 'Aday Lokasyon' : 'Candidate Site'}</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">{language === 'tr' ? '100m Hız' : '100m Wind'}</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">{language === 'tr' ? 'Güç Yoğ.' : 'Power Den.'}</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">{language === 'tr' ? 'Tah. CF' : 'Est. CF'}</th>
                    <th className="py-2.5 px-3.5 font-semibold text-right">{language === 'tr' ? 'Rakım' : 'Elev'}</th>
                    <th className="py-2.5 px-3.5 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {rows.map((row, idx) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-3.5 font-mono font-semibold text-slate-700 dark:text-slate-300">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <p className="font-semibold text-slate-900 dark:text-white">{row.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{row.subtitle}</p>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums font-semibold text-[#08829c] dark:text-sky-400 whitespace-nowrap">
                        {row.windSpeed100m.toFixed(2)} m/s
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {row.powerDensity} W/m²
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {row.estCfPct}%
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {row.elevationM} m
                      </td>
                      <td className="py-2.5 px-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectSite(row);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#08829c]/40 dark:border-sky-400/40 bg-cyan-50/70 dark:bg-sky-950/40 text-[#08829c] dark:text-sky-300 hover:bg-[#08829c] hover:text-white dark:hover:bg-sky-400 dark:hover:text-slate-950 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          {language === 'tr' ? 'Analiz Et' : 'Analyze'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
