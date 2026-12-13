import type { SubscriberProfileId } from './analysisConfig';
import type { CustomTurbineConfig } from './customTurbine';
import type { EngineeringAnalysisResult, Era5SiteData } from './windPhysics';

export const SAVED_ANALYSES_STORAGE_KEY = 'aerovise_saved_analyses_v1';
export const MAX_SAVED_ANALYSES = 15;
export const MAX_COMPARISON_ITEMS = 4;

export interface SavedAnalysisRecord {
  id: string;
  createdAt: string;
  siteTitle: string;
  lat: number;
  lng: number;
  turbineId: string;
  turbineName: string;
  turbineCount: number;
  hubHeightM: number;
  subscriberProfileId: SubscriberProfileId;
  annualConsumptionMWh: number;
  zeroExportBessMode: boolean;
  manualIncentivePct?: number;
  era5Source: Era5SiteData['source'];
  era5?: Era5SiteData;
  customTurbine?: CustomTurbineConfig;
  result: EngineeringAnalysisResult;
}

export interface ComparisonWinners {
  bestWindId: string | null;
  bestAepId: string | null;
  bestCfId: string | null;
  bestPaybackId: string | null;
  bestNpvId: string | null;
  bestSelfConsumptionId: string | null;
}

export function createSavedAnalysisRecord(input: {
  siteTitle: string;
  lat: number;
  lng: number;
  turbineId: string;
  turbineName: string;
  turbineCount: number;
  hubHeightM: number;
  subscriberProfileId: SubscriberProfileId;
  annualConsumptionMWh: number;
  zeroExportBessMode: boolean;
  manualIncentivePct?: number;
  era5Source: Era5SiteData['source'];
  era5?: Era5SiteData;
  customTurbine?: CustomTurbineConfig;
  result: EngineeringAnalysisResult;
  now?: Date;
}): SavedAnalysisRecord {
  const now = input.now ?? new Date();
  const id = `av-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    createdAt: now.toISOString(),
    siteTitle: input.siteTitle,
    lat: Number(input.lat.toFixed(4)),
    lng: Number(input.lng.toFixed(4)),
    turbineId: input.turbineId,
    turbineName: input.turbineName,
    turbineCount: input.turbineCount,
    hubHeightM: input.hubHeightM,
    subscriberProfileId: input.subscriberProfileId,
    annualConsumptionMWh: input.annualConsumptionMWh,
    zeroExportBessMode: input.zeroExportBessMode,
    manualIncentivePct: input.manualIncentivePct ?? input.result.manualIncentivePct ?? 0,
    era5Source: input.era5Source,
    ...(input.era5 ? { era5: input.era5 } : {}),
    ...(input.customTurbine ? { customTurbine: input.customTurbine } : {}),
    result: input.result,
  };
}

/**
 * Prepends a new analysis record and caps total history to MAX_SAVED_ANALYSES.
 */
export function prependSavedAnalysis(
  existing: SavedAnalysisRecord[],
  record: SavedAnalysisRecord,
  limit = MAX_SAVED_ANALYSES
): SavedAnalysisRecord[] {
  const filtered = existing.filter((item) => item.id !== record.id);
  return [record, ...filtered].slice(0, limit);
}

/**
 * Updates an existing saved analysis in-place (e.g. if user toggles hub height,
 * turbine, or zero-export BESS while reviewing that analysis's results).
 */
export function updateSavedAnalysisRecord(
  existing: SavedAnalysisRecord[],
  id: string,
  updater: (record: SavedAnalysisRecord) => SavedAnalysisRecord
): SavedAnalysisRecord[] {
  return existing.map((item) => (item.id === id ? updater(item) : item));
}

export function removeSavedAnalysis(
  existing: SavedAnalysisRecord[],
  id: string
): SavedAnalysisRecord[] {
  return existing.filter((item) => item.id !== id);
}

/**
 * Safely parses stored JSON into validated SavedAnalysisRecord[].
 */
export function parseSavedAnalysesJson(raw: string | null): SavedAnalysisRecord[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedAnalysisRecord =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.siteTitle === 'string' &&
        typeof item.lat === 'number' &&
        typeof item.lng === 'number' &&
        Boolean(item.result) &&
        typeof item.result.netAepMWh === 'number'
    );
  } catch {
    return [];
  }
}

export function loadSavedAnalysesFromStorage(): SavedAnalysisRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    return parseSavedAnalysesJson(window.localStorage.getItem(SAVED_ANALYSES_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function persistSavedAnalysesToStorage(records: SavedAnalysisRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_ANALYSES_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

/**
 * Toggles an analysis ID in the comparison selection while enforcing MAX_COMPARISON_ITEMS.
 */
export function toggleComparisonSelection(
  selectedIds: string[],
  targetId: string,
  maxItems = MAX_COMPARISON_ITEMS
): string[] {
  if (selectedIds.includes(targetId)) {
    return selectedIds.filter((id) => id !== targetId);
  }
  if (selectedIds.length >= maxItems) {
    return [...selectedIds.slice(0, maxItems - 1), targetId];
  }
  return [...selectedIds, targetId];
}

/**
 * Picks up to `count` default comparison IDs, prioritizing the active analysis first.
 */
export function pickDefaultComparisonIds(
  records: SavedAnalysisRecord[],
  activeId: string | null,
  count = 2
): string[] {
  if (records.length === 0) return [];
  const ordered = activeId
    ? [
        ...records.filter((r) => r.id === activeId),
        ...records.filter((r) => r.id !== activeId),
      ]
    : records;
  return ordered.slice(0, Math.min(count, ordered.length)).map((r) => r.id);
}

/**
 * Computes best-in-class winner IDs across compared engineering analyses.
 */
export function computeComparisonWinners(records: SavedAnalysisRecord[]): ComparisonWinners {
  if (records.length < 2) {
    return {
      bestWindId: null,
      bestAepId: null,
      bestCfId: null,
      bestPaybackId: null,
      bestNpvId: null,
      bestSelfConsumptionId: null,
    };
  }

  const getEffectivePayback = (r: SavedAnalysisRecord): number | null => {
    const inc = r.result.manualIncentivePct ?? r.manualIncentivePct ?? 0;
    const raw = inc > 0 ? r.result.paybackAfterIncentiveYears : r.result.paybackYears;
    return raw !== null && Number.isFinite(raw) && raw >= 0 && raw <= 30 ? raw : null;
  };

  let bestWind = records[0];
  let bestAep = records[0];
  let bestCf = records[0];
  let bestNpv = records[0];
  let bestSelf = records[0];
  let bestPayback: SavedAnalysisRecord | null = null;
  let bestPaybackVal: number | null = null;

  for (const r of records) {
    if (r.result.windSpeedHubMs > bestWind.result.windSpeedHubMs) bestWind = r;
    if (r.result.netAepMWh > bestAep.result.netAepMWh) bestAep = r;
    if (r.result.capacityFactorPct > bestCf.result.capacityFactorPct) bestCf = r;
    if (r.result.npv20YrUsd > bestNpv.result.npv20YrUsd) bestNpv = r;
    if (r.result.resHourlySelfConsumptionPct > bestSelf.result.resHourlySelfConsumptionPct) {
      bestSelf = r;
    }
    const effPayback = getEffectivePayback(r);
    if (effPayback !== null && (bestPaybackVal === null || effPayback < bestPaybackVal)) {
      bestPayback = r;
      bestPaybackVal = effPayback;
    }
  }

  return {
    bestWindId: bestWind.id,
    bestAepId: bestAep.id,
    bestCfId: bestCf.id,
    bestPaybackId: bestPayback ? bestPayback.id : null,
    bestNpvId: bestNpv.id,
    bestSelfConsumptionId: bestSelf.id,
  };
}
