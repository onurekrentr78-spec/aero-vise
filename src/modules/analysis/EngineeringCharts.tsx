import React from 'react';
import type { CurrencyCode } from './analysisConfig';
import { formatCurrencyAmount, type WindRoseSector } from './windPhysics';

const MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MiniTurbineGeometrySvg({ hubHeightM }: { hubHeightM: number }) {
  const towerScale = Math.min(1, Math.max(0.55, hubHeightM / 130));
  const hubY = Math.round(72 - towerScale * 44);
  return (
    <svg viewBox="0 0 92 84" className="w-20 h-20 shrink-0" aria-hidden="true">
      <line x1="12" y1="74" x2="80" y2="74" stroke="currentColor" className="text-slate-400 dark:text-slate-600" strokeWidth="1.5" />
      {/* Tower */}
      <line x1="46" y1="74" x2="46" y2={hubY} stroke="#08829c" className="dark:stroke-sky-400" strokeWidth="2.4" strokeLinecap="round" />
      {/* Rotor blades */}
      <g stroke="#0f172a" className="dark:stroke-slate-100" strokeWidth="1.8" strokeLinecap="round">
        <line x1="46" y1={hubY} x2="46" y2={Math.max(8, hubY - 18)} />
        <line x1="46" y1={hubY} x2="61" y2={hubY + 10} />
        <line x1="46" y1={hubY} x2="31" y2={hubY + 10} />
      </g>
      <circle cx="46" cy={hubY} r="2.8" fill="#08829c" className="dark:fill-sky-400" />
      <text x="12" y={hubY + 3} fontSize="8" className="fill-slate-400 dark:fill-slate-500 font-mono">
        {hubHeightM}m
      </text>
      <text x="64" y={hubY + 3} fontSize="8" className="fill-[#08829c] dark:fill-sky-400 font-mono">
        {hubHeightM}m
      </text>
    </svg>
  );
}

