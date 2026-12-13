import {
  DEFAULT_TURBINE_ID,
  resolveTurbineCatalogItem,
  SUBSCRIBER_PROFILES,
  type SubscriberProfileId,
} from './analysisConfig';
import {
  clampHubHeightM,
  clampTurbineCount,
  GENERATOR_MOTOR_CATALOG,
  type CustomTurbineConfig,
  type GeneratorMotorTypeId,
} from './customTurbine';
import type { LatLngPoint } from './parcelGeometry';

export type ResultsViewMode = 'lite' | 'pro';

export interface TapuMetadataPayload {
  fileName?: string;
  province?: string;
  district?: string;
  neighborhood?: string;
  islandNo?: string;
  parcelNo?: string;
  areaM2?: string;
  landType?: string;
}

export interface AnalysisSettingsPayload {
  siteTitle: string;
  lat: number;
  lng: number;
  turbineId: string;
  turbineCount: number;
  hubHeightM: number;
  subscriberProfileId: SubscriberProfileId;
  annualConsumptionMWh: number;
  zeroExportBessMode: boolean;
  manualIncentivePct?: number;
  viewMode?: ResultsViewMode;
  customTurbine?: CustomTurbineConfig;
  parcelPolygon?: LatLngPoint[];
  tapuInfo?: TapuMetadataPayload;
}

export interface AnalysisSettingsJsonFile {
  schemaVersion: 1;
  app: 'AeroVise';
  exportedAt: string;
  settings: AnalysisSettingsPayload;
}

export type ParseSettingsResult =
  | { ok: true; settings: AnalysisSettingsPayload }
  | { ok: false; errorCode: 'invalid_json' | 'invalid_coords' | 'invalid_turbine' | 'invalid_values' };

