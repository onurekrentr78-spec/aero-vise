import {
  ANALYSIS_QUICK_PRESETS,
  CBAM_EUR_PER_TON_CO2,
  CO2_TONS_PER_MWH,
  CURRENCY_META,
  DEFAULT_OPEX_RATE,
  DEFAULT_TURBINE_ID,
  FX_RATES_FROM_USD,
  PRESET_WIND_SITES,
  SUBSCRIBER_PROFILES,
  TERRAIN_CONFIG,
  TURBINE_CATALOG,
  type AnalysisQuickPreset,
  type CurrencyCode,
  type SubscriberProfileId,
  type SubstationInfo,
  type TerrainClass,
  type TurbineCatalogItem,
} from './analysisConfig';

export interface WindAnalysisInput {
  lat: number;
  lng: number;
  turbinePowerMW: number;
  turbineCount: number;
  hubHeightM: number;
  terrain: TerrainClass;
  tariffUsdPerKwh: number;
  capexPerMWUsd?: number;
  elevationM?: number;
  baseWindSpeed80mOverride?: number;
}

export interface WindAnalysisResult {
  installedCapacityMW: number;
  windSpeedHubMs: number;
  capacityFactorPct: number;
  annualEnergyMWh: number;
  annualEnergyGWh: number;
  capexUsd: number;
  annualGrossRevenueUsd: number;
  annualOpexUsd: number;
  annualNetCashflowUsd: number;
  paybackYears: number | null;
  co2OffsetTonsPerYear: number;
  suitabilityGrade: 'A' | 'B' | 'C';
  monthlyDistributionMWh: number[];
}

export interface WindRoseSector {
  dir: string;
  totalPct: number;
  lt4: number;
  b4_55: number;
  b55_75: number;
  gte75: number;
}

export interface Era5SiteData {
  source: 'live_era5' | 'calibrated_model';
  hoursCount: number;
  dateRange: { start: string; end: string };
  elevationM: number;
  meanWind10m: number;
  meanWind100m: number;
  hellmannAlpha: number;
  airDensity: number;
  powerDensity: number;
  weibullK: number;
  weibullA: number;
  dominantDirection: string;
  monthlyWind100m: number[];
  hourlyWind24: number[];
  hourlySolarWm2: number[];
  windSpeedHistogramPct: number[];
  windRose16: WindRoseSector[];
}

export interface LossChainStep {
  id: string;
  labelTr: string;
  labelEn: string;
  lossPct: number; // e.g. -3.0
  efficiencyPct: number; // e.g. 97.0
}

export interface HubHeightComparisonRow {
  hubHeightM: number;
  windSpeedMs: number;
  netAepMWh: number;
  capacityFactorPct: number;
  isSelected: boolean;
}

export interface HybridComparisonRow {
  id: 'res' | 'ges' | 'hybrid' | 'hybrid_bess';
  labelTr: string;
  labelEn: string;
  installedMW: number;
  annualGenMWh: number;
  hourlySelfConsumptionPct: number;
  hourlyNetMeteringLossPct: number;
  capexUsd: number;
  paybackYears: number | null;
}

export interface EngineeringAnalysisResult {
  // Core wind & hub metrics
  windSpeedHubMs: number;
  powerDensityWm2: number;
  weibullK: number;
  weibullA: number;
  hellmannAlpha: number;
  airDensityKgM3: number;
  dominantDirection: string;
  elevationM: number;
  gwaFactor: number;
  deltaZM: number;

  // Turbine & geometry
  installedCapacityMW: number;
  installedCapacityKW: number;
  hubHeightM: number;
  tipHeightM: number;
  rotorDiameterM: number;

  // Energy & loss chain
  grossAepMWh: number;
  netAepMWh: number;
  netAepGWh: number;
  capacityFactorPct: number;
  netSystemEfficiencyPct: number;
  lossChain: LossChainStep[];
  hubComparison: HubHeightComparisonRow[];

  // Time series & distributions
  monthlyWindMs: number[];
  monthlyNetMWh: number[];
  hourlyResKW: number[];
  hourlyGesKW: number[];
  weibullBins: Array<{ speedMs: number; observedPct: number; pdfPct: number }>;
  windRose16: WindRoseSector[];
  powerCurvePoints: Array<{ speedMs: number; powerKW: number }>;

  // Tab 2: 1 Mayıs 2026 EPDK Hourly Net-Metering, 2x Limit & TEIAS Grid
  annualConsumptionMWh: number;
  twoXLimitMWh: number;
  withinTwoXLimit: boolean;
  resHourlyLossPct: number;
  resHourlySelfConsumptionPct: number;
  gesHourlyLossPct: number;
  gesHourlySelfConsumptionPct: number;
  hybridBessHourlyLossPct: number;
  hybridBessSelfConsumptionPct: number;
  zeroExportBessMode: boolean;
  substation: SubstationInfo;
  hybridMatrix: HybridComparisonRow[];

  // Tab 3: Financials, 2026 Incentives & SKDM (CBAM)
  capexUsd: number;
  bessCapexUsd: number;
  totalCapexUsd: number;
  annualGrossSavingsUsd: number;
  annualOpexUsd: number;
  annualNetCashflowUsd: number;
  paybackYears: number | null;
  npv20YrUsd: number;
  irrPct: number;
  co2OffsetTonsPerYear: number;
  skdmAnnualBenefitEur: number;
  skdmAnnualBenefitUsd: number;
  manualIncentivePct: number;
  ipardEligible: boolean;
  ipardGrantCapEur: number;
  ipardEstimatedGrantUsd: number;
  effectiveCapexAfterIncentiveUsd: number;
  paybackAfterIncentiveYears: number | null;
  cashflow20Yr: Array<{ year: number; cumulativeUsd: number; annualUsd: number }>;

  // Multi-turbine wake, TEİAŞ substation distance & siting screening
  wakeInfo?: MultiTurbineWakeInfo;
  sitingScreening?: GridProximityAndSitingInfo;
}

export interface MultiTurbineWakeInfo {
  turbineCount: number;
  wakeLossPct: number; // negative e.g. -2.0 for 1 turbine, -6.8 for 4 turbines
  arrayEfficiencyPct: number; // e.g. 98.0 or 93.2
  crosswindMinM: number; // 3.5D
  crosswindOptimalM: number; // 5D
  downwindMinM: number; // 5D
  downwindOptimalM: number; // 7D
  recommendedAreaHa: number;
  dominantAxis: string;
}

export interface SitingConstraintItem {
  id: 'aviation' | 'icing' | 'grid_distance' | 'setback_ced';
  severity: 'ok' | 'caution' | 'action_required';
  titleTr: string;
  titleEn: string;
  detailTr: string;
  detailEn: string;
}

export interface GridProximityAndSitingInfo {
  nearestTeiasName: string;
  nearestTeiasProvince: string;
  voltageKv: string;
  directDistanceKm: number;
  estimatedLineKm: number;
  estimatedGridCostUsd: number;
  constraints: SitingConstraintItem[];
}

export interface SensitivityCell {
  windDeltaPct: number;
  tariffDeltaPct: number;
  paybackYears: number | null;
  irrPct: number;
  annualNetCashflowUsd: number;
  viability: 'strong' | 'moderate' | 'weak';
}

export interface SensitivityMatrixResult {
  windDeltas: number[];
  tariffDeltas: number[];
  capexShiftPct: number;
  cells: SensitivityCell[][];
}

const MONTH_HOURS = [744, 672, 744, 720, 744, 720, 744, 744, 720, 744, 720, 744] as const;

const LANCZOS_COEFFS = [
  676.5203681218851,
  -1259.1392167224028,
  771.3234287776531,
  -176.6150291621406,
  12.507343278686905,
  -0.13857109526572012,
  9.984369578019572e-6,
  1.5056327351493116e-7,
] as const;

/**
 * Exact Lanczos approximation of the Euler Gamma function Γ(z) for z > 0.
 * Eliminates error in Γ(1 + 1/k) and Γ(1 + 3/k) across all Weibull shape factors k.
 */
export function gammaFunction(z: number): number {
  if (!Number.isFinite(z) || z <= 0) return 1;
  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gammaFunction(1 - z));
  }
  const xZ = z - 1;
  let x = 0.9999999999998099;
  for (let i = 0; i < LANCZOS_COEFFS.length; i++) {
    x += LANCZOS_COEFFS[i] / (xZ + i + 1);
  }
  const t = xZ + LANCZOS_COEFFS.length - 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, xZ + 0.5) * Math.exp(-t) * x;
}

/**
 * Exact Weibull probability (%) for wind speed bin [vLow, vHigh) using survival difference
 * exp(-(vLow/A)^k) - exp(-(vHigh/A)^k). Pass vHigh = null for the open upper tail [vLow, ∞).
 */
export function weibullBinProbabilityPct(
  vLow: number,
  vHigh: number | null,
  k: number,
  A: number
): number {
  if (k <= 0 || A <= 0) return 0;
  const lowClamped = Math.max(0, vLow);
  const sLow = lowClamped <= 0 ? 1 : Math.exp(-Math.pow(lowClamped / A, k));
  const sHigh =
    vHigh === null ? 0 : vHigh <= 0 ? 1 : Math.exp(-Math.pow(Math.max(0, vHigh) / A, k));
  return Math.max(0, (sLow - sHigh) * 100);
}

/**
 * Largest-remainder (Hamilton) integer allocation so rounded monthly values sum
 * identically to Math.round(targetTotal).
 */
function allocateIntegersByWeight(weights: number[], targetTotal: number): number[] {
  const safeTarget = Math.max(0, Math.round(targetTotal));
  if (weights.length === 0) return [];
  const safeWeights = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const weightSum = safeWeights.reduce((a, b) => a + b, 0);
  if (weightSum <= 0 || safeTarget === 0) {
    return weights.map(() => 0);
  }
  const exact = safeWeights.map((w) => (safeTarget * w) / weightSum);
  const floors = exact.map((v) => Math.floor(v));
  const remainderCount = safeTarget - floors.reduce((a, b) => a + b, 0);
  const ranked = exact
    .map((v, idx) => ({ idx, frac: v - floors[idx] }))
    .sort((a, b) => b.frac - a.frac || a.idx - b.idx);
  for (let i = 0; i < remainderCount && i < ranked.length; i++) {
    floors[ranked[i].idx] += 1;
  }
  return floors;
}