export function MonthlyWindGenerationChart({
  monthlyNetMWh,
  monthlyWindMs,
  language,
}: {
  monthlyNetMWh: number[];
  monthlyWindMs: number[];
  language: 'tr' | 'en';
}) {
  const months = language === 'tr' ? MONTHS_TR : MONTHS_EN;
  const maxMWh = Math.max(...monthlyNetMWh, 10) * 1.18;
  const maxWind = Math.max(12, Math.ceil(Math.max(...monthlyWindMs, 8) / 3) * 3);

  const W = 540;
  const H = 230;
  const padL = 44;
  const padR = 36;
  const padT = 16;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = plotW / 12;

  const yMWh = (v: number) => padT + plotH - (v / maxMWh) * plotH;
  const yWind = (v: number) => padT + plotH - (v / maxWind) * plotH;

  const linePoints = monthlyWindMs
    .map((v, i) => `${(padL + stepX * (i + 0.5)).toFixed(1)},${yWind(v).toFixed(1)}`)
    .join(' ');

  const mwhTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxMWh * f));
  const windTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxWind * f));

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label="12-month wind speed and net energy chart">
        {/* Horizontal gridlines */}
        {mwhTicks.map((tick, idx) => {
          const y = yMWh(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="10" className="fill-slate-500 dark:fill-slate-400 font-mono">
                {tick}
              </text>
              <text x={W - padR + 8} y={y + 3} textAnchor="start" fontSize="10" className="fill-[#08829c] dark:fill-sky-400 font-mono">
                {windTicks[idx]}
              </text>
            </g>
          );
        })}

        {/* Bars */}
        {monthlyNetMWh.map((mwh, i) => {
          const barW = stepX * 0.62;
          const x = padL + stepX * i + (stepX - barW) / 2;
          const y = yMWh(mwh);
          const barH = Math.max(2, padT + plotH - y);
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx="4"
                className="fill-[#0e9ab3]/85 dark:fill-sky-400/80 transition-all"
              >
                <title>{`${months[i]}: ${mwh} MWh · ${monthlyWindMs[i]} m/s`}</title>
              </rect>
              <text
                x={padL + stepX * (i + 0.5)}
                y={H - 12}
                textAnchor="middle"
                fontSize="10"
                className="fill-slate-500 dark:fill-slate-400"
              >
                {months[i]}
              </text>
            </g>
          );
        })}

        {/* Wind speed polyline */}
        <polyline
          fill="none"
          stroke="currentColor"
          className="text-slate-900 dark:text-white"
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={linePoints}
        />
        {monthlyWindMs.map((v, i) => (
          <circle
            key={i}
            cx={padL + stepX * (i + 0.5)}
            cy={yWind(v)}
            r="3"
            className="fill-[#08829c] dark:fill-sky-300 stroke-slate-900 dark:stroke-slate-950"
            strokeWidth="1.5"
          />
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-center gap-5 text-[11px] text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#0e9ab3] dark:bg-sky-400 inline-block" />
          <span>RES (MWh)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-0.5 bg-slate-900 dark:bg-white inline-block" />
          <span>v(hub) m/s</span>
        </span>
      </div>
    </div>
  );
}

export function DiurnalWindSolarChart({
  hourlyResKW,
  hourlyGesKW,
}: {
  hourlyResKW: number[];
  hourlyGesKW: number[];
}) {
  const maxVal = Math.max(...hourlyResKW, ...hourlyGesKW, 10) * 1.18;
  const W = 540;
  const H = 230;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const xPos = (h: number) => padL + (h / 23) * plotW;
  const yPos = (v: number) => padT + plotH - (v / maxVal) * plotH;

  const makeLine = (arr: number[]) =>
    arr.map((v, i) => `${xPos(i).toFixed(1)},${yPos(v).toFixed(1)}`).join(' ');

  const makeArea = (arr: number[]) =>
    `M ${padL},${padT + plotH} L ${makeLine(arr)} L ${padL + plotW},${padT + plotH} Z`;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(maxVal * f));
  const hourLabels = [0, 4, 8, 12, 16, 20];

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label="24-hour wind vs solar generation profile">
        {ticks.map((t, idx) => {
          const y = yPos(t);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={W - padR}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeDasharray="3 3"
              />
              <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="10" className="fill-slate-500 dark:fill-slate-400 font-mono">
                {t}
              </text>
            </g>
          );
        })}

        {/* RES area + line */}
        <path d={makeArea(hourlyResKW)} className="fill-[#0e9ab3]/18 dark:fill-sky-400/18" />
        <polyline
          fill="none"
          stroke="#08829c"
          className="dark:stroke-sky-400"
          strokeWidth="2.2"
          strokeLinejoin="round"
          points={makeLine(hourlyResKW)}
        />

        {/* GES area + line */}
        <path d={makeArea(hourlyGesKW)} className="fill-amber-500/18 dark:fill-amber-400/16" />
        <polyline
          fill="none"
          stroke="#d97706"
          className="dark:stroke-amber-400"
          strokeWidth="2"
          strokeLinejoin="round"
          points={makeLine(hourlyGesKW)}
        />

        {hourLabels.map((h) => (
          <text
            key={h}
            x={xPos(h)}
            y={H - 12}
            textAnchor="middle"
            fontSize="10"
            className="fill-slate-500 dark:fill-slate-400 font-mono"
          >
            {String(h).padStart(2, '0')}:00
          </text>
        ))}
      </svg>

      <div className="mt-2 flex items-center justify-center gap-5 text-[11px] text-slate-600 dark:text-slate-300">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          <span>GES (kW)</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#08829c] dark:bg-sky-400 inline-block" />
          <span>RES (kW)</span>
        </span>
      </div>
    </div>
  );
}

