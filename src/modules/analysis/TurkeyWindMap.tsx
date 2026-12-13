import React, { useRef, useState } from 'react';
import { Crosshair, Layers, Minus, Plus, RotateCcw } from 'lucide-react';
import { PRESET_WIND_SITES, type WindPresetSite } from './analysisConfig';
import type { Language } from '../../i18n/translations';

interface TurkeyWindMapProps {
  lat: number;
  lng: number;
  language: Language;
  activeSiteId: string | null;
  onSelectCoords: (lat: number, lng: number, matchedSite?: WindPresetSite) => void;
}

type MapLayerMode = 'wind' | 'terrain' | 'corridors';

const BOUNDS = {
  minLng: 25.5,
  maxLng: 45.0,
  minLat: 35.6,
  maxLat: 42.4,
};

const SVG_W = 860;
const SVG_H = 420;

function project(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * SVG_W;
  const y = ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * SVG_H;
  return {
    x: Math.max(10, Math.min(SVG_W - 10, x)),
    y: Math.max(10, Math.min(SVG_H - 10, y)),
  };
}

function unproject(x: number, y: number): { lat: number; lng: number } {
  const lng = BOUNDS.minLng + (x / SVG_W) * (BOUNDS.maxLng - BOUNDS.minLng);
  const lat = BOUNDS.maxLat - (y / SVG_H) * (BOUNDS.maxLat - BOUNDS.minLat);
  return {
    lat: Number(Math.max(BOUNDS.minLat, Math.min(BOUNDS.maxLat, lat)).toFixed(4)),
    lng: Number(Math.max(BOUNDS.minLng, Math.min(BOUNDS.maxLng, lng)).toFixed(4)),
  };
}

/**
 * Geographic polygon coordinates [lat, lng] for realistic Turkey coastline rendering.
 */
const THRACE_COORDS: [number, number][] = [
  [41.98, 28.02], [41.76, 28.08], [41.48, 28.32], [41.25, 29.02],
  [41.02, 28.98], [40.98, 28.25], [40.82, 27.54], [40.58, 27.1],
  [40.42, 26.68], [40.18, 26.35], [40.04, 26.2], [40.32, 26.16],
  [40.6, 26.38], [40.72, 26.06], [41.12, 26.32], [41.68, 26.52],
  [41.96, 26.62], [42.02, 27.28], [41.98, 28.02],
];

const ANATOLIA_COORDS: [number, number][] = [
  // Black Sea West -> East
  [41.22, 29.16], [41.18, 29.85], [41.15, 30.65], [41.32, 31.42],
  [41.68, 32.35], [42.02, 33.48], [42.04, 34.45], [42.03, 35.16],
  [41.62, 35.58], [41.36, 36.25], [41.22, 36.95], [41.04, 37.82],
  [40.95, 38.65], [41.02, 39.72], [41.12, 40.55], [41.48, 41.52],
  // Eastern border (Georgia, Armenia, Iran, Iraq)
  [41.54, 42.62], [41.28, 43.45], [40.72, 43.78], [40.15, 44.32],
  [39.75, 44.78], [39.32, 44.4], [38.75, 44.28], [38.15, 44.42],
  [37.56, 44.72], [37.12, 44.45], [37.24, 43.42], [37.18, 42.36],
  // Southern border (Syria) -> Hatay
  [37.08, 41.25], [36.92, 40.05], [36.74, 38.92], [36.82, 37.98],
  [36.68, 37.12], [36.52, 36.52], [36.22, 36.6], [35.92, 36.12],
  [36.02, 35.96], [36.58, 36.14], [36.82, 35.96],
  // Mediterranean coast East -> West
  [36.58, 35.34], [36.78, 34.62], [36.32, 33.92], [36.08, 33.32],
  [36.02, 32.82], [36.54, 32.02], [36.86, 31.32], [36.84, 30.68],
  [36.34, 30.48], [36.22, 29.62], [36.64, 29.08], [36.78, 28.25],
  [36.72, 27.42],
  // Aegean coast South -> North
  [37.04, 27.34], [37.18, 27.62], [37.42, 27.25], [37.72, 27.18],
  [37.95, 27.28], [38.18, 26.82], [38.28, 26.26], [38.48, 26.42],
  [38.42, 27.1], [38.72, 26.82], [39.12, 26.84], [39.42, 26.95],
  [39.52, 26.35], [39.48, 26.06], [40.02, 26.18], [40.18, 26.45],
  // South Marmara coast
  [40.42, 27.18], [40.38, 27.85], [40.48, 27.96], [40.36, 28.45],
  [40.42, 29.18], [40.68, 29.26], [40.76, 29.88], [40.92, 29.12],
  [41.22, 29.16],
];