export function clampManualIncentivePct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Number(Math.max(0, Math.min(100, value)).toFixed(1));
}

export interface FormattedPaybackStatus {
  text: string;
  reason: string | null;
  isViable: boolean;
}

/**
 * Formats payback years cleanly so non-viable sites (revenue <= OPEX or >30 yrs)
 * show a clear human-readable explanation instead of a silent "—" dash.
 */
export function formatPaybackStatus(
  paybackYears: number | null | undefined,
  language: 'tr' | 'en',
  year1NetCashflowUsd?: number
): FormattedPaybackStatus {
  if (paybackYears === null || paybackYears === undefined || !Number.isFinite(paybackYears) || paybackYears < 0) {
    const hasPositiveYear1 = typeof year1NetCashflowUsd === 'number' && year1NetCashflowUsd > 0;
    return {
      text: language === 'tr' ? 'Amorti Etmez' : 'Not Viable',
      reason: hasPositiveYear1
        ? language === 'tr'
          ? 'Nakit akışı CAPEX’i karşılamıyor'
          : 'Cashflow cannot recover CAPEX'
        : language === 'tr'
          ? 'Gelir < OPEX (düşük rüzgar)'
          : 'Revenue < OPEX (low wind)',
      isViable: false,
    };
  }
  if (paybackYears > 30) {
    return {
      text: language === 'tr' ? '>30 yıl' : '>30 yrs',
      reason:
        language === 'tr'
          ? 'Ekonomik ömrü (25 yıl) aşıyor'
          : 'Exceeds 25-yr turbine life',
      isViable: false,
    };
  }
  return {
    text: `${paybackYears.toFixed(1)} ${language === 'tr' ? 'yıl' : 'yrs'}`,
    reason: null,
    isViable: true,
  };
}

export interface PaybackModelInput {
  grossCapexUsd: number;
  year1GrossRevenueUsd: number;
  year1OpexUsd: number;
  incentivePct?: number;
  /** Annual turbine/solar generation degradation rate (default 0.5%/yr = 0.005) */
  annualDegradationRate?: number;
  /** Annual real OPEX aging/escalation rate (default 1.0%/yr = 0.01) */
  annualOpexEscalationRate?: number;
  /** Real USD discount rate / WACC for NPV (default 8% = 0.08) */
  discountRate?: number;
  /** Cashflow projection horizon for NPV/IRR/chart (default 20 years) */
  horizonYears?: number;
}

export interface PaybackModelResult {
  effectiveCapexUsd: number;
  grantUsd: number;
  year1NetCashflowUsd: number;
  /** Exact interpolated cumulative break-even payback (years), >30 cap, or null if non-viable */
  paybackYears: number | null;
  /** Simple Year-1 static payback (CAPEX / Year-1 Net) for reference */
  simpleYear1PaybackYears: number | null;
  npvUsd: number;
  irrPct: number;
  cashflow20Yr: Array<{ year: number; cumulativeUsd: number; annualUsd: number }>;
}

/**
 * Computes exact IRR over a cashflow array starting at t=0 (-initialCapex)
 * using 60-iteration deterministic bisection on r in [-0.45, 2.50].
 */