export function WeibullDistributionChart({
  bins,
}: {
  bins: Array<{ speedMs: number; observedPct: number; pdfPct: number }>;
}) {
  const maxPct = Math.max(16, ...bins.map((b) => Math.max(b.observedPct, b.pdfPct)) ) * 1.12;
  const W = 340;
  const H = 205;
  const padL = 36;
  const padR = 10;
  const padT = 12;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const stepX = plotW / bins.length;

  const yPos = (v: number) => padT + plotH - (v / maxPct) * plotH;
  const pdfLine = bins
    .map((b, i) => `${(padL + stepX * (i + 0.5)).toFixed(1)},${yPos(b.pdfPct).toFixed(1)}`)
    .join(' ');

  const ticks = [0, 4, 8, 12, 16];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label="Weibull wind speed distribution">
      {ticks.map((t) => {
        if (t > maxPct) return null;
        const y = yPos(t);
        return (
          <g key={t}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="3 3" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" className="fill-slate-500 dark:fill-slate-400 font-mono">
              {t}%
            </text>
          </g>
        );
      })}

      {bins.map((b, i) => {
        const bw = stepX * 0.72;
        const x = padL + stepX * i + (stepX - bw) / 2;
        const y = yPos(b.observedPct);
        return (
          <g key={b.speedMs}>
            <rect
              x={x}
              y={y}
              width={bw}
              height={Math.max(1, padT + plotH - y)}
              rx="2"
              className="fill-[#0e9ab3]/65 dark:fill-sky-400/60"
            >
              <title>{`${b.speedMs} m/s: ${b.observedPct}%`}</title>
            </rect>
            {(b.speedMs === 1 || b.speedMs === 3 || b.speedMs === 5 || b.speedMs === 7 || b.speedMs === 9 || b.speedMs === 12 || b.speedMs === 15 || b.speedMs === 18) && (
              <text
                x={padL + stepX * (i + 0.5)}
                y={H - 10}
                textAnchor="middle"
                fontSize="8.5"
                className="fill-slate-500 dark:fill-slate-400 font-mono"
              >
                {b.speedMs} m/s
              </text>
            )}
          </g>
        );
      })}

      <polyline
        fill="none"
        stroke="currentColor"
        className="text-slate-900 dark:text-sky-200"
        strokeWidth="2"
        strokeLinejoin="round"
        points={pdfLine}
      />
    </svg>
  );
}

export function WindRose16Chart({ sectors }: { sectors: WindRoseSector[] }) {
  const cx = 120;
  const cy = 112;
  const innerR = 6;
  const maxR = 82;
  const spanR = maxR - innerR;
  const maxTotal = Math.max(8, ...sectors.map((s) => s.totalPct));

  const wedgePath = (idx: number, rInner: number, rOuter: number) => {
    if (rOuter <= rInner + 0.05) return '';
    const angleDeg = idx * 22.5 - 90;
    const halfSpread = 8.5;
    const a1 = ((angleDeg - halfSpread) * Math.PI) / 180;
    const a2 = ((angleDeg + halfSpread) * Math.PI) / 180;

    const x1 = cx + rOuter * Math.cos(a1);
    const y1 = cy + rOuter * Math.sin(a1);
    const x2 = cx + rOuter * Math.cos(a2);
    const y2 = cy + rOuter * Math.sin(a2);
    const x3 = cx + rInner * Math.cos(a2);
    const y3 = cy + rInner * Math.sin(a2);
    const x4 = cx + rInner * Math.cos(a1);
    const y4 = cy + rInner * Math.sin(a1);

    return `M ${x4.toFixed(1)} ${y4.toFixed(1)} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rOuter.toFixed(1)} ${rOuter.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} L ${x3.toFixed(1)} ${y3.toFixed(1)} A ${rInner.toFixed(1)} ${rInner.toFixed(1)} 0 0 0 ${x4.toFixed(1)} ${y4.toFixed(1)} Z`;
  };

  const labels: Array<{ txt: string; deg: number }> = [
    { txt: 'N', deg: -90 },
    { txt: 'NE', deg: -45 },
    { txt: 'E', deg: 0 },
    { txt: 'SE', deg: 45 },
    { txt: 'S', deg: 90 },
    { txt: 'SW', deg: 135 },
    { txt: 'W', deg: 180 },
    { txt: 'NW', deg: 225 },
  ];

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 240 226" className="w-full max-w-[235px] h-auto" role="img" aria-label="16-direction wind rose">
        {[0.33, 0.66, 1].map((f) => (
          <circle
            key={f}
            cx={cx}
            cy={cy}
            r={innerR + spanR * f}
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="1"
          />
        ))}
        <line x1={cx - maxR} y1={cy} x2={cx + maxR} y2={cy} stroke="currentColor" className="text-slate-200 dark:text-slate-800" />
        <line x1={cx} y1={cy - maxR} x2={cx} y2={cy + maxR} stroke="currentColor" className="text-slate-200 dark:text-slate-800" />

        {sectors.map((s, idx) => {
          const r1 = innerR + (s.lt4 / maxTotal) * spanR;
          const r2 = innerR + ((s.lt4 + s.b4_55) / maxTotal) * spanR;
          const r3 = innerR + ((s.lt4 + s.b4_55 + s.b55_75) / maxTotal) * spanR;
          const r4 = innerR + (s.totalPct / maxTotal) * spanR;
          return (
            <g key={s.dir}>
              <title>{`${s.dir}: ${s.totalPct}%`}</title>
              <path d={wedgePath(idx, innerR, r1)} fill="#cbd5e1" className="dark:fill-slate-600" />
              <path d={wedgePath(idx, r1, r2)} fill="#5ccbe0" className="dark:fill-sky-300" />
              <path d={wedgePath(idx, r2, r3)} fill="#0e9ab3" className="dark:fill-sky-500" />
              <path d={wedgePath(idx, r3, r4)} fill="#07596d" className="dark:fill-cyan-300" />
            </g>
          );
        })}

        <circle cx={cx} cy={cy} r="5.5" className="fill-white dark:fill-[#0d192b] stroke-slate-300 dark:stroke-slate-700" strokeWidth="1" />

        {labels.map((l) => {
          const rad = (l.deg * Math.PI) / 180;
          const x = cx + (maxR + 14) * Math.cos(rad);
          const y = cy + (maxR + 14) * Math.sin(rad) + 3;
          return (
            <text
              key={l.txt}
              x={x}
              y={y}
              textAnchor="middle"
              fontSize="9"
              className="fill-slate-500 dark:fill-slate-400 font-mono font-medium"
            >
              {l.txt}
            </text>
          );
        })}
      </svg>

      <div className="mt-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[10px] font-mono text-slate-500 dark:text-slate-400">
        <span className="text-[#08829c] dark:text-sky-400 font-semibold">Max: {Math.round(maxTotal)}%</span>
        <span>·</span>
        <span className="text-[#07596d] dark:text-cyan-300 font-semibold">≥7.5 m/s</span>
        <span className="text-[#0e9ab3] dark:text-sky-400">5.5–7.5</span>
        <span className="text-[#4fb8cc] dark:text-sky-300">4–5.5</span>
        <span>&lt;4 m/s</span>
      </div>
    </div>
  );
}