export function serializeAnalysisSettingsJson(
  settings: AnalysisSettingsPayload,
  now = new Date()
): string {
  const payload: AnalysisSettingsJsonFile = {
    schemaVersion: 1,
    app: 'AeroVise',
    exportedAt: now.toISOString(),
    settings: {
      siteTitle:
        settings.siteTitle.trim() ||
        `Seçili Konum (${settings.lat.toFixed(3)}°N, ${settings.lng.toFixed(3)}°E)`,
      lat: Number(settings.lat.toFixed(4)),
      lng: Number(settings.lng.toFixed(4)),
      turbineId: settings.turbineId,
      turbineCount: clampTurbineCount(settings.turbineCount),
      hubHeightM: clampHubHeightM(settings.hubHeightM),
      subscriberProfileId: settings.subscriberProfileId,
      annualConsumptionMWh: Math.max(
        1,
        Math.min(500_000, Math.round(settings.annualConsumptionMWh))
      ),
      zeroExportBessMode: Boolean(settings.zeroExportBessMode),
      manualIncentivePct: Math.max(
        0,
        Math.min(100, Number.isFinite(settings.manualIncentivePct) ? Number(settings.manualIncentivePct) : 0)
      ),
      viewMode: settings.viewMode === 'lite' ? 'lite' : 'pro',
      ...(settings.customTurbine ? { customTurbine: settings.customTurbine } : {}),
      ...(settings.parcelPolygon && settings.parcelPolygon.length >= 3
        ? { parcelPolygon: settings.parcelPolygon }
        : {}),
      ...(settings.tapuInfo ? { tapuInfo: settings.tapuInfo } : {}),
    },
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Parses and validates an uploaded AeroVise JSON settings file.
 * Supports both wrapped `{ schemaVersion, settings: { ... } }` and flat `{ lat, lng, ... }` formats.
 */
export function parseAnalysisSettingsJson(raw: string): ParseSettingsResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, errorCode: 'invalid_json' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, errorCode: 'invalid_json' };
  }

  const root = parsed as Record<string, unknown>;
  const source =
    root.settings && typeof root.settings === 'object' && !Array.isArray(root.settings)
      ? (root.settings as Record<string, unknown>)
      : root;

  const lat = Number(source.lat);
  const lng = Number(source.lng);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -85 ||
    lat > 85 ||
    lng < -180 ||
    lng > 180
  ) {
    return { ok: false, errorCode: 'invalid_coords' };
  }

  const requestedTurbineId =
    typeof source.turbineId === 'string' ? source.turbineId : DEFAULT_TURBINE_ID;
  const isCustomTurbine = requestedTurbineId === 'custom-turbine';
  const turbine = resolveTurbineCatalogItem(requestedTurbineId);
  if (!turbine && !isCustomTurbine) {
    return { ok: false, errorCode: 'invalid_turbine' };
  }

  const rawCount = source.turbineCount === undefined ? 1 : Number(source.turbineCount);
  const rawConsumption =
    source.annualConsumptionMWh === undefined ? 3200 : Number(source.annualConsumptionMWh);
  if (
    !Number.isFinite(rawCount) ||
    rawCount < 1 ||
    rawCount > 100 ||
    !Number.isFinite(rawConsumption) ||
    rawConsumption < 1 ||
    rawConsumption > 500_000
  ) {
    return { ok: false, errorCode: 'invalid_values' };
  }

  const defaultHub = turbine ? turbine.defaultHubHeightM : 100;
  const rawHub = source.hubHeightM === undefined ? defaultHub : Number(source.hubHeightM);
  const hubHeightM =
    Number.isFinite(rawHub) && rawHub >= 10 && rawHub <= 220
      ? Math.round(rawHub)
      : defaultHub;

  const rawProfile =
    typeof source.subscriberProfileId === 'string'
      ? (source.subscriberProfileId as SubscriberProfileId)
      : 'industry_3shift';
  const subscriberProfileId: SubscriberProfileId = SUBSCRIBER_PROFILES.some(
    (p) => p.id === rawProfile
  )
    ? rawProfile
    : 'industry_3shift';

  const siteTitle =
    typeof source.siteTitle === 'string' && source.siteTitle.trim().length > 0
      ? source.siteTitle.trim().slice(0, 140)
      : `Seçili Konum (${lat.toFixed(3)}°N, ${lng.toFixed(3)}°E)`;

  const viewMode: ResultsViewMode | undefined =
    source.viewMode === 'lite' || source.viewMode === 'pro' ? source.viewMode : undefined;

  let customTurbine: CustomTurbineConfig | undefined;
  if (source.customTurbine && typeof source.customTurbine === 'object') {
    const ct = source.customTurbine as Record<string, unknown>;
    const motorRaw = typeof ct.motorTypeId === 'string' ? ct.motorTypeId : 'dfig_geared';
    const motorTypeId: GeneratorMotorTypeId = GENERATOR_MOTOR_CATALOG.some((m) => m.id === motorRaw)
      ? (motorRaw as GeneratorMotorTypeId)
      : 'dfig_geared';
    const cutInMs = Math.max(1, Math.min(6, Number(ct.cutInMs) || 2.5));
    const ratedMs = Math.max(cutInMs + 3, Math.min(18, Number(ct.ratedMs) || 10.5));
    const cutOutMs = Math.max(ratedMs + 4, Math.min(35, Number(ct.cutOutMs) || 25));
    customTurbine = {
      enabled: Boolean(ct.enabled || isCustomTurbine),
      name: typeof ct.name === 'string' ? ct.name.slice(0, 80) : 'Özel Türbin & Motor',
      ratedPowerKW: Math.max(5, Math.min(15_000, Number(ct.ratedPowerKW) || 1500)),
      rotorDiameterM: Math.max(4, Math.min(240, Number(ct.rotorDiameterM) || 92)),
      motorTypeId,
      cutInMs,
      ratedMs,
      cutOutMs,
      capexPerKWUsd: Math.max(400, Math.min(12_000, Number(ct.capexPerKWUsd) || 1180)),
    };
  }

  let parcelPolygon: LatLngPoint[] | undefined;
  if (Array.isArray(source.parcelPolygon)) {
    const validPts = source.parcelPolygon
      .map((p) => {
        if (!p || typeof p !== 'object') return null;
        const pt = p as Record<string, unknown>;
        const pLat = Number(pt.lat);
        const pLng = Number(pt.lng);
        if (!Number.isFinite(pLat) || !Number.isFinite(pLng)) return null;
        if (pLat < -85 || pLat > 85 || pLng < -180 || pLng > 180) return null;
        return { lat: Number(pLat.toFixed(5)), lng: Number(pLng.toFixed(5)) };
      })
      .filter((x): x is LatLngPoint => x !== null);
    if (validPts.length >= 3) {
      parcelPolygon = validPts;
    }
  }

  let tapuInfo: TapuMetadataPayload | undefined;
  if (source.tapuInfo && typeof source.tapuInfo === 'object') {
    const t = source.tapuInfo as Record<string, unknown>;
    tapuInfo = {
      fileName: typeof t.fileName === 'string' ? t.fileName.slice(0, 140) : undefined,
      province: typeof t.province === 'string' ? t.province.slice(0, 80) : undefined,
      district: typeof t.district === 'string' ? t.district.slice(0, 80) : undefined,
      neighborhood: typeof t.neighborhood === 'string' ? t.neighborhood.slice(0, 80) : undefined,
      islandNo: typeof t.islandNo === 'string' ? t.islandNo.slice(0, 40) : undefined,
      parcelNo: typeof t.parcelNo === 'string' ? t.parcelNo.slice(0, 40) : undefined,
      areaM2: typeof t.areaM2 === 'string' ? t.areaM2.slice(0, 40) : undefined,
      landType: typeof t.landType === 'string' ? t.landType.slice(0, 80) : undefined,
    };
  }

  return {
    ok: true,
    settings: {
      siteTitle,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      turbineId: turbine ? turbine.id : 'custom-turbine',
      turbineCount: Math.round(rawCount),
      hubHeightM,
      subscriberProfileId,
      annualConsumptionMWh: Math.round(rawConsumption),
      zeroExportBessMode: Boolean(source.zeroExportBessMode),
      manualIncentivePct:
        source.manualIncentivePct !== undefined && Number.isFinite(Number(source.manualIncentivePct))
          ? Math.max(0, Math.min(100, Number(source.manualIncentivePct)))
          : 0,
      ...(viewMode ? { viewMode } : {}),
      ...(customTurbine ? { customTurbine } : {}),
      ...(parcelPolygon ? { parcelPolygon } : {}),
      ...(tapuInfo ? { tapuInfo } : {}),
    },
  };
}

const TURKISH_CHAR_MAP: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  İ: 'i',
  I: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

export function buildSettingsFilename(siteTitle: string, now = new Date()): string {
  const transliterated = siteTitle.replace(
    /[çÇğĞıİIöÖşŞüÜ]/g,
    (ch) => TURKISH_CHAR_MAP[ch] ?? ch
  );
  const slug = transliterated
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const datePart = now.toISOString().slice(0, 10);
  return `aerovise-ayarlar-${slug || 'konum'}-${datePart}.json`;
}