export function solveIrrBisection(initialCapexUsd: number, annualCashflows: number[]): number {
  if (annualCashflows.length === 0) return 0;
  const totalUndiscounted = annualCashflows.reduce((acc, c) => acc + c, 0);
  if (initialCapexUsd <= 0) {
    return initialCapexUsd === 0 && totalUndiscounted > 0 ? 100 : 0;
  }
  if (totalUndiscounted <= initialCapexUsd) return 0;

  const npvAt = (rate: number) => {
    let npv = -initialCapexUsd;
    for (let i = 0; i < annualCashflows.length; i++) {
      npv += annualCashflows[i] / Math.pow(1 + rate, i + 1);
    }
    return npv;
  };

  let low = 0;
  let high = 2.5;
  if (npvAt(high) > 0) return 100;

  for (let iter = 0; iter < 60; iter++) {
    const mid = (low + high) / 2;
    if (npvAt(mid) > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }

  return Number(Math.max(0, Math.min(100, ((low + high) / 2) * 100)).toFixed(1));
}

/**
 * Bankable year-by-year payback, NPV, and true IRR engine.
 * - Degrades gross energy revenue separately from OPEX (so OPEX never artificially shrinks).
 * - Applies real OPEX escalation over turbine lifetime.
 * - Interpolates exact break-even year where cumulative cashflow crosses zero,
 *   guaranteeing 100% consistency with the 20-year cumulative cashflow chart.
 */
export function calculatePaybackModel(input: PaybackModelInput): PaybackModelResult {
  const grossCapex = Math.max(0, Number.isFinite(input.grossCapexUsd) ? input.grossCapexUsd : 0);
  const incentivePct = clampManualIncentivePct(input.incentivePct ?? 0);
  const grantUsd = incentivePct > 0 ? Math.round(grossCapex * (incentivePct / 100)) : 0;
  const effectiveCapexUsd = Math.max(0, Math.round(grossCapex - grantUsd));

  const year1GrossRev = Math.max(0, Number.isFinite(input.year1GrossRevenueUsd) ? input.year1GrossRevenueUsd : 0);
  const year1Opex = Math.max(0, Number.isFinite(input.year1OpexUsd) ? input.year1OpexUsd : 0);
  const year1NetCashflowUsd = Math.round(year1GrossRev - year1Opex);

  const degRate = Math.max(0, Math.min(0.05, input.annualDegradationRate ?? 0.005));
  const opexEscRate = Math.max(0, Math.min(0.05, input.annualOpexEscalationRate ?? 0.01));
  const discountRate = Math.max(0.01, Math.min(0.3, input.discountRate ?? 0.08));
  const horizonYears = Math.max(10, Math.min(30, Math.round(input.horizonYears ?? 20)));
  const maxSimYears = Math.max(30, horizonYears);

  const simpleYear1PaybackYears =
    year1NetCashflowUsd > 0
      ? effectiveCapexUsd === 0
        ? 0
        : Number((effectiveCapexUsd / year1NetCashflowUsd).toFixed(1))
      : null;

  const cashflow20Yr: Array<{ year: number; cumulativeUsd: number; annualUsd: number }> = [];
  const horizonAnnuals: number[] = [];

  let cumulative = -effectiveCapexUsd;
  let npv = -effectiveCapexUsd;
  let paybackYears: number | null = effectiveCapexUsd === 0 && year1NetCashflowUsd > 0 ? 0 : null;
  let positiveCashflowAtYear30 = false;

  for (let yr = 1; yr <= maxSimYears; yr++) {
    const grossRevYr = year1GrossRev * Math.pow(1 - degRate, yr - 1);
    const opexYr = year1Opex * Math.pow(1 + opexEscRate, yr - 1);
    const annualNet = grossRevYr - opexYr;
    const prevCumulative = cumulative;
    cumulative += annualNet;

    if (paybackYears === null && prevCumulative < 0 && cumulative >= 0 && annualNet > 0) {
      const exactYr = yr - 1 + Math.abs(prevCumulative) / annualNet;
      paybackYears = Number(Math.max(0.1, exactYr).toFixed(1));
    }

    if (yr <= horizonYears) {
      const roundedAnnual = Math.round(annualNet);
      horizonAnnuals.push(annualNet);
      npv += annualNet / Math.pow(1 + discountRate, yr);
      cashflow20Yr.push({
        year: yr,
        cumulativeUsd: Math.round(cumulative),
        annualUsd: roundedAnnual,
      });
    }

    if (yr === 30 && annualNet > 0) {
      positiveCashflowAtYear30 = true;
    }
  }

  // If Year-1 net cashflow is positive and still positive at year 30 (just slower than 30 yrs),
  // signal >30 yr (>25-yr economic life); if net cashflow turned negative before break-even, remain null.
  if (paybackYears === null && year1NetCashflowUsd > 0 && positiveCashflowAtYear30) {
    paybackYears = 31;
  }

  const irrPct = solveIrrBisection(effectiveCapexUsd, horizonAnnuals);

  return {
    effectiveCapexUsd,
    grantUsd,
    year1NetCashflowUsd,
    paybackYears,
    simpleYear1PaybackYears,
    npvUsd: Math.round(npv),
    irrPct,
    cashflow20Yr,
  };
}

const COMPASS_16 = [
  'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
  'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
] as const;

export const ENGINEERING_LOSS_CHAIN: LossChainStep[] = [
  { id: 'availability', labelTr: 'Emre Amadelik', labelEn: 'Availability', lossPct: -3.0, efficiencyPct: 97.0 },
  { id: 'wake', labelTr: 'İz / Wake Kaybı', labelEn: 'Wake Loss', lossPct: -2.0, efficiencyPct: 98.0 },
  { id: 'electrical', labelTr: 'Elektrik & Trafo', labelEn: 'Electrical & Transformer', lossPct: -2.5, efficiencyPct: 97.5 },
  { id: 'turbulence', labelTr: 'Türbülans & Performans', labelEn: 'Turbulence & Performance', lossPct: -2.0, efficiencyPct: 98.0 },
];

export const NET_SYSTEM_EFFICIENCY = ENGINEERING_LOSS_CHAIN.reduce(
  (acc, s) => acc * (s.efficiencyPct / 100),
  1
); // 0.97 * 0.98 * 0.975 * 0.98 = 0.9082983 -> 90.8%

/**
 * Evaluates a single turbine's instantaneous electrical power output (kW) at standard sea-level
 * air density (1.225 kg/m³) for a given wind speed (m/s), explicitly accounting for swept rotor area
 * A = π·D²/4, peak power coefficient Cp, smooth pitch-regulation knee, and the Betz limit (Cp < 0.593).
 */
export function evaluateTurbinePowerKW(turbine: TurbineCatalogItem, speedMs: number): number {
  if (!Number.isFinite(speedMs) || speedMs < turbine.cutInMs || speedMs > turbine.cutOutMs) {
    return 0;
  }
  const safeDiameterM = Math.max(1, turbine.rotorDiameterM);
  const area = (Math.PI * safeDiameterM * safeDiameterM) / 4;
  const cpFactor = Number.isFinite(turbine.cpEfficiencyFactor) ? turbine.cpEfficiencyFactor : 1;
  const cpPeak = Math.min(0.5, Math.max(0.28, 0.455 * cpFactor));
  // Net electrical output cannot exceed realistic electro-mechanical Betz bound (Cp_elec <= 0.52 < 16/27)
  const betzCapKW = (0.5 * 1.225 * area * 0.52 * Math.pow(speedMs, 3)) / 1000;
  if (speedMs >= turbine.ratedMs) {
    return Number(Math.max(0, Math.min(turbine.ratedPowerKW, betzCapKW)).toFixed(1));
  }
  const pAeroKW =
    (0.5 * 1.225 * area * cpPeak * (Math.pow(speedMs, 3) - Math.pow(turbine.cutInMs, 3))) / 1000;
  const normalized = (speedMs - turbine.cutInMs) / Math.max(0.5, turbine.ratedMs - turbine.cutInMs);
  const sCurve =
    Math.pow(normalized, 2.5) / (Math.pow(normalized, 2.5) + 0.75 * Math.pow(1 - normalized, 2.0));
  const pCurve = turbine.ratedPowerKW * sCurve;
  const pKnee =
    pAeroKW <= 0
      ? 0
      : (pAeroKW * turbine.ratedPowerKW) /
        Math.pow(Math.pow(pAeroKW, 3.2) + Math.pow(turbine.ratedPowerKW, 3.2), 1 / 3.2);
  const blendWeight = Math.pow(normalized, 3);
  const blended = (1 - blendWeight) * pKnee + blendWeight * Math.max(pKnee, pCurve);
  return Number(Math.max(0, Math.min(turbine.ratedPowerKW, betzCapKW, blended)).toFixed(1));
}

/**
 * Evaluates a single turbine's instantaneous power output (kW) at site air density ρ (kg/m³)
 * using IEC 61400-12-1 velocity normalization v_std = v · (ρ / 1.225)^(1/3) for pitch-regulated turbines,
 * preserving mechanical cut-out on ambient wind speed and rated generator cap.
 */
export function evaluateTurbinePowerAtDensityKW(
  turbine: TurbineCatalogItem,
  ambientSpeedMs: number,
  airDensityKgM3: number
): number {
  if (
    !Number.isFinite(ambientSpeedMs) ||
    ambientSpeedMs < turbine.cutInMs ||
    ambientSpeedMs > turbine.cutOutMs
  ) {
    return 0;
  }
  const safeRho = Number.isFinite(airDensityKgM3) ? Math.max(0.5, Math.min(1.45, airDensityKgM3)) : 1.225;
  const vStd = ambientSpeedMs * Math.cbrt(safeRho / 1.225);
  if (vStd < turbine.cutInMs) {
    return 0;
  }
  return evaluateTurbinePowerKW(turbine, Math.min(turbine.cutOutMs, vStd));
}

/**
 * Computes Weibull probability density function f(v) for wind speed v, shape k, scale A.
 */
export function weibullPdf(v: number, k: number, A: number): number {
  if (v <= 0 || k <= 0 || A <= 0) return 0;
  return (k / A) * Math.pow(v / A, k - 1) * Math.exp(-Math.pow(v / A, k));
}

/**
 * Generates deterministic calibrated ERA5-like fallback meteorological profile when
 * live Open-Meteo is still loading or temporarily unreachable.
 */
export function buildCalibratedEra5Data(
  lat: number,
  lng: number,
  preset?: AnalysisQuickPreset | null
): Era5SiteData {
  const geo = estimateWindSpeedFromCoords(lat, lng);
  const elev = preset ? preset.elevationM : geo.elevationM;
  const mean100 = preset ? preset.baselineWind100m : Number((geo.windSpeed80m * Math.pow(100 / 80, 0.17)).toFixed(2));
  const alpha = preset ? preset.hellmannAlpha : 0.175;
  const mean10 = Number((mean100 * Math.pow(10 / 100, alpha)).toFixed(2));
  const k = preset ? preset.weibullK : 1.92;
  const gamma1k = gammaFunction(1 + 1 / k);
  const A = preset ? preset.weibullA : Number((mean100 / gamma1k).toFixed(2));
  const airDensity = Number((1.225 * Math.exp(-elev / 8500) * 1.019).toFixed(3));
  // Expected cube of Weibull distribution E[v^3] = A^3 * Gamma(1 + 3/k)
  const gamma3k = gammaFunction(1 + 3 / k);
  const powerDensity = Math.round(0.5 * airDensity * Math.pow(A, 3) * gamma3k);

  // Realistic Anatolian / Karabük seasonal curve (strong winter Jan-Feb & late summer/Nov)
  const monthRatios = [1.41, 1.41, 0.85, 0.88, 0.87, 0.84, 1.03, 1.09, 0.82, 0.83, 1.17, 0.94];
  const ratioMean = monthRatios.reduce((a, b) => a + b, 0) / 12;
  const monthlyWind100m = monthRatios.map((r) => Number(((mean100 * r) / ratioMean).toFixed(2)));

  // 24-hour diurnal wind profile (late afternoon ridge peak ~15:00-18:00 + solid night flow)
  const diurnalWindRatios = [
    0.85, 0.91, 0.89, 0.87, 0.85, 0.85, 0.84, 0.83, 0.82, 0.85, 0.94, 1.08,
    1.14, 1.17, 1.24, 1.31, 1.34, 1.32, 1.27, 1.18, 1.05, 0.92, 0.86, 0.84,
  ];
  const dwMean = diurnalWindRatios.reduce((a, b) => a + b, 0) / 24;
  const hourlyWind24 = diurnalWindRatios.map((r) => Number(((mean100 * r) / dwMean).toFixed(2)));

  // Latitude-conditioned 24-hour annual-mean solar irradiance (W/m², including realistic cloud cover)
  const absLat = Math.abs(lat);
  const peakSolarWm2 = Math.round(
    Math.max(280, Math.min(640, 650 - Math.max(0, absLat - 25) * 8.2))
  );
  const hourlySolarWm2 = Array.from({ length: 24 }, (_, h) => {
    if (h < 6 || h > 19) return 0;
    const x = (h - 12.5) / 3.35;
    return Math.round(peakSolarWm2 * Math.exp(-0.5 * x * x));
  });

  // 18 wind speed bins ([0,1), [1,2), ..., [17,∞) m/s) derived from exact Weibull CDF intervals
  const rawBins = Array.from({ length: 18 }, (_, i) =>
    weibullBinProbabilityPct(i, i === 17 ? null : i + 1, k, A)
  );
  const binSum = rawBins.reduce((a, b) => a + b, 0) || 1;
  const windSpeedHistogramPct = rawBins.map((b) => Number(((b / binSum) * 100).toFixed(2)));

  // 16-direction wind rose peaked at dominant direction (e.g. NW) and secondary opposite (SE)
  const domDir = preset ? preset.dominantDirection : 'NW';
  const domIdx = Math.max(0, COMPASS_16.indexOf(domDir as (typeof COMPASS_16)[number]));
  const oppIdx = (domIdx + 8) % 16;

  const rawRose = COMPASS_16.map((_, idx) => {
    const d1 = Math.min(Math.abs(idx - domIdx), 16 - Math.abs(idx - domIdx));
    const d2 = Math.min(Math.abs(idx - oppIdx), 16 - Math.abs(idx - oppIdx));
    return 1.8 + 16.5 * Math.exp(-0.55 * d1 * d1) + 8.5 * Math.exp(-0.75 * d2 * d2);
  });
  const roseSum = rawRose.reduce((a, b) => a + b, 0);
  const windRose16: WindRoseSector[] = COMPASS_16.map((dir, idx) => {
    const totalPct = Number(((rawRose[idx] / roseSum) * 100).toFixed(2));
    const isStrongSector = Math.min(Math.abs(idx - domIdx), 16 - Math.abs(idx - domIdx)) <= 2;
    const gte75 = Number((totalPct * (isStrongSector ? 0.38 : 0.16)).toFixed(2));
    const b55_75 = Number((totalPct * (isStrongSector ? 0.28 : 0.24)).toFixed(2));
    const b4_55 = Number((totalPct * 0.22).toFixed(2));
    const lt4 = Number(Math.max(0, totalPct - gte75 - b55_75 - b4_55).toFixed(2));
    return { dir, totalPct, lt4, b4_55, b55_75, gte75 };
  });

  const end = new Date();
  const start = new Date(end.getTime() - 364 * 86400_000);
  return {
    source: 'calibrated_model',
    hoursCount: 8760,
    dateRange: {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
    },
    elevationM: elev,
    meanWind10m: mean10,
    meanWind100m: mean100,
    hellmannAlpha: alpha,
    airDensity,
    powerDensity,
    weibullK: k,
    weibullA: A,
    dominantDirection: domDir,
    monthlyWind100m,
    hourlyWind24,
    hourlySolarWm2,
    windSpeedHistogramPct,
    windRose16,
  };
}

interface RegionalTeiasNode {
  name: string;
  province: string;
  lat: number;
  lng: number;
  voltageKv: string;
  remainingMWe: number;
  status: SubstationInfo['status'];
}

const REGIONAL_TEIAS_NODES: RegionalTeiasNode[] = [
  { name: 'Urla — Alaçatı TM', province: 'İzmir', lat: 38.292, lng: 26.522, voltageKv: '154/34.5 kV', remainingMWe: 4.2, status: 'congested' },
  { name: 'Aliağa — Nemrut TM', province: 'İzmir', lat: 38.799, lng: 26.972, voltageKv: '380/154 kV', remainingMWe: 12.0, status: 'limited' },
  { name: 'Bandırma — Edincik TM', province: 'Balıkesir', lat: 40.341, lng: 27.868, voltageKv: '154/34.5 kV', remainingMWe: 8.5, status: 'limited' },
  { name: 'Balıkesir OSB TM', province: 'Balıkesir', lat: 39.591, lng: 27.942, voltageKv: '154/34.5 kV', remainingMWe: 16.0, status: 'available' },
  { name: 'Çanakkale — Ezine TM', province: 'Çanakkale', lat: 39.791, lng: 26.336, voltageKv: '154/34.5 kV', remainingMWe: 6.4, status: 'congested' },
  { name: 'Çorlu — Ergene TM', province: 'Tekirdağ', lat: 41.178, lng: 27.801, voltageKv: '154/34.5 kV', remainingMWe: 22.0, status: 'available' },
  { name: 'Kırklareli — Lüleburgaz TM', province: 'Kırklareli', lat: 41.404, lng: 27.359, voltageKv: '154/34.5 kV', remainingMWe: 19.5, status: 'available' },
  { name: 'İkitelli — Hadımköy TM', province: 'İstanbul', lat: 41.112, lng: 28.645, voltageKv: '380/154 kV', remainingMWe: 11.0, status: 'limited' },
  { name: 'Bursa — Karacabey TM', province: 'Bursa', lat: 40.214, lng: 28.361, voltageKv: '154/34.5 kV', remainingMWe: 18.5, status: 'available' },
  { name: 'Karabük — Eskipazar TM', province: 'Karabük', lat: 41.078, lng: 32.652, voltageKv: '154/34.5 kV', remainingMWe: 14.5, status: 'limited' },
  { name: 'Sivrihisar TM / OSB Fideri', province: 'Eskişehir', lat: 39.452, lng: 31.537, voltageKv: '154/34.5 kV', remainingMWe: 28.0, status: 'available' },
  { name: 'Polatlı — Sincan OSB TM', province: 'Ankara', lat: 39.742, lng: 32.425, voltageKv: '380/154 kV', remainingMWe: 34.0, status: 'available' },
  { name: 'Afyonkarahisar — Dinar TM', province: 'Afyonkarahisar', lat: 38.071, lng: 30.165, voltageKv: '154/34.5 kV', remainingMWe: 21.0, status: 'available' },
  { name: 'Konya — Karapınar TM', province: 'Konya', lat: 37.716, lng: 33.549, voltageKv: '380/154 kV', remainingMWe: 48.0, status: 'available' },
  { name: 'Kayseri — Yahyalı TM', province: 'Kayseri', lat: 38.099, lng: 35.361, voltageKv: '154/34.5 kV', remainingMWe: 24.5, status: 'available' },
  { name: 'Sivas — Kangal TM', province: 'Sivas', lat: 39.233, lng: 37.388, voltageKv: '380/154 kV', remainingMWe: 38.0, status: 'available' },
  { name: 'Mut — Silifke TM', province: 'Mersin', lat: 36.645, lng: 33.438, voltageKv: '154/34.5 kV', remainingMWe: 15.0, status: 'limited' },
  { name: 'Belen — İskenderun TM', province: 'Hatay', lat: 36.539, lng: 36.215, voltageKv: '154/34.5 kV', remainingMWe: 9.5, status: 'limited' },
  { name: 'Adana — Ceyhan TM', province: 'Adana', lat: 37.028, lng: 35.815, voltageKv: '380/154 kV', remainingMWe: 31.0, status: 'available' },
  { name: 'Gaziantep OSB TM', province: 'Gaziantep', lat: 37.145, lng: 37.382, voltageKv: '154/34.5 kV', remainingMWe: 27.5, status: 'available' },
  { name: 'Şanlıurfa — Viranşehir TM', province: 'Şanlıurfa', lat: 37.235, lng: 39.761, voltageKv: '380/154 kV', remainingMWe: 44.0, status: 'available' },
  { name: 'Diyarbakır — Silvan TM', province: 'Diyarbakır', lat: 37.982, lng: 40.312, voltageKv: '154/34.5 kV', remainingMWe: 33.0, status: 'available' },
  { name: 'Erzurum — Aziziye TM', province: 'Erzurum', lat: 39.941, lng: 41.106, voltageKv: '154/34.5 kV', remainingMWe: 29.0, status: 'available' },
  { name: 'Samsun — Havza TM', province: 'Samsun', lat: 40.971, lng: 35.662, voltageKv: '154/34.5 kV', remainingMWe: 19.0, status: 'available' },
  { name: 'Antalya — Korkuteli TM', province: 'Antalya', lat: 37.064, lng: 30.195, voltageKv: '154/34.5 kV', remainingMWe: 17.5, status: 'available' },
];

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

export function computeMultiTurbineWakeInfo(
  turbineCount: number,
  rotorDiameterM: number,
  dominantDirection: string
): MultiTurbineWakeInfo {
  const safeCount = Math.max(1, Math.min(100, Math.round(turbineCount)));
  // Single turbine preserves exact baseline -2.0% aerodynamic wake margin; multi-turbine scales via Jensen/Park logarithmic array decay
  const wakeLossPct =
    safeCount <= 1
      ? -2.0
      : -Number(Math.min(11.5, 2.0 + Math.log2(safeCount) * 2.4).toFixed(1));
  const arrayEfficiencyPct = Number((100 + wakeLossPct).toFixed(1));
  const crosswindMinM = Math.round(rotorDiameterM * 3.5);
  const crosswindOptimalM = Math.round(rotorDiameterM * 5.0);
  const downwindMinM = Math.round(rotorDiameterM * 5.0);
  const downwindOptimalM = Math.round(rotorDiameterM * 7.0);
  // Footprint: single turbine pad/setback cell vs multi-turbine (4D × 6D) spacing cell, strictly monotonic with count
  const singlePadHa = Math.max(
    rotorDiameterM <= 25 ? 0.05 : 0.4,
    (Math.PI * Math.pow(rotorDiameterM * 1.2, 2)) / 10_000
  );
  const spacingCellHa = Math.max(singlePadHa, (rotorDiameterM * 4 * (rotorDiameterM * 6)) / 10_000);
  const rawTotalHa = safeCount === 1 ? singlePadHa : spacingCellHa * safeCount;
  const recommendedAreaHa =
    rawTotalHa < 1 ? Number(rawTotalHa.toFixed(2)) : Number(rawTotalHa.toFixed(1));

  return {
    turbineCount: safeCount,
    wakeLossPct,
    arrayEfficiencyPct,
    crosswindMinM,
    crosswindOptimalM,
    downwindMinM,
    downwindOptimalM,
    recommendedAreaHa,
    dominantAxis: dominantDirection,
  };
}

export function evaluateGridProximityAndSiting(params: {
  lat: number;
  lng: number;
  elevationM: number;
  tipHeightM: number;
  windSpeedHubMs: number;
  substation: SubstationInfo;
}): GridProximityAndSitingInfo {
  const { lat, lng, elevationM, tipHeightM, substation } = params;

  let nearest = REGIONAL_TEIAS_NODES[0];
  let bestDistKm = Infinity;
  for (const node of REGIONAL_TEIAS_NODES) {
    const dist = haversineDistanceKm(lat, lng, node.lat, node.lng);
    if (dist < bestDistKm) {
      bestDistKm = dist;
      nearest = node;
    }
  }

  const isInsideTurkeyRegion = bestDistKm <= 220;
  const directDistanceKm = isInsideTurkeyRegion ? Math.max(1.2, bestDistKm) : 14.5;
  const estimatedLineKm = Number((directDistanceKm * 1.18).toFixed(1));
  // Typical 34.5 kV overhead MV/HV interconnection line ~$125,000/km
  const estimatedGridCostUsd = Math.round(estimatedLineKm * 125_000);

  const constraints: SitingConstraintItem[] = [
    {
      id: 'aviation',
      severity: tipHeightM >= 150 ? 'action_required' : 'ok',
      titleTr: 'Havacılık & Mania (SHGM / DHMİ)',
      titleEn: 'Aviation & Obstacle Clearance',
      detailTr:
        tipHeightM >= 150
          ? `Toplam kanat ucu yüksekliği ${tipHeightM} m (>=150 m). SHGM mania görüşü ve kırmızı uçak ikaz lambası zorunludur.`
          : `Kanat ucu yüksekliği ${tipHeightM} m (<150 m). Standart bölgesel mania kontrolü yeterlidir.`,
      detailEn:
        tipHeightM >= 150
          ? `Tip height ${tipHeightM} m (>=150 m). Aviation obstacle permit and red warning beacons required.`
          : `Tip height ${tipHeightM} m (<150 m). Standard regional aviation clearance check applies.`,
    },
    {
      id: 'icing',
      severity: elevationM >= 1400 ? 'caution' : 'ok',
      titleTr: 'Rakım & Kış Buzlanma Riski',
      titleEn: 'Elevation & Winter Icing Risk',
      detailTr:
        elevationM >= 1400
          ? `Yüksek rakım (${elevationM} m): kış aylarında kanat buzlanması ve hava yoğunluğu düşüşü için anti-icing paketi değerlendirilmelidir.`
          : `Rakım ${elevationM} m: buzlanma riski düşük-orta seviyededir; standart soğuk iklim sensörü yeterlidir.`,
      detailEn:
        elevationM >= 1400
          ? `High elevation (${elevationM} m): evaluate blade anti-icing package and cold-climate derating.`
          : `Elevation ${elevationM} m: low-to-moderate icing risk; standard cold-climate monitoring suffices.`,
    },
    {
      id: 'grid_distance',
      severity: directDistanceKm > 25 ? 'action_required' : directDistanceKm > 12 ? 'caution' : 'ok',
      titleTr: 'Şebeke Bağlantı Hattı (ENH) Mesafesi',
      titleEn: 'Grid Interconnection Line Distance',
      detailTr: isInsideTurkeyRegion
        ? `En yakın ana trafo merkezi (${nearest.name}) kuş uçuşu ~${directDistanceKm} km (tahmini ENH güzergahı ${estimatedLineKm} km).`
        : `Bölgesel trafo bağlantı noktasına tahmini hat uzunluğu ~${estimatedLineKm} km (${substation.voltageKv}).`,
      detailEn: isInsideTurkeyRegion
        ? `Nearest major substation (${nearest.name}) is ~${directDistanceKm} km direct (~${estimatedLineKm} km line route).`
        : `Estimated regional interconnection line route ~${estimatedLineKm} km (${substation.voltageKv}).`,
    },
    {
      id: 'setback_ced',
      severity: 'caution',
      titleTr: 'Yerleşim Mesafesi, Gürültü & ÇED Ön Kontrolü',
      titleEn: 'Settlement Setback, Noise & EIA Screening',
      detailTr:
        'En yakın konut/yerleşime asgari 500 m akustik/gölge kırpışması mesafesi, kuş göç koridoru ve orman/mera tahsis kontrolü önerilir.',
      detailEn:
        'Verify minimum 500 m acoustic/shadow-flicker setback from residences, bird migration routes, and land zoning/EIA status.',
    },
  ];

  return {
    nearestTeiasName: isInsideTurkeyRegion ? nearest.name : substation.name,
    nearestTeiasProvince: isInsideTurkeyRegion ? nearest.province : 'Regional',
    voltageKv: isInsideTurkeyRegion ? nearest.voltageKv : substation.voltageKv,
    directDistanceKm,
    estimatedLineKm,
    estimatedGridCostUsd,
    constraints,
  };
}

/**
 * Pure 3x3 Financial Sensitivity Matrix: Wind Speed (-10%/0/+10%) x Tariff (-20%/0/+20%) + CAPEX shift.
 */
export function computeFinancialSensitivityMatrix(
  result: Pick<
    EngineeringAnalysisResult,
    'annualGrossSavingsUsd' | 'annualOpexUsd' | 'effectiveCapexAfterIncentiveUsd' | 'totalCapexUsd'
  >,
  capexShiftPct = 0
): SensitivityMatrixResult {
  const windDeltas = [-10, 0, 10];
  const tariffDeltas = [-20, 0, 20];
  const baseCapex = Number.isFinite(result.effectiveCapexAfterIncentiveUsd)
    ? Math.max(0, result.effectiveCapexAfterIncentiveUsd)
    : Math.max(0, result.totalCapexUsd);
  const shiftedCapex = Math.max(0, Math.round(baseCapex * (1 + capexShiftPct / 100)));
  const shiftedOpex = Math.max(0, Math.round(result.annualOpexUsd * (1 + capexShiftPct / 100)));

  const cells: SensitivityCell[][] = windDeltas.map((windDeltaPct) => {
    // Aerodynamic AEP response to wind speed delta (clamped cubic/quadratic curve exponent ~1.95)
    const windYieldMult = Math.pow(1 + windDeltaPct / 100, 1.95);
    return tariffDeltas.map((tariffDeltaPct) => {
      const tariffMult = 1 + tariffDeltaPct / 100;
      const grossSavings = Math.round(result.annualGrossSavingsUsd * windYieldMult * tariffMult);
      const model = calculatePaybackModel({
        grossCapexUsd: shiftedCapex,
        year1GrossRevenueUsd: grossSavings,
        year1OpexUsd: shiftedOpex,
      });
      const viability: SensitivityCell['viability'] =
        model.paybackYears !== null && model.paybackYears <= 6.5
          ? 'strong'
          : model.paybackYears !== null && model.paybackYears <= 10.5
            ? 'moderate'
            : 'weak';

      return {
        windDeltaPct,
        tariffDeltaPct,
        paybackYears: model.paybackYears,
        irrPct: model.irrPct,
        annualNetCashflowUsd: model.year1NetCashflowUsd,
        viability,
      };
    });
  });

  return { windDeltas, tariffDeltas, capexShiftPct, cells };
}

/**
 * Resolves the nearest TEIAS substation layer info for any coordinate.
 */
export function resolveNearestSubstation(lat: number, lng: number, matchedPreset?: AnalysisQuickPreset | null): SubstationInfo {
  if (matchedPreset) {
    return matchedPreset.substation;
  }
  let nearest = REGIONAL_TEIAS_NODES[0];
  let bestDistKm = Infinity;
  for (const node of REGIONAL_TEIAS_NODES) {
    const dist = haversineDistanceKm(lat, lng, node.lat, node.lng);
    if (dist < bestDistKm) {
      bestDistKm = dist;
      nearest = node;
    }
  }
  if (bestDistKm <= 220) {
    return {
      name: `${nearest.name} (${nearest.province})`,
      remainingMWe: nearest.remainingMWe,
      voltageKv: nearest.voltageKv,
      status: nearest.status,
      noteTr: `Kuş uçuşu ~${bestDistKm} km mesafedeki ana TEİAŞ trafo merkezi referans alınmıştır — kesin bağlantı için resmi TEİAŞ/EDAŞ görüşü gereklidir.`,
      noteEn: `Referenced against nearest major TEIAS substation (~${bestDistKm} km direct) — formal utility grid connection opinion required.`,
    };
  }
  return {
    name: `Bölgesel TM (${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E)`,
    remainingMWe: 18.0,
    voltageKv: '154/34.5 kV',
    status: 'available',
    noteTr: 'Bölgesel trafo kapasite katmanı — ön bağlantı görüşü gerektirir.',
    noteEn: 'Regional substation capacity layer — requires formal grid connection inquiry.',
  };
}

function rescaleHistogramToHubHeight(
  hist100m: number[],
  speedScaleFactor: number,
  fallbackPdfBins: number[]
): number[] {
  if (!Array.isArray(hist100m) || hist100m.length !== 18) {
    return fallbackPdfBins;
  }
  const s = Number.isFinite(speedScaleFactor) && speedScaleFactor > 0 ? speedScaleFactor : 1;
  if (Math.abs(s - 1) <= 0.005) {
    return hist100m.map((v) => Number(Math.max(0, v).toFixed(2)));
  }
  const histSum = hist100m.reduce((acc, b) => acc + Math.max(0, b), 0);
  if (histSum <= 0) {
    return fallbackPdfBins;
  }
  const normHist = hist100m.map((b) => (Math.max(0, b) / histSum) * 100);
  const cum: number[] = [0];
  for (let j = 0; j < 17; j++) {
    cum.push(cum[j] + normHist[j]);
  }
  const tailMass = normHist[17];
  const evalCdf100 = (x: number): number => {
    if (x <= 0) return 0;
    if (x < 17) {
      const idx = Math.floor(x);
      const frac = x - idx;
      return cum[idx] + frac * (cum[idx + 1] - cum[idx]);
    }
    return cum[17] + tailMass * (1 - Math.exp(-(x - 17) / 2.5));
  };
  return Array.from({ length: 18 }, (_, i) => {
    const low100 = i / s;
    const pct = i === 17 ? 100 - evalCdf100(low100) : evalCdf100((i + 1) / s) - evalCdf100(low100);
    return Number(Math.max(0, pct).toFixed(2));
  });
}

function rescaleWindRoseToHubHeight(
  rose100m: WindRoseSector[],
  speedScaleFactor: number
): WindRoseSector[] {
  const s = Number.isFinite(speedScaleFactor) && speedScaleFactor > 0 ? speedScaleFactor : 1;
  if (Math.abs(s - 1) <= 0.005) {
    return rose100m;
  }
  return rose100m.map((sec) => {
    if (sec.totalPct <= 0) {
      return sec;
    }
    const c4 = Math.max(0, Math.min(sec.totalPct, sec.lt4));
    const c55 = Math.max(c4, Math.min(sec.totalPct, c4 + sec.b4_55));
    const c75 = Math.max(c55, Math.min(sec.totalPct, c55 + sec.b55_75));
    const tail = Math.max(0, sec.totalPct - c75);
    const evalSectorCdf100 = (x: number): number => {
      if (x <= 0) return 0;
      if (x <= 4) return (x / 4) * c4;
      if (x <= 5.5) return c4 + ((x - 4) / 1.5) * (c55 - c4);
      if (x <= 7.5) return c55 + ((x - 5.5) / 2.0) * (c75 - c55);
      return c75 + tail * (1 - Math.exp(-(x - 7.5) / 3.5));
    };
    const lt4Raw = evalSectorCdf100(4 / s);
    const le55Raw = evalSectorCdf100(5.5 / s);
    const le75Raw = evalSectorCdf100(7.5 / s);
    const lt4 = Number(Math.max(0, Math.min(sec.totalPct, lt4Raw)).toFixed(2));
    const b4_55 = Number(Math.max(0, Math.min(sec.totalPct - lt4, le55Raw - lt4Raw)).toFixed(2));
    const b55_75 = Number(
      Math.max(0, Math.min(sec.totalPct - lt4 - b4_55, le75Raw - le55Raw)).toFixed(2)
    );
    const gte75 = Number(Math.max(0, sec.totalPct - lt4 - b4_55 - b55_75).toFixed(2));
    return {
      dir: sec.dir,
      totalPct: sec.totalPct,
      lt4,
      b4_55,
      b55_75,
      gte75,
    };
  });
}

/**
 * Computes the complete engineering, hourly net-metering, hybrid, and financial analysis
 * from live ERA5 meteorological data (or calibrated fallback) + turbine + subscriber inputs.
 */
export function computeEngineeringAnalysis(params: {
  lat: number;
  lng: number;
  era5: Era5SiteData;
  turbine: TurbineCatalogItem;
  turbineCount: number;
  hubHeightM: number;
  subscriberProfileId: SubscriberProfileId;
  annualConsumptionMWh: number;
  zeroExportBessMode: boolean;
  manualIncentivePct?: number;
  matchedPreset?: AnalysisQuickPreset | null;
}): EngineeringAnalysisResult {
  const {
    lat,
    lng,
    era5,
    turbine,
    hubHeightM,
    subscriberProfileId,
    zeroExportBessMode,
    matchedPreset,
  } = params;

  const safeCount = Math.max(1, Math.min(100, Math.round(params.turbineCount)));
  const safeConsumptionMWh = Math.max(1, Math.min(500_000, params.annualConsumptionMWh));
  const profile =
    SUBSCRIBER_PROFILES.find((p) => p.id === subscriberProfileId) ?? SUBSCRIBER_PROFILES[0];

  // Topographic micro-siting GWA adjustment when 28km ERA5 grid smooths narrow mountain ridges
  const gwaFactor = matchedPreset ? matchedPreset.gwaFactor : 1.08;
  const deltaZM = matchedPreset ? matchedPreset.deltaZM : 35;

  let effective100mMs = era5.meanWind100m;
  if (era5.source === 'live_era5' && matchedPreset && matchedPreset.gwaFactor > 1.15) {
    // Apply micro-siting GWA ridge uplift bounded tightly around the site's verified ridge benchmark
    const uplifted = era5.meanWind100m * matchedPreset.gwaFactor;
    effective100mMs = Number(
      Math.max(matchedPreset.baselineWind100m * 0.96, Math.min(matchedPreset.baselineWind100m * 1.04, uplifted)).toFixed(2)
    );
  }

  const alpha = matchedPreset && era5.source === 'live_era5'
    ? Number(((era5.hellmannAlpha + matchedPreset.hellmannAlpha) / 2).toFixed(3))
    : era5.hellmannAlpha;
  const airDensity = era5.airDensity;

  const scaleToHub = (v100: number, targetHub: number) =>
    v100 * Math.pow(targetHub / 100, alpha);

  const windSpeedHubMs = Number(scaleToHub(effective100mMs, hubHeightM).toFixed(2));
  const speedScaleFactor = era5.meanWind100m > 0 ? windSpeedHubMs / era5.meanWind100m : 1;

  // On steep ridges where ERA5 grid smooths wind speeds, preserve realistic ridge Weibull shape k (~1.9)
  const weibullK =
    matchedPreset && matchedPreset.gwaFactor > 1.4 && era5.weibullK < 1.75
      ? matchedPreset.weibullK
      : era5.weibullK;
  const gamma1k = gammaFunction(1 + 1 / weibullK);
  const weibullA = Number((windSpeedHubMs / gamma1k).toFixed(2));
  // Expected wind power density W/m² from Weibull distribution: 0.5 * rho * A^3 * Gamma(1 + 3/k)
  const gamma3k = gammaFunction(1 + 3 / weibullK);
  const powerDensityWm2 = Math.round(0.5 * airDensity * Math.pow(weibullA, 3) * gamma3k);

  // Multi-turbine wake modeling (single turbine stays at exact 90.8% baseline)
  const wakeInfo = computeMultiTurbineWakeInfo(
    safeCount,
    turbine.rotorDiameterM,
    era5.dominantDirection
  );
  const dynamicLossChain: LossChainStep[] = ENGINEERING_LOSS_CHAIN.map((step) =>
    step.id === 'wake'
      ? {
          ...step,
          lossPct: wakeInfo.wakeLossPct,
          efficiencyPct: wakeInfo.arrayEfficiencyPct,
        }
      : step
  );
  const effectiveNetEfficiency = dynamicLossChain.reduce(
    (acc, s) => acc * (s.efficiencyPct / 100),
    1
  );

  // Midpoint Riemann integration of density-adjusted turbine power curve over [0, cutOutMs]
  const integrateExpectedSingleTurbineKW = (meanSpeedMs: number, step = 0.25): number => {
    if (!Number.isFinite(meanSpeedMs) || meanSpeedMs <= 0.15) return 0;
    const aLocal = meanSpeedMs / gamma1k;
    let expectedPowerKW = 0;
    for (let v = step * 0.5; v <= turbine.cutOutMs; v += step) {
      const pKW = evaluateTurbinePowerAtDensityKW(turbine, v, airDensity);
      if (pKW > 0) {
        expectedPowerKW += pKW * weibullPdf(v, weibullK, aLocal) * step;
      }
    }
    return expectedPowerKW;
  };

  const computeAepForHub = (targetHubM: number) => {
    const vHub = scaleToHub(effective100mMs, targetHubM);
    const expectedSingleKW = integrateExpectedSingleTurbineKW(vHub, 0.25);
    const grossMWh = (expectedSingleKW * safeCount * 8760) / 1000;
    const netMWh = grossMWh * effectiveNetEfficiency;
    const installedMW = turbine.ratedPowerMW * safeCount;
    const cfPct = installedMW > 0 ? (netMWh / (installedMW * 8760)) * 100 : 0;

    return {
      hubHeightM: targetHubM,
      windSpeedMs: Number(vHub.toFixed(2)),
      grossAepMWh: Number(grossMWh.toFixed(1)),
      netAepMWh: Number(netMWh.toFixed(1)),
      capacityFactorPct: Number(Math.min(100, Math.max(0, cfPct)).toFixed(1)),
    };
  };

  const selectedHubCalc = computeAepForHub(hubHeightM);
  const hubComparison: HubHeightComparisonRow[] = turbine.hubHeightsM.map((h) => {
    const calc = computeAepForHub(h);
    return {
      hubHeightM: h,
      windSpeedMs: calc.windSpeedMs,
      netAepMWh: Math.round(calc.netAepMWh),
      capacityFactorPct: calc.capacityFactorPct,
      isSelected: h === hubHeightM,
    };
  });

  const installedCapacityKW = Number((turbine.ratedPowerKW * safeCount).toFixed(1));
  const installedCapacityMW = Number((turbine.ratedPowerMW * safeCount).toFixed(4));
  const tipHeightM = Math.round(hubHeightM + turbine.rotorDiameterM / 2);

  // 12-Month wind speed & net energy distribution weighted by actual calendar month hours
  const monthlyWindMs = era5.monthlyWind100m.map((v) => Number((v * speedScaleFactor).toFixed(2)));
  const monthlyRawEnergyWeights = monthlyWindMs.map((v, monthIdx) => {
    const kw = integrateExpectedSingleTurbineKW(v, 0.5);
    return Math.max(0.01, kw * MONTH_HOURS[monthIdx]);
  });
  const monthlyNetMWh = allocateIntegersByWeight(monthlyRawEnergyWeights, selectedHubCalc.netAepMWh);

  // 24-hour RES expected net generation profile (kW), normalized so 365-day energy matches netAepMWh
  const rawHourlyResKW = era5.hourlyWind24.map(
    (v) => integrateExpectedSingleTurbineKW(v * speedScaleFactor, 0.5) * safeCount * effectiveNetEfficiency
  );
  const rawHourlyResSum = rawHourlyResKW.reduce((a, b) => a + b, 0);
  const targetDailyResKWh = (selectedHubCalc.netAepMWh * 1000) / 365;
  const hourlyResScale = rawHourlyResSum > 0 ? targetDailyResKWh / rawHourlyResSum : 0;
  const hourlyResExactKW = rawHourlyResKW.map((kw) =>
    Math.min(installedCapacityKW, Math.max(0, kw * hourlyResScale))
  );
  const hourlyResKW = hourlyResExactKW.map((kw) => Math.round(kw));

  // Equivalent tilted solar PV plant matching installed turbine MW (~1.14 POA tilt gain × 0.79 PR = 0.90)
  const hourlyGesExactKW = era5.hourlySolarWm2.map((rad) => {
    const kw = (Math.max(0, rad) / 1000) * installedCapacityKW * 0.9;
    return Math.min(installedCapacityKW * 0.88, kw);
  });
  const hourlyGesKW = hourlyGesExactKW.map((kw) => Math.round(kw));
  const dailyGesKWh = hourlyGesExactKW.reduce((a, b) => a + b, 0);
  const gesAnnualMWh =
    dailyGesKWh > 0
      ? Math.round((dailyGesKWh * 365) / 1000)
      : Math.round(installedCapacityMW * 1450);

  // Weibull bins (1..18 m/s representing [0,1), [1,2), ..., [17,∞)) rescaled cleanly to hub height
  const pdfBins = Array.from({ length: 18 }, (_, i) =>
    Number(weibullBinProbabilityPct(i, i === 17 ? null : i + 1, weibullK, weibullA).toFixed(2))
  );
  const observedHubBins = rescaleHistogramToHubHeight(
    era5.windSpeedHistogramPct,
    speedScaleFactor,
    pdfBins
  );
  const weibullBins = Array.from({ length: 18 }, (_, i) => ({
    speedMs: i + 1,
    observedPct: observedHubBins[i] ?? pdfBins[i],
    pdfPct: pdfBins[i],
  }));
  const hubWindRose16 = rescaleWindRoseToHubHeight(era5.windRose16, speedScaleFactor);

  // Power curve points from 0 to cutOutMs at site air density
  const powerCurvePoints: Array<{ speedMs: number; powerKW: number }> = [];
  for (let s = 0; s <= Math.ceil(turbine.cutOutMs); s += 0.5) {
    powerCurvePoints.push({
      speedMs: s,
      powerKW: Number((evaluateTurbinePowerAtDensityKW(turbine, s, airDensity) * safeCount).toFixed(1)),
    });
  }

  // Tab 2: 1 Mayıs 2026 EPDK Hourly vs Monthly Net-Metering, 2x Limit & 5.1.ç Zero-Export Simulation
  const loadWeightSum = profile.hourlyLoadWeights.reduce((a, b) => a + b, 0) || 1;
  const avgLoadKW = (safeConsumptionMWh * 1000) / 8760;
  const hourlyLoadKW = profile.hourlyLoadWeights.map((w) => (avgLoadKW * 24 * w) / loadWeightSum);
  const twoXLimitMWh = Math.round(safeConsumptionMWh * 2);
  const withinTwoXLimit = selectedHubCalc.netAepMWh <= twoXLimitMWh;
  const bessCapacityKWh = installedCapacityKW * 0.5; // 0.5 MWh per MW installed

  const computeHourlyMatch = (
    genProfileKW: number[],
    bessShiftFraction: number,
    annualGenMWh: number,
    zeroExport: boolean
  ) => {
    const totalGen = genProfileKW.reduce((a, b) => a + b, 0);
    if (totalGen <= 0 || annualGenMWh <= 0) {
      return { selfPct: 0, lossPct: 0, retentionFactor: 1 };
    }
    let matched = 0;
    let surplus = 0;
    let deficit = 0;
    for (let h = 0; h < 24; h++) {
      const g = genProfileKW[h] ?? 0;
      const l = hourlyLoadKW[h] ?? 0;
      matched += Math.min(g, l);
      if (g > l) surplus += g - l;
      if (l > g) deficit += l - g;
    }
    const maxDailyBessDeliveredKWh = bessShiftFraction > 0 ? bessCapacityKWh * 1.15 * 0.88 : 0;
    const shifted =
      bessShiftFraction > 0
        ? Math.min(surplus * bessShiftFraction * 0.88, deficit, maxDailyBessDeliveredKWh)
        : 0;
    const totalSelf = Math.min(totalGen, matched + shifted);
    const selfRatio = Math.max(0, Math.min(1, totalSelf / totalGen));
    const selfPct = Number(Math.min(99.5, selfRatio * 100).toFixed(1));

    const selfMWh = Math.min(safeConsumptionMWh, annualGenMWh * selfRatio);
    // 5.1.ç zero-export curtails all grid export ($0); 5.1.h remunerates surplus up to 2x annual consumption
    // at (1 - 0.353) of retail offset and treats excess above 2x limit as unpaid YEKDEM contribution ($0).
    const paidExportMWh = zeroExport
      ? 0
      : Math.max(0, Math.min(annualGenMWh, twoXLimitMWh) - selfMWh);
    const effectiveValueMWh = selfMWh + paidExportMWh * (1 - 0.353);
    const retentionFactor = Math.max(0, Math.min(1, effectiveValueMWh / annualGenMWh));
    const lossPct = Number(((retentionFactor - 1) * 100).toFixed(1));
    return { selfPct, lossPct, retentionFactor };
  };

  const resMatch = computeHourlyMatch(
    hourlyResExactKW,
    zeroExportBessMode ? 0.55 : 0,
    selectedHubCalc.netAepMWh,
    zeroExportBessMode
  );
  const gesMatch = computeHourlyMatch(
    hourlyGesExactKW,
    0,
    gesAnnualMWh,
    zeroExportBessMode
  );
  const hybridHourlyExactKW = hourlyResExactKW.map((w, i) => w * 0.65 + hourlyGesExactKW[i] * 0.55);
  const hybridAnnualMWh = Math.round(selectedHubCalc.netAepMWh * 0.65 + gesAnnualMWh * 0.55);
  const hybridMatch = computeHourlyMatch(
    hybridHourlyExactKW,
    0,
    hybridAnnualMWh,
    zeroExportBessMode
  );
  const hybridBessMatch = computeHourlyMatch(
    hybridHourlyExactKW,
    0.72,
    hybridAnnualMWh,
    zeroExportBessMode
  );

  const substation = resolveNearestSubstation(lat, lng, matchedPreset);
  const sitingScreening = evaluateGridProximityAndSiting({
    lat,
    lng,
    elevationM: era5.elevationM,
    tipHeightM,
    windSpeedHubMs,
    substation,
  });

  // Financial engine (Tab 3) — Unified bankable payback, NPV & bisection IRR model
  const scaleDiscount = Math.max(0.92, 1 - (safeCount - 1) * 0.01);
  const capexUsd = Math.round(installedCapacityMW * turbine.capexPerMWUsd * scaleDiscount);
  // BESS sizing: 0.5 MWh per MW @ $280/kWh when 5.1.ç zero-export mode enabled
  const bessCapexUsd = zeroExportBessMode ? Math.round(installedCapacityKW * 0.5 * 280) : 0;
  const totalCapexUsd = capexUsd + bessCapexUsd;

  const effectiveTariff = profile.tariffUsdPerKwh;
  const annualGrossSavingsUsd = Math.round(
    selectedHubCalc.netAepMWh * 1000 * effectiveTariff * resMatch.retentionFactor
  );
  const annualOpexUsd = Math.round(totalCapexUsd * DEFAULT_OPEX_RATE);

  // Manual percentage-only investment incentive (no automatic IPARD / tax grant; defaults to 0%)
  const manualIncentivePct = clampManualIncentivePct(params.manualIncentivePct ?? 0);
  const ipardEligible = false;
  const ipardGrantCapEur = 0;

  const basePaybackModel = calculatePaybackModel({
    grossCapexUsd: totalCapexUsd,
    year1GrossRevenueUsd: annualGrossSavingsUsd,
    year1OpexUsd: annualOpexUsd,
    incentivePct: 0,
  });

  const effectivePaybackModel =
    manualIncentivePct > 0
      ? calculatePaybackModel({
          grossCapexUsd: totalCapexUsd,
          year1GrossRevenueUsd: annualGrossSavingsUsd,
          year1OpexUsd: annualOpexUsd,
          incentivePct: manualIncentivePct,
        })
      : basePaybackModel;

  const annualNetCashflowUsd = basePaybackModel.year1NetCashflowUsd;
  const paybackYears = basePaybackModel.paybackYears;
  const ipardEstimatedGrantUsd = effectivePaybackModel.grantUsd;
  const effectiveCapexAfterIncentiveUsd = effectivePaybackModel.effectiveCapexUsd;
  const paybackAfterIncentiveYears = effectivePaybackModel.paybackYears;
  const cashflow20Yr = effectivePaybackModel.cashflow20Yr;
  const npv20YrUsd = effectivePaybackModel.npvUsd;
  const irrPct = effectivePaybackModel.irrPct;

  // CO2 & SKDM (CBAM)
  const co2OffsetTonsPerYear = Math.round(selectedHubCalc.netAepMWh * CO2_TONS_PER_MWH);
  const skdmAnnualBenefitEur = Math.round(co2OffsetTonsPerYear * CBAM_EUR_PER_TON_CO2);
  const skdmAnnualBenefitUsd = Math.round(skdmAnnualBenefitEur / FX_RATES_FROM_USD.EUR);

  // Hybrid Comparison Matrix (Tab 2) — all options evaluated on the exact same payback engine
  const gesCapexUsd = Math.round(installedCapacityMW * 740_000);
  const gesGrossRev = Math.round(gesAnnualMWh * 1000 * effectiveTariff * gesMatch.retentionFactor);
  const gesPaybackModel = calculatePaybackModel({
    grossCapexUsd: gesCapexUsd,
    year1GrossRevenueUsd: gesGrossRev,
    year1OpexUsd: Math.round(gesCapexUsd * 0.018),
    incentivePct: manualIncentivePct,
  });

  const hybridCapexUsd = Math.round(capexUsd * 0.65 + gesCapexUsd * 0.55);
  const hybridGrossRev = Math.round(
    hybridAnnualMWh * 1000 * effectiveTariff * hybridMatch.retentionFactor
  );
  const hybridPaybackModel = calculatePaybackModel({
    grossCapexUsd: hybridCapexUsd,
    year1GrossRevenueUsd: hybridGrossRev,
    year1OpexUsd: Math.round(hybridCapexUsd * 0.022),
    incentivePct: manualIncentivePct,
  });

  const hybridBessCapexUsd = hybridCapexUsd + Math.round(installedCapacityKW * 0.5 * 280);
  const hybridBessGrossRev = Math.round(
    hybridAnnualMWh * 1000 * effectiveTariff * hybridBessMatch.retentionFactor
  );
  const hybridBessPaybackModel = calculatePaybackModel({
    grossCapexUsd: hybridBessCapexUsd,
    year1GrossRevenueUsd: hybridBessGrossRev,
    year1OpexUsd: Math.round(hybridBessCapexUsd * 0.024),
    incentivePct: manualIncentivePct,
  });

  const hybridMatrix: HybridComparisonRow[] = [
    {
      id: 'res',
      labelTr: 'Rüzgar (RES)',
      labelEn: 'Wind (RES)',
      installedMW: installedCapacityMW,
      annualGenMWh: Math.round(selectedHubCalc.netAepMWh),
      hourlySelfConsumptionPct: resMatch.selfPct,
      hourlyNetMeteringLossPct: resMatch.lossPct,
      capexUsd: effectiveCapexAfterIncentiveUsd,
      paybackYears: paybackAfterIncentiveYears,
    },
    {
      id: 'ges',
      labelTr: 'Eşdeğer Güneş (GES)',
      labelEn: 'Equivalent Solar (PV)',
      installedMW: installedCapacityMW,
      annualGenMWh: gesAnnualMWh,
      hourlySelfConsumptionPct: gesMatch.selfPct,
      hourlyNetMeteringLossPct: gesMatch.lossPct,
      capexUsd: gesPaybackModel.effectiveCapexUsd,
      paybackYears: gesPaybackModel.paybackYears,
    },
    {
      id: 'hybrid',
      labelTr: 'Hibrit (RES + GES)',
      labelEn: 'Hybrid (Wind + PV)',
      installedMW: Number((installedCapacityMW * 1.2).toFixed(4)),
      annualGenMWh: hybridAnnualMWh,
      hourlySelfConsumptionPct: hybridMatch.selfPct,
      hourlyNetMeteringLossPct: hybridMatch.lossPct,
      capexUsd: hybridPaybackModel.effectiveCapexUsd,
      paybackYears: hybridPaybackModel.paybackYears,
    },
    {
      id: 'hybrid_bess',
      labelTr: 'Hibrit + Batarya (BESS)',
      labelEn: 'Hybrid + Battery (BESS)',
      installedMW: Number((installedCapacityMW * 1.2).toFixed(4)),
      annualGenMWh: hybridAnnualMWh,
      hourlySelfConsumptionPct: hybridBessMatch.selfPct,
      hourlyNetMeteringLossPct: hybridBessMatch.lossPct,
      capexUsd: hybridBessPaybackModel.effectiveCapexUsd,
      paybackYears: hybridBessPaybackModel.paybackYears,
    },
  ];

  return {
    windSpeedHubMs,
    powerDensityWm2,
    weibullK,
    weibullA,
    hellmannAlpha: alpha,
    airDensityKgM3: airDensity,
    dominantDirection: era5.dominantDirection,
    elevationM: era5.elevationM,
    gwaFactor,
    deltaZM,
    installedCapacityMW,
    installedCapacityKW,
    hubHeightM,
    tipHeightM,
    rotorDiameterM: turbine.rotorDiameterM,
    grossAepMWh: selectedHubCalc.grossAepMWh,
    netAepMWh: selectedHubCalc.netAepMWh,
    netAepGWh: Number((selectedHubCalc.netAepMWh / 1000).toFixed(2)),
    capacityFactorPct: selectedHubCalc.capacityFactorPct,
    netSystemEfficiencyPct: Number((effectiveNetEfficiency * 100).toFixed(1)),
    lossChain: dynamicLossChain,
    hubComparison,
    monthlyWindMs,
    monthlyNetMWh,
    hourlyResKW,
    hourlyGesKW,
    weibullBins,
    windRose16: hubWindRose16,
    powerCurvePoints,
    annualConsumptionMWh: safeConsumptionMWh,
    twoXLimitMWh,
    withinTwoXLimit,
    resHourlyLossPct: resMatch.lossPct,
    resHourlySelfConsumptionPct: resMatch.selfPct,
    gesHourlyLossPct: gesMatch.lossPct,
    gesHourlySelfConsumptionPct: gesMatch.selfPct,
    hybridBessHourlyLossPct: hybridBessMatch.lossPct,
    hybridBessSelfConsumptionPct: hybridBessMatch.selfPct,
    zeroExportBessMode,
    substation,
    hybridMatrix,
    capexUsd,
    bessCapexUsd,
    totalCapexUsd,
    annualGrossSavingsUsd,
    annualOpexUsd,
    annualNetCashflowUsd,
    paybackYears,
    npv20YrUsd,
    irrPct,
    co2OffsetTonsPerYear,
    skdmAnnualBenefitEur,
    skdmAnnualBenefitUsd,
    manualIncentivePct,
    ipardEligible,
    ipardGrantCapEur,
    ipardEstimatedGrantUsd,
    effectiveCapexAfterIncentiveUsd,
    paybackAfterIncentiveYears,
    cashflow20Yr,
    wakeInfo,
    sitingScreening,
  };
}

// ============================================================================
// Backward-compatible helpers used by HomePage / SampleAnalysisCard & tests
// ============================================================================

export function estimateWindSpeedFromCoords(lat: number, lng: number): {
  windSpeed80m: number;
  elevationM: number;
} {
  let weightedWind = 0;
  let weightedElev = 0;
  let totalWeight = 0;

  for (const site of PRESET_WIND_SITES) {
    const dLat = lat - site.lat;
    const dLng = lng - site.lng;
    const distSq = dLat * dLat + dLng * dLng;
    if (distSq < 0.0004) {
      return {
        windSpeed80m: site.baseWindSpeed80m,
        elevationM: site.elevationM,
      };
    }
    const weight = 1 / Math.pow(distSq + 0.18, 1.35);
    weightedWind += site.baseWindSpeed80m * weight;
    weightedElev += site.elevationM * weight;
    totalWeight += weight;
  }

  const baselineWeight = 0.22;
  const rawWind = (weightedWind + 6.1 * baselineWeight) / (totalWeight + baselineWeight);
  const rawElev = (weightedElev + 550 * baselineWeight) / (totalWeight + baselineWeight);

  return {
    windSpeed80m: Number(Math.max(4.6, Math.min(9.6, rawWind)).toFixed(2)),
    elevationM: Math.round(Math.max(20, Math.min(2200, rawElev))),
  };
}

export function calculateWindFeasibility(input: WindAnalysisInput): WindAnalysisResult {
  const safePowerMW = Math.max(0.01, Math.min(15, input.turbinePowerMW));
  const safeCount = Math.max(1, Math.min(100, Math.round(input.turbineCount)));
  const safeHubHeight = Math.max(12, Math.min(170, input.hubHeightM));
  const safeTariff = Math.max(0.02, Math.min(0.4, input.tariffUsdPerKwh));

  const geoEstimate = estimateWindSpeedFromCoords(input.lat, input.lng);
  const base80m =
    typeof input.baseWindSpeed80mOverride === 'number'
      ? input.baseWindSpeed80mOverride
      : geoEstimate.windSpeed80m;
  const elevationM =
    typeof input.elevationM === 'number' ? input.elevationM : geoEstimate.elevationM;

  const terrainCfg = TERRAIN_CONFIG[input.terrain];

  const windSpeedHubMs = Number(
    (base80m * Math.pow(safeHubHeight / 80, terrainCfg.shearAlpha)).toFixed(2)
  );

  const airDensityFactor = Math.exp(-elevationM / 8500);
  const rawCf = 0.56 / (1 + Math.exp(-0.78 * (windSpeedHubMs - 7.1)));
  const netCf = Math.max(0.14, Math.min(0.52, rawCf * terrainCfg.lossFactor * Math.pow(airDensityFactor, 0.35)));
  const capacityFactorPct = Number((netCf * 100).toFixed(1));

  const installedCapacityMW = Number((safePowerMW * safeCount).toFixed(4));
  const annualEnergyMWh = Math.round(installedCapacityMW * 8760 * netCf);
  const annualEnergyGWh = Number((annualEnergyMWh / 1000).toFixed(2));

  const capexPerMW = input.capexPerMWUsd ?? 1_190_000;
  const scaleFactor = Math.max(0.92, 1 - (safeCount - 1) * 0.01);
  const capexUsd = Math.round(installedCapacityMW * capexPerMW * scaleFactor);

  const annualGrossRevenueUsd = Math.round(annualEnergyMWh * 1000 * safeTariff);
  const annualOpexUsd = Math.round(capexUsd * DEFAULT_OPEX_RATE);
  const paybackModel = calculatePaybackModel({
    grossCapexUsd: capexUsd,
    year1GrossRevenueUsd: annualGrossRevenueUsd,
    year1OpexUsd: annualOpexUsd,
  });
  const annualNetCashflowUsd = paybackModel.year1NetCashflowUsd;
  const paybackYears = paybackModel.paybackYears;

  const co2OffsetTonsPerYear = Math.round(annualEnergyMWh * CO2_TONS_PER_MWH);

  const suitabilityGrade: 'A' | 'B' | 'C' =
    capacityFactorPct >= 35 ? 'A' : capacityFactorPct >= 26 ? 'B' : 'C';

  const seasonalWeights = [1.14, 1.12, 1.06, 0.92, 0.85, 0.94, 1.08, 1.09, 0.95, 0.88, 0.93, 1.04];
  const monthlyHourWeights = seasonalWeights.map((w, idx) => w * MONTH_HOURS[idx]);
  const monthlyDistributionMWh = allocateIntegersByWeight(monthlyHourWeights, annualEnergyMWh);

  return {
    installedCapacityMW,
    windSpeedHubMs,
    capacityFactorPct,
    annualEnergyMWh,
    annualEnergyGWh,
    capexUsd,
    annualGrossRevenueUsd,
    annualOpexUsd,
    annualNetCashflowUsd,
    paybackYears,
    co2OffsetTonsPerYear,
    suitabilityGrade,
    monthlyDistributionMWh,
  };
}

export function convertUsdToCurrency(amountUsd: number, currency: CurrencyCode): number {
  return amountUsd * FX_RATES_FROM_USD[currency];
}

export function formatCurrencyAmount(
  amountUsd: number,
  currency: CurrencyCode,
  compact = false
): string {
  const converted = convertUsdToCurrency(amountUsd, currency);
  const meta = CURRENCY_META[currency];

  if (compact) {
    const abs = Math.abs(converted);
    const sign = converted < 0 ? '-' : '';
    if (abs >= 1_000_000_000) {
      return `${sign}${meta.symbol}${(abs / 1_000_000_000).toFixed(2)}B`;
    }
    if (abs >= 1_000_000) {
      return `${sign}${meta.symbol}${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}${meta.symbol}${(abs / 1_000).toFixed(0)}K`;
    }
  }

  return `${meta.symbol}${Math.round(converted).toLocaleString(meta.locale)}`;
}

export function formatTariffPerKwh(tariffUsd: number, currency: CurrencyCode): string {
  const converted = convertUsdToCurrency(tariffUsd, currency);
  const meta = CURRENCY_META[currency];
  return `${meta.symbol}${converted.toFixed(currency === 'TRY' ? 2 : 3)}`;
}

export function validateCoordinates(
  latStr: string,
  lngStr: string
): { valid: true; lat: number; lng: number } | { valid: false; reason: 'empty' | 'range' } {
  if (!latStr.trim() || !lngStr.trim()) {
    return { valid: false, reason: 'empty' };
  }
  const lat = Number(latStr.replace(',', '.'));
  const lng = Number(lngStr.replace(',', '.'));
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85 || lat > 85 || lng < -180 || lng > 180) {
    return { valid: false, reason: 'range' };
  }
  return { valid: true, lat, lng };
}

export function findDefaultTurbine(): TurbineCatalogItem {
  return TURBINE_CATALOG.find((t) => t.id === DEFAULT_TURBINE_ID) ?? TURBINE_CATALOG[3];
}