export function TurbinePowerCurveChart({
  points,
  maxKW,
  cutOutMs,
}: {
  points: Array<{ speedMs: number; powerKW: number }>;
  maxKW: number;
  cutOutMs: number;
}) {
  const safeMax = Math.max(10, maxKW);
  const W = 340;
  const H = 195;
  const padL = 42;
  const padR = 12;
  const padT = 12;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxSpeed = Math.max(cutOutMs, 20);
  const xPos = (s: number) => padL + (s / maxSpeed) * plotW;
  const yPos = (kw: number) => padT + plotH - (kw / safeMax) * plotH;

  const linePts = points.map((p) => `${xPos(p.speedMs).toFixed(1)},${yPos(p.powerKW).toFixed(1)}`).join(' ');
  const areaPath = `M ${padL},${padT + plotH} L ${linePts} L ${xPos(points[points.length - 1]?.speedMs ?? maxSpeed).toFixed(1)},${padT + plotH} Z`;
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(safeMax * f));
  const xTicks = Array.from(
    new Set([0, 5, 10, 15, 20, Math.round(cutOutMs)].filter((s) => s <= maxSpeed))
  ).sort((a, b) => a - b);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label="Selected turbine power curve">
      {yTicks.map((t, idx) => {
        const y = yPos(t);
        return (
          <g key={idx}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeDasharray="3 3" />
            <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" className="fill-slate-500 dark:fill-slate-400 font-mono">
              {t}
            </text>
          </g>
        );
      })}

      <path d={areaPath} className="fill-[#0e9ab3]/18 dark:fill-sky-400/18" />
      <polyline
        fill="none"
        stroke="#08829c"
        className="dark:stroke-sky-400"
        strokeWidth="2.2"
        strokeLinejoin="round"
        points={linePts}
      />

      {xTicks.map((s) => (
        <text
          key={s}
          x={xPos(s)}
          y={H - 8}
          textAnchor="middle"
          fontSize="8.5"
          className="fill-slate-500 dark:fill-slate-400 font-mono"
        >
          {s} m/s
        </text>
      ))}
    </svg>
  );
}