const LAKE_VAN_COORDS: [number, number][] = [
  [38.92, 43.35], [38.82, 43.02], [38.68, 42.56], [38.48, 42.32],
  [38.34, 42.75], [38.42, 43.25], [38.68, 43.38], [38.92, 43.35],
];

const TUZ_GOLU_COORDS: [number, number][] = [
  [39.02, 33.24], [38.84, 33.18], [38.58, 33.42], [38.64, 33.62],
  [38.94, 33.48], [39.02, 33.24],
];

function coordsToSvgPath(coords: [number, number][]): string {
  return (
    coords
      .map(([lat, lng], idx) => {
        const p = project(lat, lng);
        return `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

const THRACE_PATH = coordsToSvgPath(THRACE_COORDS);
const ANATOLIA_PATH = coordsToSvgPath(ANATOLIA_COORDS);
const LAKE_VAN_PATH = coordsToSvgPath(LAKE_VAN_COORDS);
const TUZ_GOLU_PATH = coordsToSvgPath(TUZ_GOLU_COORDS);

const CORRIDOR_LINES: [[number, number], [number, number]][] = [
  [[40.662, 27.142], [40.352, 27.971]],
  [[40.352, 27.971], [39.835, 26.185]],
  [[39.835, 26.185], [38.304, 26.372]],
  [[38.304, 26.372], [39.238, 37.386]],
  [[39.238, 37.386], [36.491, 36.195]],
];

/**
 * High-precision interactive geographic Turkey Wind Map.
 * Includes layer switcher (Wind / Terrain / Corridors), zoom controls, hover readout,
 * accurate coastlines + lakes, and click-to-pin coordinate projection.
 */
export function TurkeyWindMap({
  lat,
  lng,
  language,
  activeSiteId,
  onSelectCoords,
}: TurkeyWindMapProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [layer, setLayer] = useState<MapLayerMode>('wind');
  const [zoom, setZoom] = useState<number>(1);
  const [hoverCoords, setHoverCoords] = useState<{ lat: number; lng: number } | null>(null);

  const pin = project(lat, lng);

  // Dynamic viewBox centered softly toward the active pin when zoomed in
  const vbW = SVG_W / zoom;
  const vbH = SVG_H / zoom;
  const vbX = Math.max(0, Math.min(SVG_W - vbW, pin.x - vbW / 2));
  const vbY = Math.max(0, Math.min(SVG_H - vbH, pin.y - vbH / 2));

  const clientToMapCoords = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const relY = (clientY - rect.top) / rect.height;
    const svgX = vbX + relX * vbW;
    const svgY = vbY + relY * vbH;
    return unproject(svgX, svgY);
  };

  const handleSvgClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = clientToMapCoords(e.clientX, e.clientY);
    if (coords) {
      onSelectCoords(coords.lat, coords.lng);
    }
  };

  const handleSvgMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const coords = clientToMapCoords(e.clientX, e.clientY);
    setHoverCoords(coords);
  };

  const siteLabelMap: Record<string, { text: string; dx: number; dy: number }> = {
    cesme: { text: 'Çeşme', dx: 11, dy: 4 },
    bandirma: { text: 'Bandırma', dx: 11, dy: 12 },
    canakkale: { text: 'Çanakkale', dx: 10, dy: 4 },
    belen: { text: 'Belen', dx: 10, dy: 5 },
    sivas: { text: 'Kangal', dx: 10, dy: 4 },
    tekirdag: { text: 'Şarköy', dx: -48, dy: -8 },
  };

  return (
    <div
      className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#dff1f5] dark:bg-[#08192b]"
      data-testid="interactive-wind-map"
    >
      {/* Clean map toolbar: Layer Switcher + Zoom controls */}
      <div className="px-3.5 py-2.5 bg-white/95 dark:bg-slate-900/95 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label={language === 'tr' ? 'Harita katmanı' : 'Map layer'}
          className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs"
        >
          {(
            [
              { id: 'wind', tr: 'Rüzgar Hızı', en: 'Wind Speed' },
              { id: 'terrain', tr: 'Topografya', en: 'Topography' },
              { id: 'corridors', tr: 'Koridor Ağı', en: 'Corridors' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLayer(item.id)}
              aria-pressed={layer === item.id}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
                layer === item.id
                  ? 'bg-white dark:bg-sky-400 text-[#076c84] dark:text-slate-950 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.id === 'wind' && <Layers className="w-3 h-3" aria-hidden="true" />}
              <span>{language === 'tr' ? item.tr : item.en}</span>
            </button>
          ))}
        </div>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
            disabled={zoom <= 1}
            aria-label={language === 'tr' ? 'Uzaklaştır' : 'Zoom out'}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="font-mono tabular-nums text-[11px] text-slate-600 dark:text-slate-300 w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.35).toFixed(2))))}
            disabled={zoom >= 2.4}
            aria-label={language === 'tr' ? 'Yakınlaştır' : 'Zoom in'}
            className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          {zoom > 1 && (
            <button
              type="button"
              onClick={() => setZoom(1)}
              aria-label={language === 'tr' ? 'Görünümü sıfırla' : 'Reset map view'}
              className="w-7 h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center hover:bg-slate-50 dark:hover:bg-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
        onClick={handleSvgClick}
        onMouseMove={handleSvgMove}
        onMouseLeave={() => setHoverCoords(null)}
        role="application"
        aria-label={language === 'tr' ? 'Türkiye rüzgar koridoru haritası' : 'Turkey wind corridor map'}
        className="w-full h-auto block cursor-crosshair select-none"
      >
        <defs>
          <clipPath id="turkeyLandClip">
            <path d={THRACE_PATH} />
            <path d={ANATOLIA_PATH} />
          </clipPath>

          <radialGradient id="windZoneHigh" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0891b2" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#06b6d4" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="windZoneMed" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#0e7490" stopOpacity="0.44" />
            <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="terrainHighland" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#64748b" stopOpacity="0.34" />
            <stop offset="65%" stopColor="#94a3b8" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Subtle sea bathymetry grid */}
        {[37, 38, 39, 40, 41].map((gLat) => {
          const p = project(gLat, BOUNDS.minLng);
          return (
            <g key={`lat-${gLat}`}>
              <line
                x1={0}
                y1={p.y}
                x2={SVG_W}
                y2={p.y}
                stroke="currentColor"
                className="text-cyan-900/10 dark:text-sky-200/10"
                strokeWidth={1 / zoom}
              />
              <text
                x={8}
                y={p.y - 4}
                className="fill-slate-500 dark:fill-slate-400 font-mono"
                fontSize={9 / Math.sqrt(zoom)}
              >
                {gLat}°N
              </text>
            </g>
          );
        })}

        {[27, 30, 33, 36, 39, 42].map((gLng) => {
          const p = project(BOUNDS.minLat, gLng);
          return (
            <g key={`lng-${gLng}`}>
              <line
                x1={p.x}
                y1={0}
                x2={p.x}
                y2={SVG_H}
                stroke="currentColor"
                className="text-cyan-900/10 dark:text-sky-200/10"
                strokeWidth={1 / zoom}
              />
              <text
                x={p.x + 4}
                y={SVG_H - 8}
                className="fill-slate-500 dark:fill-slate-400 font-mono"
                fontSize={9 / Math.sqrt(zoom)}
              >
                {gLng}°E
              </text>
            </g>
          );
        })}

        {/* Quiet sea labels */}
        <text x={505} y={34} className="fill-cyan-800/35 dark:fill-sky-300/25 text-[10px] font-medium tracking-[0.2em]">
          {language === 'tr' ? 'KARADENİZ' : 'BLACK SEA'}
        </text>
        <text x={245} y={392} className="fill-cyan-800/35 dark:fill-sky-300/25 text-[10px] font-medium tracking-[0.2em]">
          {language === 'tr' ? 'AKDENİZ' : 'MEDITERRANEAN SEA'}
        </text>

        {/* Accurate Thrace & Anatolia landmasses */}
        <path
          d={THRACE_PATH}
          className="fill-[#fbfdfe] dark:fill-[#10253b] stroke-[#5b97a8] dark:stroke-sky-400/35"
          strokeWidth={1.3 / Math.sqrt(zoom)}
          strokeLinejoin="round"
        />
        <path
          d={ANATOLIA_PATH}
          className="fill-[#fbfdfe] dark:fill-[#10253b] stroke-[#5b97a8] dark:stroke-sky-400/35"
          strokeWidth={1.3 / Math.sqrt(zoom)}
          strokeLinejoin="round"
        />

        {/* Clipped thematic data layers inside Turkey landmass */}
        <g clipPath="url(#turkeyLandClip)">
          {layer === 'wind' && (
            <>
              {/* Aegean & North Aegean strong corridor */}
              <ellipse cx="64" cy="215" rx="95" ry="118" fill="url(#windZoneHigh)" />
              {/* South Marmara & Thrace corridor */}
              <ellipse cx="118" cy="126" rx="108" ry="58" fill="url(#windZoneHigh)" />
              {/* Hatay / Belen & Eastern Med pass */}
              <ellipse cx="472" cy="348" rx="76" ry="52" fill="url(#windZoneMed)" />
              {/* Central Anatolia / Sivas plateau */}
              <ellipse cx="520" cy="204" rx="145" ry="74" fill="url(#windZoneMed)" />
              {/* Sinop / Western Black Sea ridge */}
              <ellipse cx="386" cy="64" rx="88" ry="38" fill="url(#windZoneMed)" />
            </>
          )}

          {layer === 'terrain' && (
            <>
              {/* Eastern Anatolian highlands */}
              <ellipse cx="695" cy="200" rx="165" ry="96" fill="url(#terrainHighland)" />
              {/* Taurus mountain range */}
              <ellipse cx="365" cy="312" rx="190" ry="48" fill="url(#terrainHighland)" />
              {/* Pontic mountain range */}
              <ellipse cx="520" cy="98" rx="220" ry="36" fill="url(#terrainHighland)" />
              {/* Subtle elevation contour arcs */}
              <path
                d="M 180 265 Q 360 220 560 235 T 795 190"
                fill="none"
                stroke="#64748b"
                strokeOpacity="0.28"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
              <path
                d="M 220 140 Q 430 115 640 132 T 810 120"
                fill="none"
                stroke="#64748b"
                strokeOpacity="0.24"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            </>
          )}

          {layer === 'corridors' && (
            <>
              <ellipse cx="88" cy="175" rx="115" ry="115" fill="url(#windZoneHigh)" opacity="0.5" />
              {CORRIDOR_LINES.map(([a, b], idx) => {
                const pa = project(a[0], a[1]);
                const pb = project(b[0], b[1]);
                return (
                  <line
                    key={idx}
                    x1={pa.x}
                    y1={pa.y}
                    x2={pb.x}
                    y2={pb.y}
                    stroke="#0891b2"
                    strokeOpacity="0.65"
                    strokeWidth={1.8 / Math.sqrt(zoom)}
                    strokeDasharray="5 4"
                  />
                );
              })}
            </>
          )}
        </g>

        {/* Inland major lakes for geographic orientation */}
        <path
          d={LAKE_VAN_PATH}
          className="fill-[#cdeaf1] dark:fill-[#0a2238] stroke-[#5b97a8]/60 dark:stroke-sky-400/30"
          strokeWidth="0.9"
        />
        <path
          d={TUZ_GOLU_PATH}
          className="fill-[#d7eef4] dark:fill-[#0a2238] stroke-[#5b97a8]/50 dark:stroke-sky-400/25"
          strokeWidth="0.8"
        />

        {/* Benchmark preset corridor markers */}
        {PRESET_WIND_SITES.map((site) => {
          const p = project(site.lat, site.lng);
          const isActive = activeSiteId === site.id;
          const meta = siteLabelMap[site.id] ?? { text: site.id, dx: 10, dy: 4 };
          const scale = 1 / Math.sqrt(zoom);

          return (
            <g
              key={site.id}
              onClick={(e) => {
                e.stopPropagation();
                onSelectCoords(site.lat, site.lng, site);
              }}
              className="cursor-pointer"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={(isActive ? 6.5 : 4.5) * scale}
                className={
                  isActive
                    ? 'fill-[#0891b2] dark:fill-sky-400 stroke-white dark:stroke-slate-950'
                    : 'fill-[#0e7490]/85 dark:fill-sky-300/80 stroke-white dark:stroke-slate-900 hover:fill-[#0891b2]'
                }
                strokeWidth={1.8 * scale}
              />
              <text
                x={p.x + meta.dx * scale}
                y={p.y + meta.dy * scale}
                fontSize={10.5 * scale}
                className="fill-slate-800 dark:fill-slate-100 font-medium pointer-events-none"
                style={{
                  paintOrder: 'stroke',
                  stroke: 'var(--map-label-halo, rgba(255,255,255,0.85))',
                  strokeWidth: `${2.5 * scale}px`,
                }}
              >
                {meta.text}
              </text>
            </g>
          );
        })}

        {/* Active parcel pin crosshair */}
        <g transform={`translate(${pin.x}, ${pin.y})`} className="pointer-events-none">
          <circle
            r={15 / Math.sqrt(zoom)}
            className="fill-[#0891b2]/18 dark:fill-sky-400/22 stroke-[#0891b2] dark:stroke-sky-300"
            strokeWidth={1.5 / Math.sqrt(zoom)}
            strokeDasharray="3 3"
          />
          <circle
            r={5 / Math.sqrt(zoom)}
            className="fill-[#0891b2] dark:fill-sky-300 stroke-white dark:stroke-slate-950"
            strokeWidth={2 / Math.sqrt(zoom)}
          />
        </g>
      </svg>

      {/* Bottom status strip: Active pin + Hover readout + Legend */}
      <div className="px-4 py-2.5 bg-white/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 dark:text-slate-300">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono tabular-nums font-medium text-slate-800 dark:text-slate-100">
            <Crosshair className="w-3.5 h-3.5 text-[#0891b2] dark:text-sky-400" aria-hidden="true" />
            <span>
              {lat.toFixed(4)}°N, {lng.toFixed(4)}°E
            </span>
          </span>
          {hoverCoords && (
            <span className="hidden sm:inline font-mono tabular-nums text-[11px] text-slate-400 dark:text-slate-500">
              {hoverCoords.lat.toFixed(2)}°N, {hoverCoords.lng.toFixed(2)}°E
            </span>
          )}
        </div>

        {/* Clean visual wind speed legend */}
        <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>5.5 m/s</span>
          <span
            aria-hidden="true"
            className="inline-block w-20 h-2 rounded-full bg-gradient-to-r from-cyan-100 via-cyan-400 to-[#08738d]"
          />
          <span>8.8+ m/s</span>
        </div>
      </div>
    </div>
  );
}