export function HourlyNetMeteringBarChart({
  rows,
}: {
  rows: Array<{ label: string; lossAbsPct: number; selfConsumptionPct: number }>;
}) {
  return (
    <div className="space-y-4 pt-2">
      {rows.map((r) => (
        <div key={r.label} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-200">{r.label}</span>
            <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400">
              <span className="text-rose-600 dark:text-rose-400 font-semibold">-{r.lossAbsPct.toFixed(1)}%</span>
              {' · '}
              <span className="text-[#08829c] dark:text-sky-400 font-semibold">{r.selfConsumptionPct.toFixed(1)}%</span>
            </span>
          </div>
          <div className="space-y-1">
            <div className="h-3.5 w-full rounded-sm bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
              <div
                className="h-full rounded-sm bg-rose-600/90 dark:bg-rose-500/85 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(2, r.lossAbsPct))}%` }}
              />
            </div>
            <div className="h-3.5 w-full rounded-sm bg-slate-100 dark:bg-slate-800/80 overflow-hidden">
              <div
                className="h-full rounded-sm bg-[#0e9ab3] dark:bg-sky-400 transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(4, r.selfConsumptionPct))}%` }}
              />
            </div>
          </div>
        </div>
      ))}
      <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-200 dark:border-slate-800">
        <span>0%</span>
        <span>25%</span>
        <span>50%</span>
        <span>75%</span>
        <span>100%</span>
      </div>
    </div>
  );
}

export function Cashflow20YearChart({
  data,
  currency,
}: {
  data: Array<{ year: number; cumulativeUsd: number; annualUsd: number }>;
  currency: CurrencyCode;
}) {
  const vals = data.map((d) => d.cumulativeUsd);
  const minV = Math.min(0, ...vals) * 1.1;
  const maxV = Math.max(10_000, ...vals) * 1.1;
  const span = Math.max(1, maxV - minV);

  const W = 540;
  const H = 215;
  const padL = 68;
  const padR = 16;
  const padT = 16;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const bw = Math.max(8, plotW / 25);

  const xPos = (yr: number) => padL + bw / 2 + 4 + ((yr - 1) / 19) * Math.max(1, plotW - bw - 8);
  const yPos = (v: number) => padT + plotH - ((v - minV) / span) * plotH;
  const zeroY = yPos(0);

  const linePts = data.map((d) => `${xPos(d.year).toFixed(1)},${yPos(d.cumulativeUsd).toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto overflow-visible" role="img" aria-label="20-year cumulative cashflow">
      {/* Zero break-even line */}
      <line
        x1={padL}
        y1={zeroY}
        x2={W - padR}
        y2={zeroY}
        stroke="currentColor"
        className="text-slate-400 dark:text-slate-600"
        strokeDasharray="4 4"
        strokeWidth="1.2"
      />
      <text x={padL - 8} y={zeroY + 3} textAnchor="end" fontSize="9.5" className="fill-slate-500 dark:fill-slate-400 font-mono">
        0
      </text>
      {zeroY - padT > 16 && (
        <text x={padL - 8} y={padT + 4} textAnchor="end" fontSize="9.5" className="fill-emerald-600 dark:fill-emerald-400 font-mono">
          {formatCurrencyAmount(maxV, currency, true)}
        </text>
      )}
      {padT + plotH - zeroY > 16 && (
        <text x={padL - 8} y={padT + plotH} textAnchor="end" fontSize="9.5" className="fill-rose-600 dark:fill-rose-400 font-mono">
          {formatCurrencyAmount(minV, currency, true)}
        </text>
      )}

      {data.map((d) => {
        const y = d.cumulativeUsd >= 0 ? yPos(d.cumulativeUsd) : zeroY;
        const h = Math.max(2, Math.abs(yPos(d.cumulativeUsd) - zeroY));
        return (
          <rect
            key={d.year}
            x={xPos(d.year) - bw / 2}
            y={y}
            width={bw}
            height={h}
            rx="2"
            className={
              d.cumulativeUsd >= 0
                ? 'fill-[#0e9ab3]/75 dark:fill-sky-400/75'
                : 'fill-rose-500/60 dark:fill-rose-400/55'
            }
          >
            <title>{`Yıl ${d.year}: ${formatCurrencyAmount(d.cumulativeUsd, currency, true)}`}</title>
          </rect>
        );
      })}

      <polyline
        fill="none"
        stroke="currentColor"
        className="text-slate-900 dark:text-white"
        strokeWidth="2"
        points={linePts}
      />

      {[1, 5, 10, 15, 20].map((yr) => (
        <text
          key={yr}
          x={xPos(yr)}
          y={H - 8}
          textAnchor="middle"
          fontSize="9.5"
          className="fill-slate-500 dark:fill-slate-400 font-mono"
        >
          Y{yr}
        </text>
      ))}
    </svg>
  );
}
