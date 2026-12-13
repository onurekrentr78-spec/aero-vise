import { FX_RATES_FROM_USD } from './analysisConfig';

export interface GlobalWindFarmRecord {
  /** Wind farm / project name */
  n: string;
  /** Country */
  c: string;
  /** State / Province */
  p: string;
  /** Installed capacity in MW */
  mw: number;
  /** Latitude */
  lat: number;
  /** Longitude */
  lng: number;
  /** Owner(s) */
  o: string;
}

export type NearbyRadiusKm = 50 | 100 | 250 | 'all_turkey';

export interface NearbyWindFarm extends GlobalWindFarmRecord {
  id: string;
  distanceKm: number;
}

export interface ParsedWindFarmOwner {
  operator: string;
  sharePct: number | null;
}

export interface FarmEngineeringDetails {
  estimatedTurbineCount: number;
  turbineClassTr: string;
  turbineClassEn: string;
  scaleLabelTr: string;
  scaleLabelEn: string;
  dailyMWh: number | null;
  equivalentHomes: number | null;
  dailyCo2Tons: number | null;
}

export type LiveDataSourceKind = 'open_meteo' | 'market_proxy' | 'manual_upload';

export interface LiveFarmCalculation {
  livePowerMW: number;
  hourlyMWh: number;
  capacityFactorPct: number;
  hourlyGrossRevenueUsd: number;
  dailyGrossRevenueUsd: number;
  hourlyNetProfitUsd: number;
  dailyNetProfitUsd: number;
  effectivePriceUsdPerMWh: number;
}

export interface LiveFarmMeasurement extends LiveFarmCalculation {
  farmId: string;
  windSpeed100mMs: number | null;
  source: LiveDataSourceKind;
  observedAt: string | null;
  status: 'ok' | 'unavailable';
  priceOverridden?: boolean;
  forecastMW?: number;
  estimatedHourlyRevenueTry?: number;
  priceTryPerMWh?: number;
  epiasMatched?: boolean;
}

export interface EpiasPtfSlotRecord {
  slotKey: string;
  sortTs: number;
  tryPerMWh: number;
  usdPerMWh: number;
  eurPerMWh?: number;
}

export interface EpiasResSlotRecord {
  slotKey: string;
  sortTs: number;
  liveGenerationMw: number;
  totalGenerationMw?: number;
  forecastMw?: number;
  deviationMw?: number;
}

export interface EpiasDateMatchInfo {
  status: 'exact_match' | 'latest_ptf_fallback' | 'ptf_only' | 'res_only';
  matchedSlotKey?: string | null;
  matchedHourCount: number;
  ptfSlotKey?: string | null;
  resSlotKey?: string | null;
  latestPtfSlotKey?: string | null;
  latestResSlotKey?: string | null;
}

export interface EpiasPtfData {
  tryPerMWh: number;
  usdPerMWh: number;
  eurPerMWh?: number;
  observedAt?: string | null;
  latestTryPerMWh?: number;
  latestUsdPerMWh?: number;
  latestObservedAt?: string | null;
  averageTryPerMWh?: number;
  averageUsdPerMWh?: number;
  rowCount?: number;
  hourlySlots?: EpiasPtfSlotRecord[];
  source: 'epias_file' | 'epias_proxy';
  fileName?: string;
}

export interface EpiasNationalResData {
  liveGenerationMw: number;
  totalGenerationMw?: number;
  windSharePct?: number;
  averageGenerationMw?: number;
  peakGenerationMw?: number;
  forecastMw?: number;
  deviationMw?: number;
  observedAt?: string | null;
  matchedPtfTryPerMWh?: number;
  matchedPtfUsdPerMWh?: number;
  matchedSlotKey?: string | null;
  matchedHourCount?: number;
  usedLatestPtfFallback?: boolean;
  ptfObservedAt?: string | null;
  rowCount?: number;
  hourlySlots?: EpiasResSlotRecord[];
  source: 'epias_file' | 'epias_proxy';
  fileName?: string;
}

export interface ManualFarmSlotRecord {
  slotKey: string;
  sortTs: number;
  livePowerMW?: number;
  forecastMW?: number;
  windSpeed100mMs?: number;
  priceUsdPerMWh?: number;
  priceTryPerMWh?: number;
  estimatedHourlyRevenueTry?: number;
}

export interface ManualFarmOverride {
  name: string;
  capacityMw?: number;
  livePowerMW?: number;
  forecastMW?: number;
  windSpeed100mMs?: number;
  priceUsdPerMWh?: number;
  priceTryPerMWh?: number;
  estimatedHourlyRevenueTry?: number;
  observedAt?: string | null;
  matchedSlotKey?: string | null;
  usedLatestPtfFallback?: boolean;
  hourlySlots?: ManualFarmSlotRecord[];
}

export type ManualMarketFormatKind =
  | 'generic'
  | 'epias_ptf'
  | 'epias_res_national'
  | 'epias_res_plant'
  | 'epias_combined';

export interface ManualMarketData {
  fileName: string;
  ptfFileName?: string | null;
  resFileName?: string | null;
  loadedAtIso: string;
  formatKind?: ManualMarketFormatKind;
  defaultPriceUsdPerMWh?: number;
  defaultPriceTryPerMWh?: number;
  ptf?: EpiasPtfData | null;
  nationalRes?: EpiasNationalResData | null;
  farms: ManualFarmOverride[];
  dateMatch?: EpiasDateMatchInfo | null;
}

export interface RegionalPricePreset {
  id: string;
  labelTr: string;
  labelEn: string;
  priceUsdPerMWh: number;
}

export const GLOBAL_WIND_FARMS_URL = '/data/global_wind_farms_operating.json';
export const NEARBY_RADIUS_OPTIONS: NearbyRadiusKm[] = [50, 100, 250, 'all_turkey'];
export const DEFAULT_ELECTRICITY_PRICE_USD_MWH = 75;
export const DEFAULT_FARM_OPEX_RATIO = 0.22;
export const MARKET_PROXY_STORAGE_KEY = 'aerovise_market_proxy_url_v1';

export function formatScanRadiusLabel(radius: NearbyRadiusKm, language: 'tr' | 'en'): string {
  if (radius === 'all_turkey') {
    return language === 'tr' ? 'Tüm Türkiye' : 'All Türkiye';
  }
  return `${radius} km`;
}

const TR_PROVINCE_DIACRITIC_MAP: Record<string, string> = {
  adiyaman: 'Adıyaman',
  agri: 'Ağrı',
  aydin: 'Aydın',
  balikesir: 'Balıkesir',
  bartin: 'Bartın',
  bingol: 'Bingöl',
  canakkale: 'Çanakkale',
  cankiri: 'Çankırı',
  corum: 'Çorum',
  diyarbakir: 'Diyarbakır',
  duzce: 'Düzce',
  elazig: 'Elazığ',
  eskisehir: 'Eskişehir',
  gumushane: 'Gümüşhane',
  igdir: 'Iğdır',
  istanbul: 'İstanbul',
  izmir: 'İzmir',
  kahramanmaras: 'Kahramanmaraş',
  karabuk: 'Karabük',
  kirikkale: 'Kırıkkale',
  kirklareli: 'Kırklareli',
  kirsehir: 'Kırşehir',
  kutahya: 'Kütahya',
  mugla: 'Muğla',
  mus: 'Muş',
  nevsehir: 'Nevşehir',
  nigde: 'Niğde',
  sanliurfa: 'Şanlıurfa',
  sirnak: 'Şırnak',
  tekirdag: 'Tekirdağ',
  usak: 'Uşak',
};

const TR_COUNTRY_NAME_MAP: Record<string, string> = {
  turkey: 'Türkiye',
  turkiye: 'Türkiye',
  greece: 'Yunanistan',
  germany: 'Almanya',
  'united states': 'ABD',
  usa: 'ABD',
  'united kingdom': 'Birleşik Krallık',
  spain: 'İspanya',
  france: 'Fransa',
  italy: 'İtalya',
  bulgaria: 'Bulgaristan',
  romania: 'Romanya',
  netherlands: 'Hollanda',
  denmark: 'Danimarka',
  sweden: 'İsveç',
  norway: 'Norveç',
  china: 'Çin',
  india: 'Hindistan',
  brazil: 'Brezilya',
  australia: 'Avustralya',
  poland: 'Polonya',
  portugal: 'Portekiz',
  austria: 'Avusturya',
  belgium: 'Belçika',
  ireland: 'İrlanda',
  canada: 'Kanada',
  japan: 'Japonya',
};

const TR_SITE_TOKEN_FIXES: Array<[RegExp, string]> = [
  [/\bAdapazari\b/g, 'Adapazarı'],
  [/\bAlacati\b/g, 'Alaçatı'],
  [/\bAliaga\b/g, 'Aliağa'],
  [/\bAydin\b/g, 'Aydın'],
  [/\bBalikesir\b/g, 'Balıkesir'],
  [/\bBandirma\b/g, 'Bandırma'],
  [/\bCanakkale\b/g, 'Çanakkale'],
  [/\bCesme\b/g, 'Çeşme'],
  [/\bDiyarbakir\b/g, 'Diyarbakır'],
  [/\bEskisehir\b/g, 'Eskişehir'],
  [/\bIstanbul\b/g, 'İstanbul'],
  [/\bIzmir\b/g, 'İzmir'],
  [/\bKahramanmaras\b/g, 'Kahramanmaraş'],
  [/\bKirklareli\b/g, 'Kırklareli'],
  [/\bKirsehir\b/g, 'Kırşehir'],
  [/\bKutahya\b/g, 'Kütahya'],
  [/\bMugla\b/g, 'Muğla'],
  [/\bNigde\b/g, 'Niğde'],
  [/\bSanliurfa\b/g, 'Şanlıurfa'],
  [/\bTekirdag\b/g, 'Tekirdağ'],
  [/\bUsak\b/g, 'Uşak'],
];

export function isTurkeyCountry(country: string): boolean {
  const folded = foldTurkishText(country).trim();
  return folded === 'turkiye' || folded === 'turkey';
}

/**
 * Localizes database wind farm titles:
 * - In English mode ('en'): keeps original database name ("... wind farm") intact.
 * - In Turkish mode ('tr'): converts "wind farm" / "offshore wind farm" / "wind park"
 *   into Turkish ("Rüzgar Enerji Santrali (RES)" / "Denizüstü Rüzgar Santrali (DRES)").
 */
export function formatWindFarmDisplayName(rawName: string, language: 'tr' | 'en'): string {
  const trimmed = (rawName ?? '').trim();
  if (!trimmed) return '';
  if (language === 'en') return trimmed;

  let localized = trimmed
    .replace(/\boffshore\s+wind\s+farm\b/gi, 'Denizüstü Rüzgar Santrali (DRES)')
    .replace(/\bwind\s+power\s+plant\b/gi, 'Rüzgar Enerji Santrali (RES)')
    .replace(/\bwind\s+energy\s+plant\b/gi, 'Rüzgar Enerji Santrali (RES)')
    .replace(/\bwind\s+farm\b/gi, 'Rüzgar Enerji Santrali (RES)')
    .replace(/\bwind\s+park\b/gi, 'Rüzgar Enerji Santrali (RES)')
    .replace(/\bwind\s+project\b/gi, 'Rüzgar Enerji Projesi (RES)')
    .replace(/\bphase\s*(\d+[a-z]?)\b/gi, 'Faz $1')
    .replace(/\b(extension|expansion)\b/gi, 'Kapasite Artışı');

  for (const [pattern, replacement] of TR_SITE_TOKEN_FIXES) {
    localized = localized.replace(pattern, replacement);
  }

  return localized.replace(/\s{2,}/g, ' ').trim();
}

export function formatWindFarmProvince(province: string, language: 'tr' | 'en'): string {
  const trimmed = (province ?? '').trim();
  if (!trimmed) return '';
  if (language === 'en') return trimmed;
  const key = foldTurkishText(trimmed).replace(/\s+/g, ' ');
  return TR_PROVINCE_DIACRITIC_MAP[key] ?? trimmed;
}

export function formatWindFarmCountry(country: string, language: 'tr' | 'en'): string {
  const trimmed = (country ?? '').trim();
  if (!trimmed) return '';
  if (language === 'en') return trimmed;
  const key = foldTurkishText(trimmed).replace(/\s+/g, ' ');
  return TR_COUNTRY_NAME_MAP[key] ?? trimmed;
}

export function parseWindFarmOwner(
  ownerRaw: string,
  language: 'tr' | 'en'
): ParsedWindFarmOwner {
  const trimmed = (ownerRaw ?? '').trim();
  if (!trimmed || /^unknown$/i.test(trimmed)) {
    return {
      operator: language === 'tr' ? 'Belirtilmemiş' : 'Unspecified',
      sharePct: null,
    };
  }

  const shareMatch = trimmed.match(/\[(\d+(?:[.,]\d+)?)%\]/);
  const sharePct = shareMatch ? Number(shareMatch[1].replace(',', '.')) : null;
  const operator = trimmed
    .replace(/\s*\[\d+(?:[.,]\d+)?%\]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    operator: operator || (language === 'tr' ? 'Belirtilmemiş' : 'Unspecified'),
    sharePct: sharePct !== null && Number.isFinite(sharePct) ? sharePct : null,
  };
}

/**
 * Estimates practical engineering details for a database wind farm from its installed MW
 * and live power output: approximate turbine count/class, plant scale, daily MWh,
 * equivalent households powered (~0.45 kW avg load), and daily CO2 offset (0.44 t/MWh).
 */
export function estimateFarmEngineeringDetails(
  capacityMw: number,
  livePowerMW?: number | null
): FarmEngineeringDetails {
  const cap = Math.max(0.5, Number.isFinite(capacityMw) ? capacityMw : 1);
  let unitMw = 3.5;
  let turbineClassTr = '3–4 MW sınıfı';
  let turbineClassEn = '3–4 MW class';

  if (cap < 5) {
    unitMw = 1.5;
    turbineClassTr = '1–2 MW sınıfı';
    turbineClassEn = '1–2 MW class';
  } else if (cap < 25) {
    unitMw = 2.5;
    turbineClassTr = '2–3 MW sınıfı';
    turbineClassEn = '2–3 MW class';
  } else if (cap >= 80) {
    unitMw = 4.5;
    turbineClassTr = '4–5 MW sınıfı';
    turbineClassEn = '4–5 MW class';
  }

  const estimatedTurbineCount = Math.max(1, Math.round(cap / unitMw));
  const scaleLabelTr =
    cap >= 50
      ? 'Büyük Ölçekli RES'
      : cap >= 15
        ? 'Orta Ölçekli RES'
        : 'Küçük Ölçekli RES';
  const scaleLabelEn =
    cap >= 50
      ? 'Large Utility Plant'
      : cap >= 15
        ? 'Mid-Scale Utility'
        : 'Small Utility';

  const hasLive = typeof livePowerMW === 'number' && Number.isFinite(livePowerMW) && livePowerMW >= 0;
  const dailyMWh = hasLive ? Number((livePowerMW * 24).toFixed(1)) : null;
  const equivalentHomes = hasLive ? Math.round((livePowerMW * 1000) / 0.45) : null;
  const dailyCo2Tons = hasLive ? Number((livePowerMW * 24 * 0.44).toFixed(1)) : null;

  return {
    estimatedTurbineCount,
    turbineClassTr,
    turbineClassEn,
    scaleLabelTr,
    scaleLabelEn,
    dailyMWh,
    equivalentHomes,
    dailyCo2Tons,
  };
}

export const REGIONAL_PRICE_PRESETS: RegionalPricePreset[] = [
  { id: 'tr', labelTr: 'TR PTF ($72)', labelEn: 'TR PTF ($72)', priceUsdPerMWh: 72 },
  { id: 'eu', labelTr: 'AB EPEX ($95)', labelEn: 'EU EPEX ($95)', priceUsdPerMWh: 95 },
  { id: 'us', labelTr: 'ABD ($58)', labelEn: 'USA ($58)', priceUsdPerMWh: 58 },
  { id: 'uk', labelTr: 'UK/Nordic ($84)', labelEn: 'UK/Nordic ($84)', priceUsdPerMWh: 84 },
];

const EARTH_RADIUS_KM = 6371.0088;

export function buildWindFarmId(
  farm: Pick<GlobalWindFarmRecord, 'n' | 'lat' | 'lng' | 'mw'>,
  index = 0
): string {
  const cleanName = farm.n
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  return `${cleanName || 'farm'}_${farm.lat.toFixed(4)}_${farm.lng.toFixed(4)}_${farm.mw}_${index}`;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const rLat1 = toRad(lat1);
  const rLat2 = toRad(lat2);
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(rLat1) * Math.cos(rLat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Computes the exact spherical-Earth destination coordinate at a given distance (km)
 * and compass bearing (degrees clockwise from North), matching `haversineDistanceKm`.
 */
export function getGeodesicPointAtBearing(
  centerLat: number,
  centerLng: number,
  distanceKm: number,
  bearingDeg: number
): [number, number] {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const toDeg = (rad: number) => (rad * 180) / Math.PI;
  const angularDist = distanceKm / EARTH_RADIUS_KM;
  const lat1 = toRad(centerLat);
  const lng1 = toRad(centerLng);
  const theta = toRad(bearingDeg);

  const sinLat1 = Math.sin(lat1);
  const cosLat1 = Math.cos(lat1);
  const sinAd = Math.sin(angularDist);
  const cosAd = Math.cos(angularDist);

  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat1 * cosAd + cosLat1 * sinAd * Math.cos(theta))));
  const lng2 =
    lng1 + Math.atan2(Math.sin(theta) * sinAd * cosLat1, cosAd - sinLat1 * Math.sin(lat2));

  return [Number(toDeg(lat2).toFixed(5)), Number(toDeg(lng2).toFixed(5))];
}

/**
 * Builds a true geodesic circle polygon where every vertex lies at the exact
 * Haversine distance `radiusKm` from `(centerLat, centerLng)`, avoiding Web Mercator distortion.
 */
export function buildGeodesicCirclePolygon(
  centerLat: number,
  centerLng: number,
  radiusKm: number,
  steps = 96
): Array<[number, number]> {
  if (!Number.isFinite(centerLat) || !Number.isFinite(centerLng) || radiusKm <= 0) {
    return [];
  }
  const safeSteps = Math.max(16, Math.min(256, Math.round(steps)));
  const points: Array<[number, number]> = [];
  for (let i = 0; i < safeSteps; i++) {
    const bearingDeg = (i / safeSteps) * 360;
    points.push(getGeodesicPointAtBearing(centerLat, centerLng, radiusKm, bearingDeg));
  }
  return points;
}

/**
 * Geographically traced boundary outline enclosing mainland Türkiye (Anatolia, Thrace,
 * Bozcaada/Gökçeada, and Hatay) for the "Tüm Türkiye / All Türkiye" map scan boundary.
 */
export const TURKEY_BOUNDARY_POLYGON: Array<[number, number]> = [
  // Thrace & Bulgarian border
  [41.72, 26.35],
  [42.04, 26.65],
  [42.06, 27.2],
  [42.0, 28.05],
  // Black Sea coastline (west to east)
  [41.55, 28.2],
  [41.28, 29.05],
  [41.2, 29.8],
  [41.15, 30.85],
  [41.7, 32.35],
  [42.04, 33.45],
  [42.14, 35.05],
  [41.7, 35.95],
  [41.35, 36.42],
  [41.18, 37.35],
  [41.02, 38.65],
  [41.08, 39.75],
  [41.18, 40.65],
  [41.56, 41.58],
  // Eastern borders (Georgia, Armenia, Nakhchivan, Iran)
  [41.58, 42.65],
  [41.2, 43.55],
  [40.55, 43.82],
  [39.96, 44.8],
  [39.68, 44.84],
  [39.2, 44.34],
  [38.5, 44.48],
  [37.85, 44.65],
  [37.1, 44.8],
  // Southern borders (Iraq, Syria, Hatay)
  [37.24, 43.5],
  [37.14, 42.38],
  [37.05, 41.2],
  [36.68, 39.75],
  [36.74, 38.1],
  [36.68, 36.85],
  [36.2, 36.66],
  [35.8, 36.15],
  // Mediterranean coastline (east to west)
  [36.1, 35.78],
  [36.62, 36.05],
  [36.52, 35.3],
  [36.75, 34.62],
  [36.15, 33.85],
  [35.98, 32.85],
  [36.48, 31.95],
  [36.82, 30.72],
  [36.12, 29.6],
  [36.58, 28.95],
  [36.62, 27.35],
  // Aegean coastline (south to north, including Datça, Çeşme, Karaburun, Bozcaada, Gökçeada)
  [37.02, 27.15],
  [37.8, 27.05],
  [38.22, 26.12],
  [38.72, 26.28],
  [39.32, 26.5],
  [39.48, 25.92],
  [39.85, 25.82],
  [40.22, 25.6],
  [40.62, 26.0],
  [41.15, 26.3],
];

/**
 * Ray-casting point-in-polygon check (lat, lng) against a [lat, lng][] ring.
 */
export function isPointInPolygon(
  lat: number,
  lng: number,
  polygon: Array<[number, number]>
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const yi = polygon[i][0];
    const xi = polygon[i][1];
    const yj = polygon[j][0];
    const xj = polygon[j][1];
    const intersect =
      yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Finds the nearest active wind farms globally using a fast bounding-box pre-filter
 * (including anti-meridian wrap support) followed by exact Haversine distance sorting.
 * When radiusKm === 'all_turkey', returns all operating wind farms across Türkiye
 * sorted by installed capacity descending (with exact distance from the selected pin).
 */
export function findNearbyWindFarms(
  farms: GlobalWindFarmRecord[],
  lat: number,
  lng: number,
  radiusKm: NearbyRadiusKm | number,
  limit = 8
): NearbyWindFarm[] {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || farms.length === 0) {
    return [];
  }

  if (radiusKm === 'all_turkey') {
    const turkeyMatches: NearbyWindFarm[] = [];
    for (let i = 0; i < farms.length; i++) {
      const f = farms[i];
      if (!isTurkeyCountry(f.c)) continue;
      const dist = haversineDistanceKm(lat, lng, f.lat, f.lng);
      turkeyMatches.push({
        ...f,
        id: buildWindFarmId(f, i),
        distanceKm: Number(dist.toFixed(1)),
      });
    }
    turkeyMatches.sort((a, b) => {
      if (b.mw !== a.mw) return b.mw - a.mw;
      return a.distanceKm - b.distanceKm;
    });
    return limit > 0 ? turkeyMatches.slice(0, limit) : turkeyMatches;
  }

  if (typeof radiusKm !== 'number' || radiusKm <= 0) {
    return [];
  }

  const latDelta = radiusKm / 110.574;
  const minLat = Math.max(-90, lat - latDelta);
  const maxLat = Math.min(90, lat + latDelta);

  const cosLat = Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  const lngDelta = Math.min(180, radiusKm / (111.32 * cosLat));
  const minLng = lng - lngDelta;
  const maxLng = lng + lngDelta;
  const wrapsAntimeridian = minLng < -180 || maxLng > 180;

  const matches: NearbyWindFarm[] = [];

  for (let i = 0; i < farms.length; i++) {
    const f = farms[i];
    if (f.lat < minLat || f.lat > maxLat) continue;

    if (!wrapsAntimeridian) {
      if (f.lng < minLng || f.lng > maxLng) continue;
    } else {
      const wrappedMin = minLng < -180 ? minLng + 360 : minLng;
      const wrappedMax = maxLng > 180 ? maxLng - 360 : maxLng;
      const inWrap =
        minLng < -180
          ? f.lng >= wrappedMin || f.lng <= maxLng
          : f.lng >= minLng || f.lng <= wrappedMax;
      if (!inWrap) continue;
    }

    const dist = haversineDistanceKm(lat, lng, f.lat, f.lng);
    if (dist <= radiusKm) {
      matches.push({
        ...f,
        id: buildWindFarmId(f, i),
        distanceKm: Number(dist.toFixed(1)),
      });
    }
  }

  matches.sort((a, b) => {
    if (a.distanceKm !== b.distanceKm) return a.distanceKm - b.distanceKm;
    return b.mw - a.mw;
  });

  return limit > 0 ? matches.slice(0, limit) : matches;
}

/**
 * Standard utility-scale wind farm power curve fraction (0..0.92).
 * Uses IEC Class II/III cut-in (3.0 m/s), rated (11.5 m/s), cut-out (25.0 m/s)
 * and accounts for ~8% farm-level wake, electrical & availability losses.
 */
export function evaluateStandardUtilityPowerCurveFraction(windSpeed100mMs: number): number {
  if (!Number.isFinite(windSpeed100mMs) || windSpeed100mMs < 3.0 || windSpeed100mMs > 25.0) {
    return 0;
  }
  const farmNetFactor = 0.92;
  if (windSpeed100mMs >= 11.5) {
    return farmNetFactor;
  }
  const normalized = (windSpeed100mMs - 3.0) / (11.5 - 3.0);
  const sCurve =
    Math.pow(normalized, 2.35) /
    (Math.pow(normalized, 2.35) + 0.35 * Math.pow(1 - normalized, 2.1));
  return Math.max(0, Math.min(farmNetFactor, sCurve * farmNetFactor));
}

export function computeFinancialsFromLivePower(
  capacityMw: number,
  livePowerMW: number,
  priceUsdPerMWh: number,
  opexRatio = DEFAULT_FARM_OPEX_RATIO,
  overrideHourlyGrossRevenueUsd?: number
): LiveFarmCalculation {
  const safeCap = Math.max(0.01, Number.isFinite(capacityMw) ? capacityMw : 0.01);
  const safePower = Math.max(0, Math.min(safeCap, Number.isFinite(livePowerMW) ? livePowerMW : 0));
  const safePrice = Math.max(0, Number.isFinite(priceUsdPerMWh) ? priceUsdPerMWh : 0);
  const safeOpex = Math.max(0, Math.min(0.95, opexRatio));

  const hourlyMWh = Number(safePower.toFixed(2));
  const capacityFactorPct = Number(((safePower / safeCap) * 100).toFixed(1));
  const computedGross =
    typeof overrideHourlyGrossRevenueUsd === 'number' &&
    Number.isFinite(overrideHourlyGrossRevenueUsd) &&
    overrideHourlyGrossRevenueUsd >= 0
      ? overrideHourlyGrossRevenueUsd
      : hourlyMWh * safePrice;
  const hourlyGrossRevenueUsd = Number(computedGross.toFixed(2));
  const dailyGrossRevenueUsd = Number((hourlyGrossRevenueUsd * 24).toFixed(2));
  const hourlyNetProfitUsd = Number((hourlyGrossRevenueUsd * (1 - safeOpex)).toFixed(2));
  const dailyNetProfitUsd = Number((dailyGrossRevenueUsd * (1 - safeOpex)).toFixed(2));

  return {
    livePowerMW: Number(safePower.toFixed(2)),
    hourlyMWh,
    capacityFactorPct,
    hourlyGrossRevenueUsd,
    dailyGrossRevenueUsd,
    hourlyNetProfitUsd,
    dailyNetProfitUsd,
    effectivePriceUsdPerMWh: Number(safePrice.toFixed(2)),
  };
}

export function estimateWindFarmLiveOutput(
  capacityMw: number,
  windSpeed100mMs: number,
  priceUsdPerMWh: number,
  opexRatio = DEFAULT_FARM_OPEX_RATIO
): LiveFarmCalculation {
  const fraction = evaluateStandardUtilityPowerCurveFraction(windSpeed100mMs);
  const livePowerMW = Math.max(0, capacityMw) * fraction;
  return computeFinancialsFromLivePower(capacityMw, livePowerMW, priceUsdPerMWh, opexRatio);
}

/**
 * Recomputes financial fields instantly when the user edits the regional $/MWh price
 * without issuing unnecessary API requests.
 */
export function recomputeMeasurementsForPrice(
  measurements: Record<string, LiveFarmMeasurement>,
  farms: NearbyWindFarm[],
  priceUsdPerMWh: number
): Record<string, LiveFarmMeasurement> {
  const farmById = new Map(farms.map((f) => [f.id, f]));
  const next: Record<string, LiveFarmMeasurement> = {};

  for (const [id, m] of Object.entries(measurements)) {
    const farm = farmById.get(id);
    if (!farm || m.status !== 'ok') {
      next[id] = m;
      continue;
    }
    if (m.priceOverridden) {
      next[id] = m;
      continue;
    }
    const inferredCapMw =
      m.livePowerMW > 0 && m.capacityFactorPct > 0
        ? Math.max(farm.mw, m.livePowerMW, Number((m.livePowerMW / (m.capacityFactorPct / 100)).toFixed(2)))
        : Math.max(farm.mw, m.livePowerMW);
    const recalc = computeFinancialsFromLivePower(inferredCapMw, m.livePowerMW, priceUsdPerMWh);
    next[id] = {
      ...m,
      ...recalc,
      priceTryPerMWh: undefined,
      estimatedHourlyRevenueTry: undefined,
    };
  }
  return next;
}

function foldTurkishText(value: string): string {
  return value
    .replace(/\uFEFF/g, '')
    .replace(/İ/g, 'i')
    .replace(/I/g, 'i')
    .replace(/ı/g, 'i')
    .replace(/Ğ/g, 'g')
    .replace(/ğ/g, 'g')
    .replace(/Ü/g, 'u')
    .replace(/ü/g, 'u')
    .replace(/Ş/g, 's')
    .replace(/ş/g, 's')
    .replace(/Ö/g, 'o')
    .replace(/ö/g, 'o')
    .replace(/Ç/g, 'c')
    .replace(/ç/g, 'c')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function normalizeNameForMatch(value: string): string {
  return foldTurkishText(value)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizeHeaderCompact(value: string): string {
  return foldTurkishText(value)
    .replace(/[^a-z0-9]+/g, '')
    .trim();
}

export function findFarmOverrideByName(
  farms: ManualFarmOverride[] | null | undefined,
  farmName: string
): ManualFarmOverride | null {
  if (!farms || farms.length === 0) return null;
  const target = normalizeNameForMatch(farmName);
  if (!target) return null;

  for (const item of farms) {
    const cand = normalizeNameForMatch(item.name);
    if (!cand || cand === '*') continue;
    if (cand === target || target.includes(cand) || cand.includes(target)) {
      return item;
    }
  }
  return null;
}

export function findManualOverrideForFarm(
  manualData: ManualMarketData | null | undefined,
  farmName: string
): ManualFarmOverride | null {
  if (!manualData || manualData.farms.length === 0) return null;
  return findFarmOverrideByName(manualData.farms, farmName);
}

/**
 * Parses numeric strings from both Turkish/EPİAŞ formats ("2.650,45", "1.234.567,89", "72,81")
 * and standard international formats ("2,650.45", "72.81", "18.2").
 */
export function parseLocalizedNumber(
  value: unknown,
  options?: { preferTurkishThousands?: boolean }
): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value !== 'string') return undefined;

  let raw = value.replace(/\uFEFF/g, '').replace(/\u00A0/g, ' ').trim();
  if (!raw) return undefined;

  // Reject dates (e.g. 01.05.2026, 2026-05-01) and times (14:00)
  if (
    /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}(\s+\d{1,2}:\d{2}(:\d{2})?)?$/.test(raw) ||
    /^\d{4}-\d{2}-\d{2}/.test(raw) ||
    /^\d{1,2}:\d{2}(:\d{2})?$/.test(raw)
  ) {
    return undefined;
  }

  // Strip common currency / unit symbols
  raw = raw
    .replace(/(tl\/mwh|try\/mwh|usd\/mwh|eur\/mwh|mwh|mw|tl|try|usd|eur|₺|\$|€|%)/gi, '')
    .replace(/\s+/g, '')
    .trim();

  if (!raw || raw === '-' || raw === '--' || raw === 'n/a' || raw === 'na') {
    return undefined;
  }

  // Must only contain digits, leading sign, dots, or commas
  if (!/^[+-]?[0-9.,]+$/.test(raw)) {
    return undefined;
  }

  const hasDot = raw.includes('.');
  const hasComma = raw.includes(',');
  let normalized = raw;

  if (hasDot && hasComma) {
    const lastDot = raw.lastIndexOf('.');
    const lastComma = raw.lastIndexOf(',');
    if (lastComma > lastDot) {
      // Turkish / European: 2.650,45 -> 2650.45
      normalized = raw.replace(/\./g, '').replace(',', '.');
    } else {
      // English: 2,650.45 -> 2650.45
      normalized = raw.replace(/,/g, '');
    }
  } else if (hasComma) {
    const commaCount = (raw.match(/,/g) ?? []).length;
    if (commaCount > 1) {
      // Multiple commas are thousands separators: 1,234,567
      normalized = raw.replace(/,/g, '');
    } else {
      // Single comma: decimal separator (e.g. 72,81 or 2650,45)
      normalized = raw.replace(',', '.');
    }
  } else if (hasDot) {
    const dotCount = (raw.match(/\./g) ?? []).length;
    if (dotCount > 1) {
      // Multiple dots are thousands separators: 1.234.567
      normalized = raw.replace(/\./g, '');
    } else if (options?.preferTurkishThousands && /^[+-]?\d{1,3}\.\d{3}$/.test(raw)) {
      // Turkish integer thousands without decimals (e.g. 2.650 in a semicolon-delimited EPİAŞ CSV)
      normalized = raw.replace('.', '');
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toFiniteNumber(
  value: unknown,
  options?: { preferTurkishThousands?: boolean }
): number | undefined {
  return parseLocalizedNumber(value, options);
}

function detectCsvDelimiter(lines: string[]): ';' | ',' | '\t' {
  const sample = lines[0] ?? '';
  let semicolons = 0;
  let commas = 0;
  let tabs = 0;
  let inQuotes = false;

  for (let i = 0; i < sample.length; i++) {
    const ch = sample[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (!inQuotes) {
      if (ch === ';') semicolons++;
      else if (ch === ',') commas++;
      else if (ch === '\t') tabs++;
    }
  }

  if (semicolons > 0 && semicolons >= commas) return ';';
  if (tabs > 0 && tabs >= commas) return '\t';
  return ',';
}

function parseCsvRowWithDelimiter(line: string, delimiter: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Normalizes Turkish / EPİAŞ and ISO date + hour fields into a canonical
 * "DD.MM.YYYY HH:MM" key + UTC sort timestamp for deterministic overlap matching.
 */
export function normalizeDateHourSlot(
  dateRaw?: unknown,
  hourRaw?: unknown
): { slotKey: string; sortTs: number } | null {
  const dStr =
    typeof dateRaw === 'string'
      ? dateRaw.replace(/\uFEFF/g, '').trim()
      : typeof dateRaw === 'number' && Number.isFinite(dateRaw)
        ? String(dateRaw)
        : '';
  const hStr =
    typeof hourRaw === 'string'
      ? hourRaw.replace(/\uFEFF/g, '').trim()
      : typeof hourRaw === 'number' && Number.isFinite(hourRaw)
        ? String(hourRaw)
        : '';

  if (!dStr) return null;

  let year: number | null = null;
  let month: number | null = null;
  let day: number | null = null;
  let hour: number | null = null;
  let minute = 0;

  // Match YYYY-MM-DD (including ISO strings like 2026-12-11T23:00:00+03:00)
  const isoDateMatch = dStr.match(/^(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
  // Match DD.MM.YYYY or DD/MM/YYYY or DD-MM-YYYY
  const trDateMatch = dStr.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);

  if (isoDateMatch) {
    year = Number(isoDateMatch[1]);
    month = Number(isoDateMatch[2]);
    day = Number(isoDateMatch[3]);
  } else if (trDateMatch) {
    day = Number(trDateMatch[1]);
    month = Number(trDateMatch[2]);
    const rawYear = Number(trDateMatch[3]);
    year = rawYear < 100 ? 2000 + rawYear : rawYear;
  } else {
    return null;
  }

  if (
    year === null ||
    month === null ||
    day === null ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }

  // Extract hour/minute from dedicated hour field first (e.g. "23:00", "23:00:00", "23:00 - 24:00", "9")
  if (hStr) {
    const hmMatch = hStr.match(/(\d{1,2}):(\d{2})/);
    if (hmMatch) {
      hour = Number(hmMatch[1]);
      minute = Number(hmMatch[2]);
    } else if (/^\d{1,2}$/.test(hStr)) {
      hour = Number(hStr);
      minute = 0;
    }
  }

  // Fallback: extract embedded time from dateRaw (e.g. "11.12.2026 23:00" or "2026-12-11T23:00:00+03:00")
  if (hour === null) {
    const embeddedTime = dStr.match(/[T\s](\d{1,2}):(\d{2})/);
    if (embeddedTime) {
      hour = Number(embeddedTime[1]);
      minute = Number(embeddedTime[2]);
    } else {
      return null;
    }
  }

  if (hour < 0 || hour > 24 || minute < 0 || minute > 59) {
    return null;
  }

  // Handle "24:00" edge case cleanly by keeping label or clamping sort
  const displayHour = hour === 24 ? 23 : hour;
  const displayMin = hour === 24 ? 59 : minute;
  const sortTs = Date.UTC(year, month - 1, day, displayHour, displayMin);
  if (!Number.isFinite(sortTs)) return null;

  return {
    slotKey: `${pad2(day)}.${pad2(month)}.${year} ${pad2(hour)}:${pad2(minute)}`,
    sortTs,
  };
}

function combineDateAndHour(dateRaw?: unknown, hourRaw?: unknown): string | null {
  const normalized = normalizeDateHourSlot(dateRaw, hourRaw);
  if (normalized) return normalized.slotKey;

  const d = typeof dateRaw === 'string' ? dateRaw.trim() : '';
  const h = typeof hourRaw === 'string' ? hourRaw.trim() : '';
  if (d && h) {
    if (d.includes('T')) {
      return `${d.slice(0, 10)} ${h}`;
    }
    return `${d} ${h}`;
  }
  if (d) return d;
  if (h) return h;
  return null;
}

function getSafeUsdToTry(usdToTry?: number): number {
  if (typeof usdToTry === 'number' && Number.isFinite(usdToTry) && usdToTry > 1) {
    return usdToTry;
  }
  return FX_RATES_FROM_USD.TRY > 1 ? FX_RATES_FROM_USD.TRY : 36.4;
}

/**
 * Reconciles EPİAŞ PTF and RES/Generation datasets using common "DD.MM.YYYY HH:MM" keys.
 * - When overlapping date+hour slots exist, pairs the chronologically latest common slot
 *   for exact revenue/profit calculation.
 * - When slots do not overlap (or only PTF has a newer hour), never errors: falls back to
 *   the latest valid PTF price (TL/MWh & USD/MWh) and reports active/matched dates cleanly.
 */
export function reconcileEpiasDateHourMatching(
  ptfInput: EpiasPtfData | null,
  nationalResInput: EpiasNationalResData | null,
  farmsInput: ManualFarmOverride[]
): {
  ptf: EpiasPtfData | null;
  nationalRes: EpiasNationalResData | null;
  farms: ManualFarmOverride[];
  dateMatch: EpiasDateMatchInfo | null;
} {
  const ptfSlots = ptfInput?.hourlySlots ? [...ptfInput.hourlySlots] : [];
  ptfSlots.sort((a, b) => a.sortTs - b.sortTs);

  const ptfSlotMap = new Map<string, EpiasPtfSlotRecord>();
  for (const s of ptfSlots) {
    ptfSlotMap.set(s.slotKey, s);
  }

  const latestPtfSlot = ptfSlots.length > 0 ? ptfSlots[ptfSlots.length - 1] : null;
  const fallbackTry = ptfInput
    ? (latestPtfSlot?.tryPerMWh ?? ptfInput.latestTryPerMWh ?? ptfInput.tryPerMWh)
    : undefined;
  const fallbackUsd = ptfInput
    ? (latestPtfSlot?.usdPerMWh ?? ptfInput.latestUsdPerMWh ?? ptfInput.usdPerMWh)
    : undefined;
  const latestPtfSlotKey =
    latestPtfSlot?.slotKey ?? ptfInput?.latestObservedAt ?? ptfInput?.observedAt ?? null;

  let nextPtf: EpiasPtfData | null = ptfInput
    ? {
        ...ptfInput,
        tryPerMWh: fallbackTry ?? ptfInput.tryPerMWh,
        usdPerMWh: fallbackUsd ?? ptfInput.usdPerMWh,
        observedAt: latestPtfSlotKey ?? ptfInput.observedAt ?? null,
        latestTryPerMWh: fallbackTry ?? ptfInput.tryPerMWh,
        latestUsdPerMWh: fallbackUsd ?? ptfInput.usdPerMWh,
        latestObservedAt: latestPtfSlotKey ?? ptfInput.observedAt ?? null,
      }
    : null;

  let nextNationalRes: EpiasNationalResData | null = nationalResInput
    ? { ...nationalResInput }
    : null;
  let nextFarms: ManualFarmOverride[] = farmsInput.map((f) => ({ ...f }));
  let dateMatch: EpiasDateMatchInfo | null = null;

  // 1) Reconcile National RES series with PTF series
  if (nextNationalRes) {
    const resSlots = nextNationalRes.hourlySlots ? [...nextNationalRes.hourlySlots] : [];
    resSlots.sort((a, b) => a.sortTs - b.sortTs);
    const latestResSlot = resSlots.length > 0 ? resSlots[resSlots.length - 1] : null;
    const latestResSlotKey = latestResSlot?.slotKey ?? nextNationalRes.observedAt ?? null;

    if (nextPtf) {
      const matchedPairs: Array<{ res: EpiasResSlotRecord; ptf: EpiasPtfSlotRecord }> = [];
      for (const rs of resSlots) {
        const ps = ptfSlotMap.get(rs.slotKey);
        if (ps) {
          matchedPairs.push({ res: rs, ptf: ps });
        }
      }

      // Single-row observedAt exact string match if hourlySlots were absent
      if (
        matchedPairs.length === 0 &&
        nextNationalRes.observedAt &&
        ptfSlotMap.has(nextNationalRes.observedAt)
      ) {
        const ps = ptfSlotMap.get(nextNationalRes.observedAt)!;
        matchedPairs.push({
          res: {
            slotKey: nextNationalRes.observedAt,
            sortTs: ps.sortTs,
            liveGenerationMw: nextNationalRes.liveGenerationMw,
            forecastMw: nextNationalRes.forecastMw,
            deviationMw: nextNationalRes.deviationMw,
          },
          ptf: ps,
        });
      }

      if (matchedPairs.length > 0) {
        matchedPairs.sort((a, b) => a.res.sortTs - b.res.sortTs);
        const best = matchedPairs[matchedPairs.length - 1];
        const matchedTotalMw = best.res.totalGenerationMw ?? nextNationalRes.totalGenerationMw;
        const matchedWindSharePct =
          matchedTotalMw && matchedTotalMw > 0
            ? Number(((best.res.liveGenerationMw / matchedTotalMw) * 100).toFixed(1))
            : nextNationalRes.windSharePct;

        nextNationalRes = {
          ...nextNationalRes,
          liveGenerationMw: best.res.liveGenerationMw,
          totalGenerationMw: matchedTotalMw,
          windSharePct: matchedWindSharePct,
          forecastMw: best.res.forecastMw,
          deviationMw: best.res.deviationMw,
          observedAt: best.res.slotKey,
          matchedPtfTryPerMWh: best.ptf.tryPerMWh,
          matchedPtfUsdPerMWh: best.ptf.usdPerMWh,
          matchedSlotKey: best.res.slotKey,
          matchedHourCount: matchedPairs.length,
          usedLatestPtfFallback: false,
          ptfObservedAt: best.ptf.slotKey,
        };

        nextPtf = {
          ...nextPtf,
          tryPerMWh: best.ptf.tryPerMWh,
          usdPerMWh: best.ptf.usdPerMWh,
          eurPerMWh: best.ptf.eurPerMWh ?? nextPtf.eurPerMWh,
          observedAt: best.ptf.slotKey,
        };

        dateMatch = {
          status: 'exact_match',
          matchedSlotKey: best.res.slotKey,
          matchedHourCount: matchedPairs.length,
          ptfSlotKey: best.ptf.slotKey,
          resSlotKey: best.res.slotKey,
          latestPtfSlotKey,
          latestResSlotKey,
        };
      } else {
        // Unmatched hours / non-overlapping date ranges -> fallback to latest valid PTF without error
        const fallbackLiveMw = latestResSlot?.liveGenerationMw ?? nextNationalRes.liveGenerationMw;
        const fallbackTotalMw = latestResSlot?.totalGenerationMw ?? nextNationalRes.totalGenerationMw;
        nextNationalRes = {
          ...nextNationalRes,
          liveGenerationMw: fallbackLiveMw,
          totalGenerationMw: fallbackTotalMw,
          windSharePct:
            fallbackTotalMw && fallbackTotalMw > 0
              ? Number(((fallbackLiveMw / fallbackTotalMw) * 100).toFixed(1))
              : nextNationalRes.windSharePct,
          forecastMw: latestResSlot?.forecastMw ?? nextNationalRes.forecastMw,
          deviationMw: latestResSlot?.deviationMw ?? nextNationalRes.deviationMw,
          observedAt: latestResSlotKey,
          matchedPtfTryPerMWh: nextPtf.tryPerMWh,
          matchedPtfUsdPerMWh: nextPtf.usdPerMWh,
          matchedSlotKey: null,
          matchedHourCount: 0,
          usedLatestPtfFallback: true,
          ptfObservedAt: latestPtfSlotKey,
        };

        dateMatch = {
          status: 'latest_ptf_fallback',
          matchedSlotKey: null,
          matchedHourCount: 0,
          ptfSlotKey: latestPtfSlotKey,
          resSlotKey: latestResSlotKey,
          latestPtfSlotKey,
          latestResSlotKey,
        };
      }
    } else {
      // Only RES uploaded
      const soloLiveMw = latestResSlot?.liveGenerationMw ?? nextNationalRes.liveGenerationMw;
      const soloTotalMw = latestResSlot?.totalGenerationMw ?? nextNationalRes.totalGenerationMw;
      nextNationalRes = {
        ...nextNationalRes,
        liveGenerationMw: soloLiveMw,
        totalGenerationMw: soloTotalMw,
        windSharePct:
          soloTotalMw && soloTotalMw > 0
            ? Number(((soloLiveMw / soloTotalMw) * 100).toFixed(1))
            : nextNationalRes.windSharePct,
        forecastMw: latestResSlot?.forecastMw ?? nextNationalRes.forecastMw,
        deviationMw: latestResSlot?.deviationMw ?? nextNationalRes.deviationMw,
        observedAt: latestResSlotKey,
        matchedPtfTryPerMWh: undefined,
        matchedPtfUsdPerMWh: undefined,
        matchedSlotKey: null,
        matchedHourCount: 0,
        usedLatestPtfFallback: false,
        ptfObservedAt: null,
      };
      dateMatch = {
        status: 'res_only',
        matchedSlotKey: null,
        matchedHourCount: 0,
        ptfSlotKey: null,
        resSlotKey: latestResSlotKey,
        latestPtfSlotKey: null,
        latestResSlotKey,
      };
    }
  }

  // 2) Reconcile plant-level farms[] with PTF slots
  if (nextFarms.length > 0 && nextPtf) {
    let plantMatchedCount = 0;
    let latestPlantMatchedPair: { slotKey: string; sortTs: number; ptf: EpiasPtfSlotRecord } | null =
      null;
    let latestPlantResSlotKey: string | null = null;
    let latestPlantResTs = -1;

    nextFarms = nextFarms.map((farm) => {
      const fSlots = farm.hourlySlots ? [...farm.hourlySlots] : [];
      fSlots.sort((a, b) => a.sortTs - b.sortTs);
      const latestFSlot = fSlots.length > 0 ? fSlots[fSlots.length - 1] : null;
      if (latestFSlot && latestFSlot.sortTs > latestPlantResTs) {
        latestPlantResTs = latestFSlot.sortTs;
        latestPlantResSlotKey = latestFSlot.slotKey;
      } else if (!latestPlantResSlotKey && farm.observedAt) {
        latestPlantResSlotKey = farm.observedAt;
      }

      const matchedFarmPairs: Array<{ slot: ManualFarmSlotRecord; ptf: EpiasPtfSlotRecord }> = [];
      for (const fs of fSlots) {
        const ps = ptfSlotMap.get(fs.slotKey);
        if (ps) {
          matchedFarmPairs.push({ slot: fs, ptf: ps });
        }
      }

      if (matchedFarmPairs.length > 0) {
        matchedFarmPairs.sort((a, b) => a.slot.sortTs - b.slot.sortTs);
        const best = matchedFarmPairs[matchedFarmPairs.length - 1];
        plantMatchedCount = Math.max(plantMatchedCount, matchedFarmPairs.length);
        if (!latestPlantMatchedPair || best.slot.sortTs > latestPlantMatchedPair.sortTs) {
          latestPlantMatchedPair = {
            slotKey: best.slot.slotKey,
            sortTs: best.slot.sortTs,
            ptf: best.ptf,
          };
        }
        const livePowerMW = best.slot.livePowerMW ?? farm.livePowerMW;
        const estimatedHourlyRevenueTry =
          best.slot.estimatedHourlyRevenueTry ??
          (livePowerMW !== undefined
            ? Number((livePowerMW * best.ptf.tryPerMWh).toFixed(2))
            : farm.estimatedHourlyRevenueTry);

        return {
          ...farm,
          livePowerMW,
          forecastMW: best.slot.forecastMW ?? farm.forecastMW,
          windSpeed100mMs: best.slot.windSpeed100mMs ?? farm.windSpeed100mMs,
          priceTryPerMWh: best.ptf.tryPerMWh,
          priceUsdPerMWh: best.ptf.usdPerMWh,
          estimatedHourlyRevenueTry,
          observedAt: best.slot.slotKey,
          matchedSlotKey: best.slot.slotKey,
          usedLatestPtfFallback: false,
        };
      }

      // Direct observedAt string match when hourlySlots not populated
      if (farm.observedAt && ptfSlotMap.has(farm.observedAt)) {
        const ps = ptfSlotMap.get(farm.observedAt)!;
        plantMatchedCount = Math.max(plantMatchedCount, 1);
        if (!latestPlantMatchedPair || ps.sortTs > latestPlantMatchedPair.sortTs) {
          latestPlantMatchedPair = { slotKey: farm.observedAt, sortTs: ps.sortTs, ptf: ps };
        }
        const estimatedHourlyRevenueTry =
          farm.estimatedHourlyRevenueTry ??
          (farm.livePowerMW !== undefined
            ? Number((farm.livePowerMW * ps.tryPerMWh).toFixed(2))
            : undefined);
        return {
          ...farm,
          priceTryPerMWh: ps.tryPerMWh,
          priceUsdPerMWh: ps.usdPerMWh,
          estimatedHourlyRevenueTry,
          matchedSlotKey: farm.observedAt,
          usedLatestPtfFallback: false,
        };
      }

      // Fallback to latest valid PTF without error
      const livePowerMW = latestFSlot?.livePowerMW ?? farm.livePowerMW;
      const tryP = fallbackTry ?? nextPtf!.tryPerMWh;
      const usdP = fallbackUsd ?? nextPtf!.usdPerMWh;
      const estimatedHourlyRevenueTry =
        latestFSlot?.estimatedHourlyRevenueTry ??
        farm.estimatedHourlyRevenueTry ??
        (livePowerMW !== undefined ? Number((livePowerMW * tryP).toFixed(2)) : undefined);

      return {
        ...farm,
        livePowerMW,
        forecastMW: latestFSlot?.forecastMW ?? farm.forecastMW,
        priceTryPerMWh: tryP,
        priceUsdPerMWh: usdP,
        estimatedHourlyRevenueTry,
        observedAt: latestFSlot?.slotKey ?? farm.observedAt ?? null,
        matchedSlotKey: null,
        usedLatestPtfFallback: true,
      };
    });

    // If there was no National RES, derive dateMatch from plant-level RES + PTF
    if (!dateMatch) {
      if (latestPlantMatchedPair) {
        const matched = latestPlantMatchedPair as {
          slotKey: string;
          sortTs: number;
          ptf: EpiasPtfSlotRecord;
        };
        nextPtf = {
          ...nextPtf,
          tryPerMWh: matched.ptf.tryPerMWh,
          usdPerMWh: matched.ptf.usdPerMWh,
          eurPerMWh: matched.ptf.eurPerMWh ?? nextPtf.eurPerMWh,
          observedAt: matched.ptf.slotKey,
        };
        dateMatch = {
          status: 'exact_match',
          matchedSlotKey: matched.slotKey,
          matchedHourCount: plantMatchedCount,
          ptfSlotKey: matched.ptf.slotKey,
          resSlotKey: matched.slotKey,
          latestPtfSlotKey,
          latestResSlotKey: latestPlantResSlotKey,
        };
      } else {
        dateMatch = {
          status: 'latest_ptf_fallback',
          matchedSlotKey: null,
          matchedHourCount: 0,
          ptfSlotKey: latestPtfSlotKey,
          resSlotKey: latestPlantResSlotKey,
          latestPtfSlotKey,
          latestResSlotKey: latestPlantResSlotKey,
        };
      }
    }
  } else if (!dateMatch) {
    if (nextPtf) {
      dateMatch = {
        status: 'ptf_only',
        matchedSlotKey: null,
        matchedHourCount: 0,
        ptfSlotKey: latestPtfSlotKey,
        resSlotKey: null,
        latestPtfSlotKey,
        latestResSlotKey: null,
      };
    } else if (nextFarms.length > 0) {
      const latestObs =
        nextFarms.map((f) => f.observedAt).filter((v): v is string => Boolean(v))[0] ?? null;
      dateMatch = {
        status: 'res_only',
        matchedSlotKey: null,
        matchedHourCount: 0,
        ptfSlotKey: null,
        resSlotKey: latestObs,
        latestPtfSlotKey: null,
        latestResSlotKey: latestObs,
      };
    }
  }

  return {
    ptf: nextPtf,
    nationalRes: nextNationalRes,
    farms: nextFarms,
    dateMatch,
  };
}

/**
 * Merges two uploaded manual files intelligently so uploading an EPİAŞ PTF CSV
 * and an EPİAŞ RES Generation CSV (either together via `multiple` or one-by-one)
 * preserves both datasets and reconciles them on common DD.MM.YYYY HH:MM slots.
 */
export function mergeManualMarketData(
  existing: ManualMarketData | null,
  incoming: ManualMarketData
): ManualMarketData {
  if (!existing) {
    const reconciled = reconcileEpiasDateHourMatching(
      incoming.ptf ?? null,
      incoming.nationalRes ?? null,
      incoming.farms
    );
    return {
      ...incoming,
      ptfFileName: incoming.ptfFileName ?? (reconciled.ptf ? incoming.fileName : null),
      resFileName:
        incoming.resFileName ??
        (reconciled.nationalRes || reconciled.farms.length > 0 ? incoming.fileName : null),
      defaultPriceUsdPerMWh: reconciled.ptf?.usdPerMWh ?? incoming.defaultPriceUsdPerMWh,
      defaultPriceTryPerMWh: reconciled.ptf?.tryPerMWh ?? incoming.defaultPriceTryPerMWh,
      ptf: reconciled.ptf,
      nationalRes: reconciled.nationalRes,
      farms: reconciled.farms,
      dateMatch: reconciled.dateMatch,
    };
  }

  const incomingHasPtf = Boolean(incoming.ptf);
  const incomingHasNatRes = Boolean(incoming.nationalRes);
  const incomingHasFarms = incoming.farms.length > 0;
  const incomingHasRes = incomingHasNatRes || incomingHasFarms;

  const nextPtf = incomingHasPtf ? (incoming.ptf ?? null) : (existing.ptf ?? null);
  const nextPtfFileName = incomingHasPtf
    ? (incoming.ptfFileName ?? incoming.fileName)
    : (existing.ptfFileName ?? (existing.ptf ? existing.ptf.fileName ?? existing.fileName : null));

  let nextNationalRes = existing.nationalRes ?? null;
  let nextFarms = existing.farms;
  let nextResFileName =
    existing.resFileName ??
    (existing.nationalRes || existing.farms.length > 0
      ? (existing.nationalRes?.fileName ?? existing.fileName)
      : null);

  if (incomingHasRes) {
    // Replace the uploaded RES dataset while preserving PTF
    nextNationalRes = incomingHasNatRes ? (incoming.nationalRes ?? null) : (incomingHasFarms ? null : existing.nationalRes ?? null);
    nextFarms = incomingHasFarms ? incoming.farms : (incomingHasNatRes ? [] : existing.farms);
    nextResFileName = incoming.resFileName ?? incoming.fileName;
  }

  const reconciled = reconcileEpiasDateHourMatching(nextPtf, nextNationalRes, nextFarms);

  const uniqueFileNames = Array.from(
    new Set([nextPtfFileName, nextResFileName].filter((v): v is string => Boolean(v)))
  );
  const combinedFileName =
    uniqueFileNames.length > 0 ? uniqueFileNames.join(' + ') : incoming.fileName;

  const hasPtf = Boolean(reconciled.ptf);
  const hasRes = Boolean(reconciled.nationalRes) || reconciled.farms.length > 0;
  const formatKind: ManualMarketFormatKind =
    hasPtf && hasRes
      ? 'epias_combined'
      : hasPtf
        ? 'epias_ptf'
        : reconciled.nationalRes
          ? 'epias_res_national'
          : reconciled.farms.length > 0
            ? incoming.formatKind ?? existing.formatKind ?? 'epias_res_plant'
            : incoming.formatKind ?? 'generic';

  return {
    fileName: combinedFileName,
    ptfFileName: nextPtfFileName,
    resFileName: nextResFileName,
    loadedAtIso: incoming.loadedAtIso,
    formatKind,
    defaultPriceUsdPerMWh:
      reconciled.ptf?.usdPerMWh ?? incoming.defaultPriceUsdPerMWh ?? existing.defaultPriceUsdPerMWh,
    defaultPriceTryPerMWh:
      reconciled.ptf?.tryPerMWh ?? incoming.defaultPriceTryPerMWh ?? existing.defaultPriceTryPerMWh,
    ptf: reconciled.ptf,
    nationalRes: reconciled.nationalRes,
    farms: reconciled.farms,
    dateMatch: reconciled.dateMatch,
  };
}

function pickKeyFromObject(obj: Record<string, unknown>, candidates: string[]): unknown {
  for (const key of candidates) {
    if (key in obj && obj[key] !== undefined && obj[key] !== null && obj[key] !== '') {
      return obj[key];
    }
  }
  // Fallback normalized key lookup for Turkish headers inside JSON (e.g. "PTF (TL/MWh)", "Üretim(MW)")
  const normalizedCandidates = new Set(candidates.map(normalizeHeaderCompact));
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    if (normalizedCandidates.has(normalizeHeaderCompact(k))) {
      return v;
    }
  }
  return undefined;
}

function buildPtfSummary(
  rows: Array<{
    tryVal?: number;
    usdVal?: number;
    eurVal?: number;
    observedAt?: string | null;
    slotKey?: string | null;
    sortTs?: number | null;
  }>,
  usdToTry: number,
  source: 'epias_file' | 'epias_proxy',
  fileName?: string
): EpiasPtfData | null {
  const valid = rows.filter(
    (r) =>
      (typeof r.tryVal === 'number' && Number.isFinite(r.tryVal) && r.tryVal >= 0) ||
      (typeof r.usdVal === 'number' && Number.isFinite(r.usdVal) && r.usdVal >= 0)
  );
  if (valid.length === 0) return null;

  const normalized = valid.map((r) => {
    const tryPerMWh =
      r.tryVal !== undefined
        ? Number(r.tryVal.toFixed(2))
        : Number(((r.usdVal ?? 0) * usdToTry).toFixed(2));
    const usdPerMWh =
      r.usdVal !== undefined
        ? Number(r.usdVal.toFixed(2))
        : Number((tryPerMWh / usdToTry).toFixed(2));
    const eurPerMWh = r.eurVal !== undefined ? Number(r.eurVal.toFixed(2)) : undefined;
    const slotParsed =
      r.slotKey && typeof r.sortTs === 'number'
        ? { slotKey: r.slotKey, sortTs: r.sortTs }
        : r.observedAt
          ? normalizeDateHourSlot(r.observedAt)
          : null;
    return {
      tryPerMWh,
      usdPerMWh,
      eurPerMWh,
      observedAt: slotParsed?.slotKey ?? r.observedAt ?? null,
      slotKey: slotParsed?.slotKey ?? null,
      sortTs: slotParsed?.sortTs ?? null,
    };
  });

  const hourlySlotMap = new Map<string, EpiasPtfSlotRecord>();
  for (const item of normalized) {
    if (item.slotKey && item.sortTs !== null) {
      hourlySlotMap.set(item.slotKey, {
        slotKey: item.slotKey,
        sortTs: item.sortTs,
        tryPerMWh: item.tryPerMWh,
        usdPerMWh: item.usdPerMWh,
        eurPerMWh: item.eurPerMWh,
      });
    }
  }
  const hourlySlots = Array.from(hourlySlotMap.values()).sort((a, b) => a.sortTs - b.sortTs);

  // Pick chronologically latest valid PTF row when timestamps exist, else last row
  const latest =
    hourlySlots.length > 0
      ? {
          tryPerMWh: hourlySlots[hourlySlots.length - 1].tryPerMWh,
          usdPerMWh: hourlySlots[hourlySlots.length - 1].usdPerMWh,
          eurPerMWh: hourlySlots[hourlySlots.length - 1].eurPerMWh,
          observedAt: hourlySlots[hourlySlots.length - 1].slotKey,
        }
      : normalized[normalized.length - 1];

  const avgTry = Number(
    (normalized.reduce((s, r) => s + r.tryPerMWh, 0) / normalized.length).toFixed(2)
  );
  const avgUsd = Number(
    (normalized.reduce((s, r) => s + r.usdPerMWh, 0) / normalized.length).toFixed(2)
  );

  return {
    tryPerMWh: latest.tryPerMWh,
    usdPerMWh: latest.usdPerMWh,
    eurPerMWh: latest.eurPerMWh,
    observedAt: latest.observedAt,
    latestTryPerMWh: latest.tryPerMWh,
    latestUsdPerMWh: latest.usdPerMWh,
    latestObservedAt: latest.observedAt,
    averageTryPerMWh: avgTry,
    averageUsdPerMWh: avgUsd,
    rowCount: normalized.length,
    hourlySlots: hourlySlots.length > 0 ? hourlySlots : undefined,
    source,
    fileName,
  };
}

function buildNationalResSummary(
  rows: Array<{
    genMw: number;
    totalMw?: number;
    forecastMw?: number;
    observedAt?: string | null;
    slotKey?: string | null;
    sortTs?: number | null;
  }>,
  source: 'epias_file' | 'epias_proxy',
  fileName?: string
): EpiasNationalResData | null {
  if (rows.length === 0) return null;

  const avgGenMw = Number(
    (rows.reduce((sum, r) => sum + r.genMw, 0) / rows.length).toFixed(1)
  );
  const peakGenMw = Number(
    rows.reduce((max, r) => Math.max(max, r.genMw), 0).toFixed(1)
  );

  const slotMap = new Map<string, EpiasResSlotRecord>();
  for (const r of rows) {
    const slotParsed =
      r.slotKey && typeof r.sortTs === 'number'
        ? { slotKey: r.slotKey, sortTs: r.sortTs }
        : r.observedAt
          ? normalizeDateHourSlot(r.observedAt)
          : null;
    if (slotParsed) {
      const liveGen = Number(r.genMw.toFixed(2));
      const totalGen =
        r.totalMw !== undefined && r.totalMw > 0 ? Number(r.totalMw.toFixed(2)) : undefined;
      const fc = r.forecastMw !== undefined ? Number(r.forecastMw.toFixed(2)) : undefined;
      slotMap.set(slotParsed.slotKey, {
        slotKey: slotParsed.slotKey,
        sortTs: slotParsed.sortTs,
        liveGenerationMw: liveGen,
        totalGenerationMw: totalGen,
        forecastMw: fc,
        deviationMw: fc !== undefined ? Number((liveGen - fc).toFixed(2)) : undefined,
      });
    }
  }

  const hourlySlots = Array.from(slotMap.values()).sort((a, b) => a.sortTs - b.sortTs);

  if (hourlySlots.length > 0) {
    const latest = hourlySlots[hourlySlots.length - 1];
    const windSharePct =
      latest.totalGenerationMw && latest.totalGenerationMw > 0
        ? Number(((latest.liveGenerationMw / latest.totalGenerationMw) * 100).toFixed(1))
        : undefined;
    return {
      liveGenerationMw: latest.liveGenerationMw,
      totalGenerationMw: latest.totalGenerationMw,
      windSharePct,
      averageGenerationMw: avgGenMw,
      peakGenerationMw: peakGenMw,
      forecastMw: latest.forecastMw,
      deviationMw: latest.deviationMw,
      observedAt: latest.slotKey,
      rowCount: rows.length,
      hourlySlots,
      source,
      fileName,
    };
  }

  const latest = rows[rows.length - 1];
  const liveGen = Number(latest.genMw.toFixed(2));
  const totalGen =
    latest.totalMw !== undefined && latest.totalMw > 0
      ? Number(latest.totalMw.toFixed(2))
      : undefined;
  const fc = latest.forecastMw !== undefined ? Number(latest.forecastMw.toFixed(2)) : undefined;
  return {
    liveGenerationMw: liveGen,
    totalGenerationMw: totalGen,
    windSharePct:
      totalGen && totalGen > 0 ? Number(((liveGen / totalGen) * 100).toFixed(1)) : undefined,
    averageGenerationMw: avgGenMw,
    peakGenerationMw: peakGenMw,
    forecastMw: fc,
    deviationMw: fc !== undefined ? Number((liveGen - fc).toFixed(2)) : undefined,
    observedAt: latest.observedAt ?? null,
    rowCount: rows.length,
    source,
    fileName,
  };
}

function upsertFarmOverrideWithSlot(
  map: Map<string, ManualFarmOverride>,
  normKey: string,
  incoming: ManualFarmOverride,
  slotParsed: { slotKey: string; sortTs: number } | null
): void {
  const existing = map.get(normKey);
  const newSlot: ManualFarmSlotRecord | null = slotParsed
    ? {
        slotKey: slotParsed.slotKey,
        sortTs: slotParsed.sortTs,
        livePowerMW: incoming.livePowerMW,
        forecastMW: incoming.forecastMW,
        windSpeed100mMs: incoming.windSpeed100mMs,
        priceUsdPerMWh: incoming.priceUsdPerMWh,
        priceTryPerMWh: incoming.priceTryPerMWh,
        estimatedHourlyRevenueTry: incoming.estimatedHourlyRevenueTry,
      }
    : null;

  if (!existing) {
    map.set(normKey, {
      ...incoming,
      hourlySlots: newSlot ? [newSlot] : undefined,
    });
    return;
  }

  const slotMap = new Map<string, ManualFarmSlotRecord>();
  for (const s of existing.hourlySlots ?? []) {
    slotMap.set(s.slotKey, s);
  }
  if (newSlot) {
    slotMap.set(newSlot.slotKey, newSlot);
  }
  const mergedSlots = Array.from(slotMap.values()).sort((a, b) => a.sortTs - b.sortTs);
  const latestSlot = mergedSlots.length > 0 ? mergedSlots[mergedSlots.length - 1] : null;

  map.set(normKey, {
    ...existing,
    ...incoming,
    capacityMw: incoming.capacityMw ?? existing.capacityMw,
    livePowerMW: latestSlot?.livePowerMW ?? incoming.livePowerMW ?? existing.livePowerMW,
    forecastMW: latestSlot?.forecastMW ?? incoming.forecastMW ?? existing.forecastMW,
    windSpeed100mMs:
      latestSlot?.windSpeed100mMs ?? incoming.windSpeed100mMs ?? existing.windSpeed100mMs,
    priceUsdPerMWh:
      latestSlot?.priceUsdPerMWh ?? incoming.priceUsdPerMWh ?? existing.priceUsdPerMWh,
    priceTryPerMWh:
      latestSlot?.priceTryPerMWh ?? incoming.priceTryPerMWh ?? existing.priceTryPerMWh,
    estimatedHourlyRevenueTry:
      latestSlot?.estimatedHourlyRevenueTry ??
      incoming.estimatedHourlyRevenueTry ??
      existing.estimatedHourlyRevenueTry,
    observedAt: latestSlot?.slotKey ?? incoming.observedAt ?? existing.observedAt,
    hourlySlots: mergedSlots.length > 0 ? mergedSlots : undefined,
  });
}

/**
 * Parses user-uploaded JSON or CSV files, auto-recognizing:
 *  - Original EPİAŞ Şeffaflık Platformu PTF files (TR/EN, ';' or ',' delimiters, Turkish number formatting)
 *  - Original EPİAŞ RES / Real-time Generation & Forecast files (Turkey-wide or powerPlantName-level)
 *  - Standard AeroVise CSV/JSON market override files (name,generation_mwh,price_usd_mwh,wind_speed_ms)
 */
export function parseManualMarketFile(
  rawText: string,
  fileName: string,
  options?: { usdToTry?: number }
): { ok: true; data: ManualMarketData } | { ok: false; error: string } {
  const cleanedRaw = rawText.replace(/^\uFEFF/, '').trim();
  if (!cleanedRaw) {
    return { ok: false, error: 'Dosya boş.' };
  }

  const usdToTry = getSafeUsdToTry(options?.usdToTry);
  const lowerName = fileName.toLowerCase();
  const looksJson =
    lowerName.endsWith('.json') || cleanedRaw.startsWith('{') || cleanedRaw.startsWith('[');

  if (looksJson) {
    try {
      const parsed = JSON.parse(cleanedRaw) as unknown;

      // Support direct EPİAŞ proxy-style JSON objects as uploaded files too
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const obj = parsed as Record<string, unknown>;
        const hasExplicitEpiasProxyKeys =
          'ptf_try_mwh' in obj ||
          'ptf_usd_mwh' in obj ||
          'national_res_mw' in obj ||
          'forecast_mw' in obj ||
          (Array.isArray(obj.farms) &&
            obj.farms.some(
              (f) =>
                f &&
                typeof f === 'object' &&
                ('live_generation_mwh' in f ||
                  'estimated_hourly_revenue_try' in f ||
                  'capacity_mw' in f)
            ));
        if (hasExplicitEpiasProxyKeys) {
          const proxyParsed = parseMarketProxyResponse(parsed, usdToTry, 'epias_file', fileName);
          if (proxyParsed && proxyParsed.kind === 'epias_batch') {
            const hasPtf = Boolean(proxyParsed.ptf);
            const hasNat = Boolean(proxyParsed.nationalRes);
            const hasFarms = proxyParsed.farms.length > 0;
            const formatKind: ManualMarketFormatKind =
              hasPtf && (hasNat || hasFarms)
                ? 'epias_combined'
                : hasPtf
                  ? 'epias_ptf'
                  : hasFarms
                    ? 'epias_res_plant'
                    : 'epias_res_national';
            const reconciled = reconcileEpiasDateHourMatching(
              proxyParsed.ptf ?? null,
              proxyParsed.nationalRes ?? null,
              proxyParsed.farms
            );
            return {
              ok: true,
              data: {
                fileName,
                ptfFileName: hasPtf ? fileName : null,
                resFileName: hasNat || hasFarms ? fileName : null,
                loadedAtIso: new Date().toISOString(),
                formatKind,
                defaultPriceUsdPerMWh:
                  reconciled.ptf?.usdPerMWh ?? toFiniteNumber(obj.priceUsdPerMWh),
                defaultPriceTryPerMWh: reconciled.ptf?.tryPerMWh,
                ptf: reconciled.ptf,
                nationalRes: reconciled.nationalRes,
                farms: reconciled.farms,
                dateMatch: reconciled.dateMatch,
              },
            };
          }
        }
      }

      let defaultPriceUsdPerMWh: number | undefined;
      let defaultPriceTryPerMWh: number | undefined;
      let rawList: unknown[] = [];

      if (Array.isArray(parsed)) {
        rawList = parsed;
      } else if (parsed && typeof parsed === 'object') {
        const obj = parsed as Record<string, unknown>;
        defaultPriceUsdPerMWh =
          toFiniteNumber(obj.ptf_usd_mwh) ??
          toFiniteNumber(obj.priceUsdPerMWh) ??
          toFiniteNumber(obj.price_usd_mwh) ??
          toFiniteNumber(obj.ptfUsdPerMWh) ??
          toFiniteNumber(obj.priceUsd);
        defaultPriceTryPerMWh =
          toFiniteNumber(obj.ptf_try_mwh) ??
          toFiniteNumber(obj.priceTryPerMWh) ??
          toFiniteNumber(obj.ptfTryPerMWh);

        const genericTopPrice = toFiniteNumber(obj.price);
        if (genericTopPrice !== undefined) {
          if (defaultPriceUsdPerMWh !== undefined || genericTopPrice > 400) {
            defaultPriceTryPerMWh = defaultPriceTryPerMWh ?? genericTopPrice;
          } else {
            defaultPriceUsdPerMWh = genericTopPrice;
          }
        }

        const body =
          obj.body && typeof obj.body === 'object' && !Array.isArray(obj.body)
            ? (obj.body as Record<string, unknown>)
            : null;

        if (Array.isArray(obj.farms)) rawList = obj.farms;
        else if (Array.isArray(obj.plants)) rawList = obj.plants;
        else if (Array.isArray(obj.items)) rawList = obj.items;
        else if (Array.isArray(obj.data)) rawList = obj.data;
        else if (Array.isArray(obj.content)) rawList = obj.content;
        else if (body) {
          for (const key of [
            'mcpList',
            'items',
            'realtimeGenerationList',
            'windPowerGenerationList',
            'generationList',
            'data',
          ]) {
            if (Array.isArray(body[key])) {
              rawList = body[key] as unknown[];
              break;
            }
          }
        }
      }

      const farmsByKey = new Map<string, ManualFarmOverride>();
      const farmsList: ManualFarmOverride[] = [];
      const ptfRows: Array<{
        tryVal?: number;
        usdVal?: number;
        eurVal?: number;
        observedAt?: string | null;
        slotKey?: string | null;
        sortTs?: number | null;
      }> = [];
      const nationalResRows: Array<{
        genMw: number;
        forecastMw?: number;
        observedAt?: string | null;
        slotKey?: string | null;
        sortTs?: number | null;
      }> = [];
      let detectedEpiasPtfKeys = false;
      let detectedEpiasResKeys = false;

      for (const item of rawList) {
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;

        const rawDateVal = pickKeyFromObject(row, ['Tarih', 'date', 'tarih']);
        const rawHourVal = pickKeyFromObject(row, ['Saat', 'hour', 'time', 'saat']);
        const slotParsed = normalizeDateHourSlot(rawDateVal, rawHourVal);
        const observedAt = slotParsed?.slotKey ?? combineDateAndHour(rawDateVal, rawHourVal);

        const plantNameRaw = pickKeyFromObject(row, [
          'powerPlantName',
          'power_plant_name',
          'Santral Adı',
          'santralAdi',
          'Üretim Tesisi',
          'name',
          'n',
          'santral',
          'farm',
          'plant',
          'organizationName',
        ]);
        const name = typeof plantNameRaw === 'string' ? plantNameRaw.trim() : '';

        const capacityMw = toFiniteNumber(
          pickKeyFromObject(row, ['capacity_mw', 'capacityMw', 'installedCapacity', 'kuruluGuc'])
        );

        const explicitGenMw = toFiniteNumber(
          pickKeyFromObject(row, [
            'Üretim(MW)',
            'Üretim (MW)',
            'Üretim (MWh)',
            'Gerçekleşen Üretim (MW)',
            'live_generation_mwh',
            'livePowerMW',
            'generationMWh',
            'generation_mwh',
            'generation',
            'power_mw',
            'mw',
            'uretim',
          ])
        );

        const forecastMW = toFiniteNumber(
          pickKeyFromObject(row, [
            'Tahmin(MW)',
            'Tahmin (MW)',
            'Tahmin (MWh)',
            'forecast_mw',
            'forecastMw',
            'forecast',
            'tahmin',
          ])
        );

        const explicitWindSpeed = toFiniteNumber(
          pickKeyFromObject(row, ['windSpeed100mMs', 'wind_speed_100m', 'wind_speed_ms'])
        );
        const ruzgarOrWindVal = toFiniteNumber(
          pickKeyFromObject(row, ['Rüzgar', 'Rüzgar (MWh)', 'Rüzgar (MW)', 'ruzgar', 'wind'])
        );
        const hasRuzgarKey =
          pickKeyFromObject(row, ['Rüzgar', 'Rüzgar (MWh)', 'Rüzgar (MW)', 'ruzgar']) !== undefined;
        const hasEpiasDateOrTotal =
          Boolean(observedAt) ||
          pickKeyFromObject(row, ['total', 'Toplam', 'Toplam (MWh)', 'naturalGas', 'solar']) !==
            undefined ||
          forecastMW !== undefined;

        let livePowerMW = explicitGenMw;
        let windSpeed100mMs = explicitWindSpeed;

        if (ruzgarOrWindVal !== undefined) {
          if (
            explicitGenMw === undefined &&
            (hasRuzgarKey || hasEpiasDateOrTotal || ruzgarOrWindVal > 35)
          ) {
            livePowerMW = ruzgarOrWindVal;
            detectedEpiasResKeys = true;
          } else if (windSpeed100mMs === undefined) {
            windSpeed100mMs = ruzgarOrWindVal;
          }
        }

        if (
          pickKeyFromObject(row, [
            'powerPlantName',
            'Üretim(MW)',
            'Üretim (MW)',
            'Tahmin(MW)',
            'Tahmin (MW)',
          ]) !== undefined
        ) {
          detectedEpiasResKeys = true;
        }

        const ptfTryVal = toFiniteNumber(
          pickKeyFromObject(row, [
            'PTF (TL/MWh)',
            'PTF (TRY/MWh)',
            'ptf_try_mwh',
            'ptfTryMWh',
            'priceTry',
            'price_try_mwh',
          ])
        );
        const ptfUsdVal = toFiniteNumber(
          pickKeyFromObject(row, [
            'PTF (USD/MWh)',
            'ptf_usd_mwh',
            'ptfUsdMWh',
            'priceUsd',
            'price_usd_mwh',
            'priceUsdPerMWh',
          ])
        );
        const ptfEurVal = toFiniteNumber(
          pickKeyFromObject(row, ['PTF (EUR/MWh)', 'priceEur', 'ptf_eur_mwh'])
        );
        const genericPrice = toFiniteNumber(pickKeyFromObject(row, ['price', 'ptf', 'fiyat']));

        let rowTryPrice = ptfTryVal;
        let rowUsdPrice = ptfUsdVal;
        if (genericPrice !== undefined) {
          if (
            ptfUsdVal !== undefined ||
            ptfEurVal !== undefined ||
            genericPrice > 400 ||
            (Boolean(observedAt) && !name && explicitGenMw === undefined)
          ) {
            rowTryPrice = rowTryPrice ?? genericPrice;
            detectedEpiasPtfKeys = true;
          } else {
            rowUsdPrice = rowUsdPrice ?? genericPrice;
          }
        }
        if (
          ptfTryVal !== undefined ||
          pickKeyFromObject(row, ['PTF (USD/MWh)', 'priceUsd']) !== undefined
        ) {
          detectedEpiasPtfKeys = true;
        }

        if (rowTryPrice !== undefined || rowUsdPrice !== undefined) {
          ptfRows.push({
            tryVal: rowTryPrice,
            usdVal: rowUsdPrice,
            eurVal: ptfEurVal,
            observedAt,
            slotKey: slotParsed?.slotKey ?? null,
            sortTs: slotParsed?.sortTs ?? null,
          });
        }

        const estimatedHourlyRevenueTry = toFiniteNumber(
          pickKeyFromObject(row, ['estimated_hourly_revenue_try', 'hourlyRevenueTry'])
        );

        if (name) {
          const override: ManualFarmOverride = {
            name,
            capacityMw,
            livePowerMW,
            forecastMW,
            windSpeed100mMs,
            priceUsdPerMWh:
              rowUsdPrice ??
              (rowTryPrice !== undefined ? Number((rowTryPrice / usdToTry).toFixed(2)) : undefined),
            priceTryPerMWh: rowTryPrice,
            estimatedHourlyRevenueTry,
            observedAt,
          };
          const normKey = normalizeNameForMatch(name);
          if (normKey) {
            upsertFarmOverrideWithSlot(farmsByKey, normKey, override, slotParsed);
          } else {
            farmsList.push(override);
          }
        } else if (livePowerMW !== undefined) {
          if (detectedEpiasResKeys || hasEpiasDateOrTotal || livePowerMW > 200) {
            nationalResRows.push({
              genMw: livePowerMW,
              forecastMw: forecastMW,
              observedAt,
              slotKey: slotParsed?.slotKey ?? null,
              sortTs: slotParsed?.sortTs ?? null,
            });
          } else {
            farmsList.push({
              name: '*',
              capacityMw,
              livePowerMW,
              forecastMW,
              windSpeed100mMs,
              priceUsdPerMWh:
                rowUsdPrice ??
                (rowTryPrice !== undefined ? Number((rowTryPrice / usdToTry).toFixed(2)) : undefined),
              priceTryPerMWh: rowTryPrice,
              estimatedHourlyRevenueTry,
              observedAt,
            });
          }
        } else if (windSpeed100mMs !== undefined) {
          farmsList.push({
            name: '*',
            windSpeed100mMs,
            priceUsdPerMWh: rowUsdPrice,
            priceTryPerMWh: rowTryPrice,
            observedAt,
          });
        }
      }

      const rawFarms = [...Array.from(farmsByKey.values()), ...farmsList];

      let rawPtf: EpiasPtfData | null = null;
      if (detectedEpiasPtfKeys && ptfRows.length > 0) {
        rawPtf = buildPtfSummary(ptfRows, usdToTry, 'epias_file', fileName);
      } else if (defaultPriceTryPerMWh !== undefined) {
        rawPtf = buildPtfSummary(
          [{ tryVal: defaultPriceTryPerMWh, usdVal: defaultPriceUsdPerMWh }],
          usdToTry,
          'epias_file',
          fileName
        );
      }

      const rawNationalRes = buildNationalResSummary(nationalResRows, 'epias_file', fileName);
      const reconciled = reconcileEpiasDateHourMatching(rawPtf, rawNationalRes, rawFarms);
      const ptf = reconciled.ptf;
      const nationalRes = reconciled.nationalRes;
      const farms = reconciled.farms;

      const finalUsdPrice =
        ptf?.usdPerMWh ??
        defaultPriceUsdPerMWh ??
        (defaultPriceTryPerMWh !== undefined
          ? Number((defaultPriceTryPerMWh / usdToTry).toFixed(2))
          : undefined);
      const finalTryPrice =
        ptf?.tryPerMWh ??
        defaultPriceTryPerMWh ??
        (finalUsdPrice !== undefined ? Number((finalUsdPrice * usdToTry).toFixed(2)) : undefined);

      if (farms.length === 0 && !ptf && !nationalRes && finalUsdPrice === undefined) {
        return {
          ok: false,
          error:
            'JSON içinde geçerli EPİAŞ PTF, RES üretim (MW/MWh) veya fiyat ($/MWh) alanı bulunamadı.',
        };
      }

      const formatKind: ManualMarketFormatKind =
        ptf && (nationalRes || farms.length > 0)
          ? 'epias_combined'
          : ptf
            ? 'epias_ptf'
            : nationalRes
              ? 'epias_res_national'
              : detectedEpiasResKeys
                ? 'epias_res_plant'
                : 'generic';

      return {
        ok: true,
        data: {
          fileName,
          ptfFileName: ptf ? fileName : null,
          resFileName: nationalRes || farms.length > 0 ? fileName : null,
          loadedAtIso: new Date().toISOString(),
          formatKind,
          defaultPriceUsdPerMWh: finalUsdPrice,
          defaultPriceTryPerMWh: finalTryPrice,
          ptf,
          nationalRes,
          farms,
          dateMatch: reconciled.dateMatch,
        },
      };
    } catch {
      return { ok: false, error: 'Geçersiz JSON formatı.' };
    }
  }

  // CSV parser (supports both Turkish EPİAŞ ';' / ',' CSVs and standard AeroVise CSV)
  const lines = cleanedRaw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    return { ok: false, error: 'CSV dosyasında başlık ve en az bir veri satırı olmalıdır.' };
  }

  const delimiter = detectCsvDelimiter(lines);
  const hasTurkishCommaDecimals = lines.slice(1, 25).some((line) => /\d,\d/.test(line));
  const preferTurkishThousands = delimiter === ';' || hasTurkishCommaDecimals;

  const rawHeaders = parseCsvRowWithDelimiter(lines[0], delimiter);
  const headersNorm = rawHeaders.map((h) => normalizeHeaderCompact(h));
  const headersLower = rawHeaders.map((h) => foldTurkishText(h).trim());

  const dateIdx = headersNorm.findIndex((h) => ['tarih', 'date'].includes(h));
  const hourIdx = headersNorm.findIndex((h) => ['saat', 'hour', 'time'].includes(h));

  const nameIdx = headersNorm.findIndex((h) =>
    [
      'powerplantname',
      'santraladi',
      'santral',
      'uretimtesisi',
      'name',
      'farm',
      'plant',
      'n',
      'project',
      'organizationname',
    ].includes(h)
  );

  const capacityIdx = headersNorm.findIndex((h) =>
    ['capacitymw', 'installedcapacity', 'kuruluguc', 'kurulugucmw'].includes(h)
  );

  const ptfTryIdx = headersNorm.findIndex(
    (h) =>
      [
        'ptftlmwh',
        'ptftrymwh',
        'ptftl',
        'ptftry',
        'pricetry',
        'pricetrymwh',
        'mcp',
        'mcptry',
      ].includes(h) || (h.includes('ptf') && (h.includes('tl') || h.includes('try')))
  );

  const ptfUsdIdx = headersNorm.findIndex(
    (h) =>
      [
        'ptfusdmwh',
        'ptfusd',
        'priceusdmwh',
        'priceusd',
        'usdmwh',
        'ptfmwhusd',
      ].includes(h) || (h.includes('ptf') && h.includes('usd'))
  );

  const ptfEurIdx = headersNorm.findIndex(
    (h) => ['ptfeurmwh', 'priceeur', 'ptfeur'].includes(h) || (h.includes('ptf') && h.includes('eur'))
  );

  const genericPriceIdx =
    ptfTryIdx === -1 && ptfUsdIdx === -1
      ? headersNorm.findIndex((h) => ['price', 'ptf', 'fiyat'].includes(h))
      : headersNorm.findIndex((h, idx) => idx !== ptfTryIdx && idx !== ptfUsdIdx && h === 'price');

  const explicitGenIdx = headersNorm.findIndex((h) =>
    [
      'uretimmw',
      'uretimmwh',
      'gerceklesenuretimmw',
      'gerceklesenuretimmwh',
      'gerceklesenuretim',
      'livegenerationmwh',
      'generationmwh',
      'livepowermw',
      'powermw',
      'mw',
      'mwh',
      'uretim',
      'generation',
    ].includes(h)
  );

  const forecastIdx = headersNorm.findIndex((h) =>
    ['tahminmw', 'tahminmwh', 'forecastmw', 'forecastmwh', 'forecast', 'tahmin'].includes(h)
  );

  const explicitWindSpeedIdx = headersNorm.findIndex((h) =>
    ['windspeed100m', 'windspeedms', 'windspeed100mms', 'ruzgarhizi', 'ruzgarhizims'].includes(h)
  );

  const ruzgarOrWindIdx = headersNorm.findIndex((h) =>
    ['ruzgar', 'ruzgarmwh', 'ruzgarmw', 'wind', 'windmwh', 'windmw'].includes(h)
  );

  const totalGenIdx = headersNorm.findIndex((h) =>
    ['toplam', 'toplammwh', 'toplammw', 'total', 'totalmwh', 'totalmw', 'totalgeneration'].includes(h)
  );

  const revenueTryIdx = headersNorm.findIndex((h) =>
    ['estimatedhourlyrevenuetry', 'saatlikgelirtl', 'hourlyrevenuetry'].includes(h)
  );

  // Decide whether "Rüzgar" / "wind" column is EPİAŞ RES generation (MW/MWh) or wind speed (m/s)
  let resGenIdx = explicitGenIdx;
  let windSpeedIdx = explicitWindSpeedIdx;
  let windColIsEpiasRes = false;

  if (ruzgarOrWindIdx >= 0) {
    const hNorm = headersNorm[ruzgarOrWindIdx];
    const hLow = headersLower[ruzgarOrWindIdx];
    const sampleWindVals: number[] = [];
    for (let i = 1; i < Math.min(lines.length, 25); i++) {
      const c = parseCsvRowWithDelimiter(lines[i], delimiter);
      const v = toFiniteNumber(c[ruzgarOrWindIdx], { preferTurkishThousands });
      if (v !== undefined) sampleWindVals.push(v);
    }
    const maxSampleWind = sampleWindVals.length > 0 ? Math.max(...sampleWindVals) : 0;
    const looksEpiasWindGen =
      explicitGenIdx === -1 &&
      (hNorm.startsWith('ruzgar') ||
        hLow.includes('mw') ||
        dateIdx >= 0 ||
        hourIdx >= 0 ||
        forecastIdx >= 0 ||
        maxSampleWind > 35);

    if (looksEpiasWindGen) {
      resGenIdx = ruzgarOrWindIdx;
      windColIsEpiasRes = true;
    } else if (windSpeedIdx === -1) {
      windSpeedIdx = ruzgarOrWindIdx;
    }
  }

  if (
    resGenIdx === -1 &&
    ptfTryIdx === -1 &&
    ptfUsdIdx === -1 &&
    genericPriceIdx === -1 &&
    windSpeedIdx === -1 &&
    forecastIdx === -1
  ) {
    return {
      ok: false,
      error:
        'CSV sütunları tanınmadı. EPİAŞ PTF ("Tarih;Saat;PTF (TL/MWh)"), EPİAŞ RES ("Tarih;Saat;Rüzgar;Üretim(MW);Tahmin(MW)") veya standart formatı kullanabilirsiniz.',
    };
  }

  const farmsByKey = new Map<string, ManualFarmOverride>();
  const farmsList: ManualFarmOverride[] = [];
  const ptfRows: Array<{
    tryVal?: number;
    usdVal?: number;
    eurVal?: number;
    observedAt?: string | null;
    slotKey?: string | null;
    sortTs?: number | null;
  }> = [];
  const nationalResRows: Array<{
    genMw: number;
    totalMw?: number;
    forecastMw?: number;
    observedAt?: string | null;
    slotKey?: string | null;
    sortTs?: number | null;
  }> = [];

  let firstGenericPriceUsd: number | undefined;

  const isEpiasPtfFile =
    ptfTryIdx >= 0 ||
    (ptfUsdIdx >= 0 && (dateIdx >= 0 || hourIdx >= 0 || headersNorm[ptfUsdIdx].includes('ptf'))) ||
    (genericPriceIdx >= 0 && (dateIdx >= 0 || hourIdx >= 0) && nameIdx === -1 && resGenIdx === -1);

  const isEpiasResFile =
    windColIsEpiasRes ||
    forecastIdx >= 0 ||
    (nameIdx >= 0 && headersNorm[nameIdx] === 'powerplantname') ||
    (resGenIdx >= 0 &&
      (headersNorm[resGenIdx].startsWith('uretim') || headersNorm[resGenIdx].includes('gerceklesen'))) ||
    (resGenIdx >= 0 && nameIdx === -1 && (dateIdx >= 0 || hourIdx >= 0));

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvRowWithDelimiter(lines[i], delimiter);
    const rawDateVal = dateIdx >= 0 ? cols[dateIdx] : undefined;
    const rawHourVal = hourIdx >= 0 ? cols[hourIdx] : undefined;
    const slotParsed = normalizeDateHourSlot(rawDateVal, rawHourVal);
    const observedAt = slotParsed?.slotKey ?? combineDateAndHour(rawDateVal, rawHourVal);

    const name = nameIdx >= 0 ? (cols[nameIdx] ?? '').trim() : '';
    const capacityMw =
      capacityIdx >= 0 ? toFiniteNumber(cols[capacityIdx], { preferTurkishThousands }) : undefined;
    const livePowerMW =
      resGenIdx >= 0 ? toFiniteNumber(cols[resGenIdx], { preferTurkishThousands }) : undefined;
    const totalPowerMW =
      totalGenIdx >= 0 ? toFiniteNumber(cols[totalGenIdx], { preferTurkishThousands }) : undefined;
    const forecastMW =
      forecastIdx >= 0 ? toFiniteNumber(cols[forecastIdx], { preferTurkishThousands }) : undefined;
    const windSpeed100mMs =
      windSpeedIdx >= 0
        ? toFiniteNumber(cols[windSpeedIdx], { preferTurkishThousands })
        : undefined;
    const estimatedHourlyRevenueTry =
      revenueTryIdx >= 0
        ? toFiniteNumber(cols[revenueTryIdx], { preferTurkishThousands })
        : undefined;

    let tryPrice =
      ptfTryIdx >= 0 ? toFiniteNumber(cols[ptfTryIdx], { preferTurkishThousands }) : undefined;
    let usdPrice =
      ptfUsdIdx >= 0 ? toFiniteNumber(cols[ptfUsdIdx], { preferTurkishThousands }) : undefined;
    const eurPrice =
      ptfEurIdx >= 0 ? toFiniteNumber(cols[ptfEurIdx], { preferTurkishThousands }) : undefined;
    const genPrice =
      genericPriceIdx >= 0
        ? toFiniteNumber(cols[genericPriceIdx], { preferTurkishThousands })
        : undefined;

    if (genPrice !== undefined) {
      if (usdPrice !== undefined || genPrice > 400 || (isEpiasPtfFile && preferTurkishThousands)) {
        tryPrice = tryPrice ?? genPrice;
      } else {
        usdPrice = usdPrice ?? genPrice;
      }
    }

    if (tryPrice !== undefined || usdPrice !== undefined) {
      ptfRows.push({
        tryVal: tryPrice,
        usdVal: usdPrice,
        eurVal: eurPrice,
        observedAt,
        slotKey: slotParsed?.slotKey ?? null,
        sortTs: slotParsed?.sortTs ?? null,
      });
      if (firstGenericPriceUsd === undefined && usdPrice !== undefined) {
        firstGenericPriceUsd = usdPrice;
      }
    }

    const effectiveRowUsd =
      usdPrice ?? (tryPrice !== undefined ? Number((tryPrice / usdToTry).toFixed(2)) : undefined);

    if (name) {
      if (
        livePowerMW !== undefined ||
        effectiveRowUsd !== undefined ||
        windSpeed100mMs !== undefined ||
        forecastMW !== undefined
      ) {
        const override: ManualFarmOverride = {
          name,
          capacityMw,
          livePowerMW,
          forecastMW,
          windSpeed100mMs,
          priceUsdPerMWh: effectiveRowUsd,
          priceTryPerMWh: tryPrice,
          estimatedHourlyRevenueTry,
          observedAt,
        };
        const normKey = normalizeNameForMatch(name);
        if (normKey) {
          upsertFarmOverrideWithSlot(farmsByKey, normKey, override, slotParsed);
        } else {
          farmsList.push(override);
        }
      }
    } else if (livePowerMW !== undefined) {
      if (isEpiasResFile || livePowerMW > 200) {
        nationalResRows.push({
          genMw: livePowerMW,
          totalMw: totalPowerMW,
          forecastMw: forecastMW,
          observedAt,
          slotKey: slotParsed?.slotKey ?? null,
          sortTs: slotParsed?.sortTs ?? null,
        });
      } else {
        farmsList.push({
          name: '*',
          capacityMw,
          livePowerMW,
          forecastMW,
          windSpeed100mMs,
          priceUsdPerMWh: effectiveRowUsd,
          priceTryPerMWh: tryPrice,
          estimatedHourlyRevenueTry,
          observedAt,
        });
      }
    } else if (windSpeed100mMs !== undefined) {
      farmsList.push({
        name: '*',
        windSpeed100mMs,
        priceUsdPerMWh: effectiveRowUsd,
        priceTryPerMWh: tryPrice,
        observedAt,
      });
    }
  }

  const rawFarms = [...Array.from(farmsByKey.values()), ...farmsList];

  const hasAnyTryPrice = ptfRows.some((r) => r.tryVal !== undefined);
  const rawPtf: EpiasPtfData | null =
    (isEpiasPtfFile || hasAnyTryPrice) && ptfRows.length > 0
      ? buildPtfSummary(ptfRows, usdToTry, 'epias_file', fileName)
      : null;

  const rawNationalRes = buildNationalResSummary(nationalResRows, 'epias_file', fileName);

  const reconciled = reconcileEpiasDateHourMatching(rawPtf, rawNationalRes, rawFarms);
  const ptf = reconciled.ptf;
  const nationalRes = reconciled.nationalRes;
  const farms = reconciled.farms;

  if (farms.length === 0 && !ptf && !nationalRes) {
    return { ok: false, error: 'CSV içinde geçerli sayısal veri satırı bulunamadı.' };
  }

  const defaultPriceUsdPerMWh = ptf?.usdPerMWh ?? firstGenericPriceUsd;
  const defaultPriceTryPerMWh =
    ptf?.tryPerMWh ??
    (defaultPriceUsdPerMWh !== undefined
      ? Number((defaultPriceUsdPerMWh * usdToTry).toFixed(2))
      : undefined);

  const formatKind: ManualMarketFormatKind =
    ptf && (nationalRes || farms.length > 0)
      ? 'epias_combined'
      : ptf
        ? 'epias_ptf'
        : nationalRes
          ? 'epias_res_national'
          : isEpiasResFile
            ? 'epias_res_plant'
            : 'generic';

  return {
    ok: true,
    data: {
      fileName,
      ptfFileName: ptf ? fileName : null,
      resFileName: nationalRes || farms.length > 0 ? fileName : null,
      loadedAtIso: new Date().toISOString(),
      formatKind,
      defaultPriceUsdPerMWh,
      defaultPriceTryPerMWh,
      ptf,
      nationalRes,
      farms,
      dateMatch: reconciled.dateMatch,
    },
  };
}

// ============================================================================
// Runtime Dataset Loader & Hybrid Live Measurement Engine
// ============================================================================

export interface LoadedGlobalDataset {
  farms: GlobalWindFarmRecord[];
  totalCount: number;
  countryCount: number;
}

let cachedDatasetPromise: Promise<LoadedGlobalDataset> | null = null;

/**
 * Loads the static 19,403-farm JSON dataset at runtime via fetch() and caches it in memory.
 */
export function loadGlobalWindFarms(): Promise<LoadedGlobalDataset> {
  if (!cachedDatasetPromise) {
    cachedDatasetPromise = fetch(GLOBAL_WIND_FARMS_URL)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const raw = (await res.json()) as GlobalWindFarmRecord[];
        const valid = Array.isArray(raw)
          ? raw.filter(
              (r) =>
                r &&
                typeof r.n === 'string' &&
                Number.isFinite(r.lat) &&
                Number.isFinite(r.lng) &&
                Number.isFinite(r.mw)
            )
          : [];
        const countries = new Set(valid.map((f) => f.c).filter(Boolean));
        return {
          farms: valid,
          totalCount: valid.length,
          countryCount: countries.size,
        };
      })
      .catch((err) => {
        cachedDatasetPromise = null;
        throw err;
      });
  }
  return cachedDatasetPromise;
}

export function normalizeWindSpeedToMs(value: number, unit?: string): number {
  const u = (unit ?? '').toLowerCase();
  if (u.includes('km/h') || u.includes('kmh')) {
    return Number((value / 3.6).toFixed(2));
  }
  if (u.includes('mph')) {
    return Number((value * 0.44704).toFixed(2));
  }
  if (u.includes('kn')) {
    return Number((value * 0.514444).toFixed(2));
  }
  return Number(value.toFixed(2));
}

export async function fetchOpenMeteoCurrentWind100m(
  lat: number,
  lng: number,
  timeoutMs = 8500
): Promise<{ windSpeed100mMs: number; observedAt: string | null }> {
  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=wind_speed_100m&wind_speed_unit=ms`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Open-Meteo HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      current?: { wind_speed_100m?: number; time?: string };
      current_units?: { wind_speed_100m?: string };
    };
    const rawSpeed = data.current?.wind_speed_100m;
    if (typeof rawSpeed !== 'number' || !Number.isFinite(rawSpeed)) {
      throw new Error('Missing current.wind_speed_100m');
    }
    const windSpeed100mMs = normalizeWindSpeedToMs(rawSpeed, data.current_units?.wind_speed_100m);
    return {
      windSpeed100mMs,
      observedAt: data.current?.time ?? null,
    };
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Fetches live 100m wind speed for multiple farms in chunked Open-Meteo batch requests
 * (up to 30 coordinates per HTTP call) to keep All-Türkiye scans fast and rate-limit safe.
 */
export async function fetchOpenMeteoCurrentWind100mBatch(
  farms: Array<{ id: string; lat: number; lng: number }>,
  timeoutMs = 10000
): Promise<Map<string, { windSpeed100mMs: number; observedAt: string | null }>> {
  const results = new Map<string, { windSpeed100mMs: number; observedAt: string | null }>();
  if (farms.length === 0) return results;

  const CHUNK_SIZE = 30;
  const chunks: Array<Array<{ id: string; lat: number; lng: number }>> = [];
  for (let i = 0; i < farms.length; i += CHUNK_SIZE) {
    chunks.push(farms.slice(i, i + CHUNK_SIZE));
  }

  await Promise.all(
    chunks.map(async (chunk) => {
      if (chunk.length === 1) {
        try {
          const single = await fetchOpenMeteoCurrentWind100m(chunk[0].lat, chunk[0].lng, timeoutMs);
          results.set(chunk[0].id, single);
        } catch {
          // Handled by caller
        }
        return;
      }

      const controller = new AbortController();
      const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
      try {
        const lats = chunk.map((f) => f.lat.toFixed(4)).join(',');
        const lngs = chunk.map((f) => f.lng.toFixed(4)).join(',');
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lngs}&current=wind_speed_100m&wind_speed_unit=ms`;
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) {
          throw new Error(`Open-Meteo batch HTTP ${res.status}`);
        }
        const raw = (await res.json()) as unknown;
        const arr = Array.isArray(raw) ? raw : [raw];
        for (let idx = 0; idx < chunk.length; idx++) {
          const item = arr[idx] as
            | {
                current?: { wind_speed_100m?: number; time?: string };
                current_units?: { wind_speed_100m?: string };
              }
            | undefined;
          const rawSpeed = item?.current?.wind_speed_100m;
          if (typeof rawSpeed === 'number' && Number.isFinite(rawSpeed)) {
            results.set(chunk[idx].id, {
              windSpeed100mMs: normalizeWindSpeedToMs(rawSpeed, item?.current_units?.wind_speed_100m),
              observedAt: item?.current?.time ?? null,
            });
          }
        }
      } catch {
        // Fallback silently for individual retry if needed
      } finally {
        globalThis.clearTimeout(timer);
      }
    })
  );

  return results;
}

export interface ProxyFarmPayload {
  livePowerMW?: number;
  windSpeed100mMs?: number;
  priceUsdPerMWh?: number;
  priceTryPerMWh?: number;
  estimatedHourlyRevenueTry?: number;
  observedAt?: string | null;
}

export interface MarketProxySnapshot {
  kind: 'epias_batch' | 'legacy_single';
  ptf?: EpiasPtfData | null;
  nationalRes?: EpiasNationalResData | null;
  farms: ManualFarmOverride[];
  legacySingle?: ProxyFarmPayload;
  observedAt?: string | null;
}

export interface ProxyConnectionTestResult {
  status: 'open_meteo_empty' | 'open_meteo_fallback' | 'proxy_connected';
  snapshot?: MarketProxySnapshot;
  latencyMs?: number;
  httpStatus?: number;
}

/**
 * Parses an EPİAŞ Backend Proxy JSON response supporting:
 *  - ptf_try_mwh / ptf_usd_mwh (EPİAŞ /v1/markets/dam/data/mcp)
 *  - national_res_mw & forecast_mw (EPİAŞ /v1/renewables/data/res-generation-and-forecast)
 *  - farms[] containing name, capacity_mw, live_generation_mwh, estimated_hourly_revenue_try
 *  - Legacy single-farm proxy payload (livePowerMW, windSpeed100mMs, priceUsdPerMWh)
 */
export function parseMarketProxyResponse(
  rawJson: unknown,
  usdToTryInput?: number,
  sourceKind: 'epias_proxy' | 'epias_file' = 'epias_proxy',
  fileName?: string
): MarketProxySnapshot | null {
  if (!rawJson || typeof rawJson !== 'object' || Array.isArray(rawJson)) {
    return null;
  }
  const json = rawJson as Record<string, unknown>;
  const usdToTry = getSafeUsdToTry(usdToTryInput);

  const observedAt =
    typeof json.observedAt === 'string'
      ? json.observedAt
      : typeof json.updatedAt === 'string'
        ? json.updatedAt
        : typeof json.timestamp === 'string'
          ? json.timestamp
          : combineDateAndHour(json.date ?? json.Tarih, json.hour ?? json.Saat);

  const ptfTry =
    toFiniteNumber(json.ptf_try_mwh) ??
    toFiniteNumber(json.ptfTryMWh) ??
    toFiniteNumber(json.priceTry);
  const ptfUsd =
    toFiniteNumber(json.ptf_usd_mwh) ??
    toFiniteNumber(json.ptfUsdMWh) ??
    toFiniteNumber(json.priceUsd) ??
    toFiniteNumber(json.price_usd_mwh);
  const ptfEur = toFiniteNumber(json.ptf_eur_mwh) ?? toFiniteNumber(json.priceEur);

  const nationalResMw =
    toFiniteNumber(json.national_res_mw) ??
    toFiniteNumber(json.nationalResMw) ??
    toFiniteNumber(json.res_generation_mw);
  const forecastMw =
    toFiniteNumber(json.forecast_mw) ??
    toFiniteNumber(json.forecastMw) ??
    toFiniteNumber(json.national_res_forecast_mw);

  const hasEpiasBatchFields =
    ptfTry !== undefined ||
    ptfUsd !== undefined ||
    nationalResMw !== undefined ||
    forecastMw !== undefined ||
    Array.isArray(json.farms);

  if (hasEpiasBatchFields) {
    const ptf =
      ptfTry !== undefined || ptfUsd !== undefined
        ? buildPtfSummary(
            [{ tryVal: ptfTry, usdVal: ptfUsd, eurVal: ptfEur, observedAt }],
            usdToTry,
            sourceKind,
            fileName
          )
        : null;

    const nationalRes: EpiasNationalResData | null =
      nationalResMw !== undefined
        ? {
            liveGenerationMw: Number(nationalResMw.toFixed(2)),
            forecastMw: forecastMw !== undefined ? Number(forecastMw.toFixed(2)) : undefined,
            deviationMw:
              forecastMw !== undefined
                ? Number((nationalResMw - forecastMw).toFixed(2))
                : undefined,
            observedAt,
            source: sourceKind,
            fileName,
          }
        : null;

    const farms: ManualFarmOverride[] = [];
    if (Array.isArray(json.farms)) {
      for (const item of json.farms) {
        if (!item || typeof item !== 'object') continue;
        const row = item as Record<string, unknown>;
        const name = String(row.name ?? row.powerPlantName ?? row.santral ?? '').trim();
        const capacityMw = toFiniteNumber(row.capacity_mw ?? row.capacityMw ?? row.mw);
        const livePowerMW =
          toFiniteNumber(row.live_generation_mwh) ??
          toFiniteNumber(row.liveGenerationMWh) ??
          toFiniteNumber(row.generation_mwh) ??
          toFiniteNumber(row.livePowerMW) ??
          toFiniteNumber(row.power_mw);
        const estimatedHourlyRevenueTry =
          toFiniteNumber(row.estimated_hourly_revenue_try) ??
          toFiniteNumber(row.estimatedHourlyRevenueTry);
        const windSpeed100mMs =
          toFiniteNumber(row.wind_speed_100m) ??
          toFiniteNumber(row.windSpeed100mMs) ??
          toFiniteNumber(row.wind_speed_ms);
        const farmForecastMw = toFiniteNumber(row.forecast_mw ?? row.forecastMw);

        if (name || livePowerMW !== undefined || windSpeed100mMs !== undefined) {
          farms.push({
            name: name || '*',
            capacityMw,
            livePowerMW,
            forecastMW: farmForecastMw,
            windSpeed100mMs,
            priceUsdPerMWh: ptf?.usdPerMWh,
            priceTryPerMWh: ptf?.tryPerMWh,
            estimatedHourlyRevenueTry,
            observedAt,
          });
        }
      }
    }

    if (ptf || nationalRes || farms.length > 0) {
      return {
        kind: 'epias_batch',
        ptf,
        nationalRes,
        farms,
        observedAt,
      };
    }
  }

  // Legacy single-farm proxy response
  const livePowerMW =
    toFiniteNumber(json.livePowerMW) ??
    toFiniteNumber(json.live_generation_mwh) ??
    toFiniteNumber(json.generationMWh) ??
    toFiniteNumber(json.generation_mwh) ??
    toFiniteNumber(json.powerMW) ??
    toFiniteNumber(json.mw);
  const windSpeed100mMs =
    toFiniteNumber(json.windSpeed100mMs) ?? toFiniteNumber(json.wind_speed_100m);
  const priceUsdPerMWh =
    toFiniteNumber(json.priceUsdPerMWh) ??
    toFiniteNumber(json.price_usd_mwh) ??
    toFiniteNumber(json.ptfUsdPerMWh) ??
    toFiniteNumber(json.ptf_usd_mwh);
  const priceTryPerMWh = toFiniteNumber(json.ptf_try_mwh);
  const estimatedHourlyRevenueTry = toFiniteNumber(json.estimated_hourly_revenue_try);

  if (livePowerMW !== undefined || windSpeed100mMs !== undefined) {
    return {
      kind: 'legacy_single',
      farms: [],
      legacySingle: {
        livePowerMW,
        windSpeed100mMs,
        priceUsdPerMWh:
          priceUsdPerMWh ??
          (priceTryPerMWh !== undefined
            ? Number((priceTryPerMWh / usdToTry).toFixed(2))
            : undefined),
        priceTryPerMWh,
        estimatedHourlyRevenueTry,
        observedAt,
      },
      observedAt,
    };
  }

  return null;
}

function isBlockedPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '::' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.startsWith('127.') ||
    host.startsWith('10.') ||
    host.startsWith('169.254.') ||
    host.startsWith('192.168.') ||
    host.startsWith('fc') ||
    host.startsWith('fd') ||
    host.startsWith('fe80:')
  ) {
    return true;
  }
  const match172 = /^172\.(\d{1,3})\./.exec(host);
  if (match172) {
    const secondOctet = Number(match172[1]);
    if (secondOctet >= 16 && secondOctet <= 31) return true;
  }
  return false;
}

export function isSafeProxyUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 512) return false;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return false;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    if (isBlockedPrivateHost(parsed.hostname)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function fetchMarketProxySnapshot(
  proxyUrl: string,
  options?: { lat?: number; lng?: number; usdToTry?: number; timeoutMs?: number }
): Promise<{ snapshot: MarketProxySnapshot | null; httpStatus?: number }> {
  const trimmed = proxyUrl.trim();
  if (!isSafeProxyUrl(trimmed)) {
    return { snapshot: null };
  }

  const controller = new AbortController();
  const timeoutMs = options?.timeoutMs ?? 5000;
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    let fullUrl = trimmed;
    if (
      typeof options?.lat === 'number' &&
      Number.isFinite(options.lat) &&
      typeof options?.lng === 'number' &&
      Number.isFinite(options.lng)
    ) {
      const separator = trimmed.includes('?') ? '&' : '?';
      fullUrl = `${trimmed}${separator}lat=${options.lat.toFixed(4)}&lng=${options.lng.toFixed(4)}`;
    }
    const res = await fetch(fullUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });
    if (!res.ok) {
      return { snapshot: null, httpStatus: res.status };
    }
    const json = (await res.json()) as unknown;
    const snapshot = parseMarketProxyResponse(json, options?.usdToTry, 'epias_proxy');
    return { snapshot, httpStatus: res.status };
  } catch {
    return { snapshot: null };
  } finally {
    globalThis.clearTimeout(timer);
  }
}

/**
 * Tests the user-configured backend proxy URL safely (no credentials, CORS-safe).
 * Never throws; returns a clean Open-Meteo fallback status when URL is empty or unreachable.
 */
export async function testMarketProxyConnection(
  proxyUrl: string,
  options?: { lat?: number; lng?: number; usdToTry?: number; timeoutMs?: number }
): Promise<ProxyConnectionTestResult> {
  const trimmed = proxyUrl.trim();
  if (!trimmed) {
    return { status: 'open_meteo_empty' };
  }
  if (!isSafeProxyUrl(trimmed)) {
    return { status: 'open_meteo_fallback' };
  }

  const startedAt = Date.now();
  const { snapshot, httpStatus } = await fetchMarketProxySnapshot(trimmed, options);
  const latencyMs = Math.max(1, Date.now() - startedAt);

  if (snapshot) {
    return {
      status: 'proxy_connected',
      snapshot,
      latencyMs,
      httpStatus,
    };
  }

  return {
    status: 'open_meteo_fallback',
    latencyMs,
    httpStatus,
  };
}

export async function fetchMarketProxyForFarm(
  proxyUrl: string,
  farm: NearbyWindFarm,
  timeoutMs = 5000,
  usdToTry?: number
): Promise<ProxyFarmPayload | null> {
  const trimmed = proxyUrl.trim();
  if (!isSafeProxyUrl(trimmed)) {
    return null;
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const separator = trimmed.includes('?') ? '&' : '?';
    const fullUrl = `${trimmed}${separator}lat=${farm.lat.toFixed(4)}&lng=${farm.lng.toFixed(4)}&name=${encodeURIComponent(farm.n)}&mw=${farm.mw}&country=${encodeURIComponent(farm.c)}`;
    const res = await fetch(fullUrl, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      credentials: 'omit',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as unknown;
    const parsed = parseMarketProxyResponse(json, usdToTry, 'epias_proxy');
    if (!parsed) return null;

    if (parsed.kind === 'epias_batch') {
      const matched = findFarmOverrideByName(parsed.farms, farm.n);
      if (!matched) return null;
      return {
        livePowerMW: matched.livePowerMW,
        windSpeed100mMs: matched.windSpeed100mMs,
        priceUsdPerMWh: matched.priceUsdPerMWh ?? parsed.ptf?.usdPerMWh,
        priceTryPerMWh: matched.priceTryPerMWh ?? parsed.ptf?.tryPerMWh,
        estimatedHourlyRevenueTry: matched.estimatedHourlyRevenueTry,
        observedAt: matched.observedAt ?? parsed.observedAt,
      };
    }

    return parsed.legacySingle ?? null;
  } catch {
    return null;
  } finally {
    globalThis.clearTimeout(timer);
  }
}

export interface MeasureNearbyResult {
  measurements: Record<string, LiveFarmMeasurement>;
  activeSource: LiveDataSourceKind;
  proxyFallbackUsed: boolean;
  updatedAtIso: string;
  proxySnapshot?: MarketProxySnapshot | null;
  resolvedPtf?: EpiasPtfData | null;
  resolvedNationalRes?: EpiasNationalResData | null;
  extraMarketFarms?: ManualFarmOverride[];
}

/**
 * Measures live generation and revenue for all nearby wind farms in parallel using Promise.all.
 * Priority:
 *  1) Matching manual uploaded EPİAŞ / market override (if loaded by user)
 *  2) Optional regional Market / EPİAŞ backend proxy URL (batch EPİAŞ schema or legacy single-farm schema)
 *  3) Default universal Open-Meteo 100m live wind API (automatic seamless fallback on proxy failure)
 */
export async function measureNearbyFarmsLive(params: {
  farms: NearbyWindFarm[];
  priceUsdPerMWh: number;
  proxyUrl?: string;
  manualData?: ManualMarketData | null;
  usdToTry?: number;
  lat?: number;
  lng?: number;
}): Promise<MeasureNearbyResult> {
  const { farms, priceUsdPerMWh, proxyUrl, manualData, lat, lng } = params;
  const usdToTry = getSafeUsdToTry(params.usdToTry);
  const cleanProxy = (proxyUrl ?? '').trim();
  const hasProxy = cleanProxy.length > 0;

  let proxySnapshot: MarketProxySnapshot | null = null;
  let proxyAttemptedAndFailed = false;

  // Attempt single batch EPİAŞ proxy request first to avoid redundant per-farm calls
  if (hasProxy) {
    const snapRes = await fetchMarketProxySnapshot(cleanProxy, { lat, lng, usdToTry });
    if (snapRes.snapshot) {
      proxySnapshot = snapRes.snapshot;
    } else {
      proxyAttemptedAndFailed = true;
    }
  }

  const resolvedPtf = manualData?.ptf ?? proxySnapshot?.ptf ?? null;
  const resolvedNationalRes = manualData?.nationalRes ?? proxySnapshot?.nationalRes ?? null;
  const baseEffectivePriceUsd =
    resolvedPtf?.usdPerMWh ?? manualData?.defaultPriceUsdPerMWh ?? priceUsdPerMWh;

  let proxySucceededCount = proxySnapshot?.kind === 'epias_batch' ? 1 : 0;
  let manualUsedCount = 0;
  const matchedMarketFarmNames = new Set<string>();

  // Pre-fetch Open-Meteo 100m live wind in a single fast batch for farms not overridden by manual/proxy data
  const farmsNeedingOpenMeteo = farms.filter((farm) => {
    const manualMatch = findManualOverrideForFarm(manualData, farm.n);
    const manualWildcard =
      !manualMatch && manualData?.farms.length === 1 && manualData.farms[0].name === '*'
        ? manualData.farms[0]
        : null;
    const activeManual = manualMatch ?? manualWildcard;
    if (
      activeManual &&
      (activeManual.livePowerMW !== undefined || activeManual.windSpeed100mMs !== undefined)
    ) {
      return false;
    }
    if (proxySnapshot?.kind === 'epias_batch' && proxySnapshot.farms.length > 0) {
      const proxyMatch = findFarmOverrideByName(proxySnapshot.farms, farm.n);
      if (
        proxyMatch &&
        (proxyMatch.livePowerMW !== undefined || proxyMatch.windSpeed100mMs !== undefined)
      ) {
        return false;
      }
    }
    return true;
  });

  const batchedOpenMeteoMap =
    farmsNeedingOpenMeteo.length > 1
      ? await fetchOpenMeteoCurrentWind100mBatch(farmsNeedingOpenMeteo)
      : new Map<string, { windSpeed100mMs: number; observedAt: string | null }>();

  const entries = await Promise.all(
    farms.map(async (farm): Promise<[string, LiveFarmMeasurement]> => {
      try {
        // 1) Check manual uploaded override first
        const manualMatch = findManualOverrideForFarm(manualData, farm.n);
        const manualWildcard =
          !manualMatch && manualData?.farms.length === 1 && manualData.farms[0].name === '*'
            ? manualData.farms[0]
            : null;
        const activeManual = manualMatch ?? manualWildcard;

        if (
          activeManual &&
          (activeManual.livePowerMW !== undefined || activeManual.windSpeed100mMs !== undefined)
        ) {
          manualUsedCount++;
          if (manualMatch) {
            matchedMarketFarmNames.add(normalizeNameForMatch(manualMatch.name));
          }
          const effectivePrice = activeManual.priceUsdPerMWh ?? baseEffectivePriceUsd;
          const capMw = activeManual.capacityMw && activeManual.capacityMw > 0 ? activeManual.capacityMw : farm.mw;
          const overrideGrossUsd =
            activeManual.estimatedHourlyRevenueTry !== undefined
              ? activeManual.estimatedHourlyRevenueTry / usdToTry
              : undefined;
          const calc =
            activeManual.livePowerMW !== undefined
              ? computeFinancialsFromLivePower(
                  capMw,
                  activeManual.livePowerMW,
                  effectivePrice,
                  DEFAULT_FARM_OPEX_RATIO,
                  overrideGrossUsd
                )
              : estimateWindFarmLiveOutput(capMw, activeManual.windSpeed100mMs ?? 0, effectivePrice);

          return [
            farm.id,
            {
              farmId: farm.id,
              windSpeed100mMs: activeManual.windSpeed100mMs ?? null,
              source: 'manual_upload',
              observedAt: activeManual.observedAt ?? manualData?.loadedAtIso ?? new Date().toISOString(),
              status: 'ok',
              priceOverridden: activeManual.priceUsdPerMWh !== undefined,
              forecastMW: activeManual.forecastMW,
              estimatedHourlyRevenueTry: activeManual.estimatedHourlyRevenueTry,
              priceTryPerMWh: activeManual.priceTryPerMWh ?? resolvedPtf?.tryPerMWh,
              epiasMatched: Boolean(manualMatch),
              ...calc,
            },
          ];
        }

        // 2a) Check batch EPİAŞ proxy farms[] match
        if (proxySnapshot?.kind === 'epias_batch' && proxySnapshot.farms.length > 0) {
          const proxyFarmMatch = findFarmOverrideByName(proxySnapshot.farms, farm.n);
          if (
            proxyFarmMatch &&
            (proxyFarmMatch.livePowerMW !== undefined || proxyFarmMatch.windSpeed100mMs !== undefined)
          ) {
            proxySucceededCount++;
            matchedMarketFarmNames.add(normalizeNameForMatch(proxyFarmMatch.name));
            const effectivePrice = proxyFarmMatch.priceUsdPerMWh ?? baseEffectivePriceUsd;
            const capMw =
              proxyFarmMatch.capacityMw && proxyFarmMatch.capacityMw > 0
                ? proxyFarmMatch.capacityMw
                : farm.mw;
            const overrideGrossUsd =
              proxyFarmMatch.estimatedHourlyRevenueTry !== undefined
                ? proxyFarmMatch.estimatedHourlyRevenueTry / usdToTry
                : undefined;
            const calc =
              proxyFarmMatch.livePowerMW !== undefined
                ? computeFinancialsFromLivePower(
                    capMw,
                    proxyFarmMatch.livePowerMW,
                    effectivePrice,
                    DEFAULT_FARM_OPEX_RATIO,
                    overrideGrossUsd
                  )
                : estimateWindFarmLiveOutput(
                    capMw,
                    proxyFarmMatch.windSpeed100mMs ?? 0,
                    effectivePrice
                  );

            return [
              farm.id,
              {
                farmId: farm.id,
                windSpeed100mMs: proxyFarmMatch.windSpeed100mMs ?? null,
                source: 'market_proxy',
                observedAt: proxyFarmMatch.observedAt ?? proxySnapshot.observedAt ?? new Date().toISOString(),
                status: 'ok',
                priceOverridden: proxySnapshot.ptf !== null && proxySnapshot.ptf !== undefined,
                forecastMW: proxyFarmMatch.forecastMW,
                estimatedHourlyRevenueTry: proxyFarmMatch.estimatedHourlyRevenueTry,
                priceTryPerMWh: proxyFarmMatch.priceTryPerMWh ?? proxySnapshot.ptf?.tryPerMWh,
                epiasMatched: true,
                ...calc,
              },
            ];
          }
        }

        // 2b) Legacy single-farm proxy URL fallback if snapshot returned single-farm shape
        if (hasProxy && proxySnapshot?.kind === 'legacy_single') {
          const proxyResult = await fetchMarketProxyForFarm(cleanProxy, farm, 5000, usdToTry);
          if (proxyResult) {
            proxySucceededCount++;
            const effectivePrice = proxyResult.priceUsdPerMWh ?? baseEffectivePriceUsd;
            const overrideGrossUsd =
              proxyResult.estimatedHourlyRevenueTry !== undefined
                ? proxyResult.estimatedHourlyRevenueTry / usdToTry
                : undefined;
            const calc =
              proxyResult.livePowerMW !== undefined
                ? computeFinancialsFromLivePower(
                    farm.mw,
                    proxyResult.livePowerMW,
                    effectivePrice,
                    DEFAULT_FARM_OPEX_RATIO,
                    overrideGrossUsd
                  )
                : estimateWindFarmLiveOutput(
                    farm.mw,
                    proxyResult.windSpeed100mMs ?? 0,
                    effectivePrice
                  );
            return [
              farm.id,
              {
                farmId: farm.id,
                windSpeed100mMs: proxyResult.windSpeed100mMs ?? null,
                source: 'market_proxy',
                observedAt: proxyResult.observedAt ?? new Date().toISOString(),
                status: 'ok',
                priceOverridden: proxyResult.priceUsdPerMWh !== undefined,
                estimatedHourlyRevenueTry: proxyResult.estimatedHourlyRevenueTry,
                priceTryPerMWh: proxyResult.priceTryPerMWh,
                ...calc,
              },
            ];
          } else {
            proxyAttemptedAndFailed = true;
          }
        }

        // 3) Default universal live mode: Open-Meteo 100m current wind speed (batched when possible)
        const liveWind =
          batchedOpenMeteoMap.get(farm.id) ??
          (await fetchOpenMeteoCurrentWind100m(farm.lat, farm.lng));
        const calc = estimateWindFarmLiveOutput(
          farm.mw,
          liveWind.windSpeed100mMs,
          baseEffectivePriceUsd
        );

        return [
          farm.id,
          {
            farmId: farm.id,
            windSpeed100mMs: liveWind.windSpeed100mMs,
            source: 'open_meteo',
            observedAt: liveWind.observedAt,
            status: 'ok',
            priceTryPerMWh: resolvedPtf?.tryPerMWh,
            ...calc,
          },
        ];
      } catch {
        const emptyCalc = computeFinancialsFromLivePower(farm.mw, 0, baseEffectivePriceUsd);
        return [
          farm.id,
          {
            farmId: farm.id,
            windSpeed100mMs: null,
            source: 'open_meteo',
            observedAt: null,
            status: 'unavailable',
            ...emptyCalc,
          },
        ];
      }
    })
  );

  const measurements: Record<string, LiveFarmMeasurement> = {};
  for (const [id, m] of entries) {
    measurements[id] = m;
  }

  // Collect any named EPİAŞ farms from uploaded file or proxy that weren't matched in the current radius
  const allMarketFarms = [
    ...(manualData?.farms ?? []),
    ...(proxySnapshot?.farms ?? []),
  ].filter((f) => f.name && f.name !== '*' && f.livePowerMW !== undefined);

  const extraMarketFarms: ManualFarmOverride[] = [];
  const seenExtra = new Set<string>();
  for (const f of allMarketFarms) {
    const key = normalizeNameForMatch(f.name);
    if (!key || matchedMarketFarmNames.has(key) || seenExtra.has(key)) continue;
    seenExtra.add(key);
    extraMarketFarms.push(f);
  }

  let activeSource: LiveDataSourceKind = 'open_meteo';
  if (manualUsedCount > 0 && proxySucceededCount === 0) {
    activeSource = 'manual_upload';
  } else if (proxySucceededCount > 0) {
    activeSource = 'market_proxy';
  } else if (manualData && (manualData.ptf || manualData.nationalRes)) {
    activeSource = 'manual_upload';
  }

  return {
    measurements,
    activeSource,
    proxyFallbackUsed: hasProxy && proxyAttemptedAndFailed && proxySucceededCount === 0,
    updatedAtIso: new Date().toISOString(),
    proxySnapshot,
    resolvedPtf,
    resolvedNationalRes,
    extraMarketFarms,
  };
}

export const EMBEDDED_EPIAS_PTF_URL =
  '/assets/aistudio/Piyasa_Takas_Fiyati-11122026-12122026_31aac2c0.csv';
export const EMBEDDED_EPIAS_PTF_FILENAME = 'Piyasa_Takas_Fiyati-11122026-12122026.csv';
export const EMBEDDED_EPIAS_RES_URL =
  '/assets/aistudio/Gercek_Zamanli_Uretim-11122026-12122026_11b1db3b.csv';
export const EMBEDDED_EPIAS_RES_FILENAME = 'Gercek_Zamanli_Uretim-11122026-12122026.csv';
export const EMBEDDED_EPIAS_DISMISSED_KEY = 'aerovise_embedded_epias_dismissed_v1';

/**
 * Pure parser & merger for the two embedded default EPİAŞ CSV datasets
 * (Piyasa Takas Fiyatı + Gerçek Zamanlı Üretim).
 */
export function buildEmbeddedDefaultEpiasData(
  ptfCsvText: string,
  resCsvText: string,
  options?: { usdToTry?: number }
): ManualMarketData | null {
  let merged: ManualMarketData | null = null;

  if (ptfCsvText.trim()) {
    const parsedPtf = parseManualMarketFile(ptfCsvText, EMBEDDED_EPIAS_PTF_FILENAME, options);
    if (parsedPtf.ok) {
      merged = mergeManualMarketData(merged, parsedPtf.data);
    }
  }

  if (resCsvText.trim()) {
    const parsedRes = parseManualMarketFile(resCsvText, EMBEDDED_EPIAS_RES_FILENAME, options);
    if (parsedRes.ok) {
      merged = mergeManualMarketData(merged, parsedRes.data);
    }
  }

  return merged;
}

/**
 * Fetches and parses the bundled EPİAŞ PTF and Real-Time Generation CSVs
 * served from /assets/aistudio so they appear pre-loaded (yet removable/replaceable).
 */
export async function loadEmbeddedDefaultEpiasData(
  options?: { usdToTry?: number; signal?: AbortSignal }
): Promise<ManualMarketData | null> {
  try {
    const [ptfResp, resResp] = await Promise.all([
      fetch(EMBEDDED_EPIAS_PTF_URL, { signal: options?.signal }),
      fetch(EMBEDDED_EPIAS_RES_URL, { signal: options?.signal }),
    ]);

    const ptfText = ptfResp.ok ? await ptfResp.text() : '';
    const resText = resResp.ok ? await resResp.text() : '';

    return buildEmbeddedDefaultEpiasData(ptfText, resText, { usdToTry: options?.usdToTry });
  } catch {
    return null;
  }
}

/**
 * Removes either the PTF part or the RES/Generation part from merged manual market data,
 * re-reconciling the remaining part cleanly (or returning null if nothing remains).
 */
export function removeManualMarketPart(
  current: ManualMarketData | null,
  part: 'ptf' | 'res'
): ManualMarketData | null {
  if (!current) return null;

  const nextPtf = part === 'ptf' ? null : (current.ptf ?? null);
  const nextPtfFileName = part === 'ptf' ? null : (current.ptfFileName ?? null);
  const nextNationalRes = part === 'res' ? null : (current.nationalRes ?? null);
  const nextFarms = part === 'res' ? [] : current.farms;
  const nextResFileName = part === 'res' ? null : (current.resFileName ?? null);

  if (!nextPtf && !nextNationalRes && nextFarms.length === 0) {
    return null;
  }

  const reconciled = reconcileEpiasDateHourMatching(nextPtf, nextNationalRes, nextFarms);
  const remainingFileNames = Array.from(
    new Set([nextPtfFileName, nextResFileName].filter((v): v is string => Boolean(v)))
  );
  const hasPtf = Boolean(reconciled.ptf);
  const hasRes = Boolean(reconciled.nationalRes) || reconciled.farms.length > 0;
  const formatKind: ManualMarketFormatKind =
    hasPtf && hasRes
      ? 'epias_combined'
      : hasPtf
        ? 'epias_ptf'
        : reconciled.nationalRes
          ? 'epias_res_national'
          : 'epias_res_plant';

  return {
    fileName: remainingFileNames.join(' + ') || current.fileName,
    ptfFileName: nextPtfFileName,
    resFileName: nextResFileName,
    loadedAtIso: new Date().toISOString(),
    formatKind,
    defaultPriceUsdPerMWh: reconciled.ptf?.usdPerMWh,
    defaultPriceTryPerMWh: reconciled.ptf?.tryPerMWh,
    ptf: reconciled.ptf,
    nationalRes: reconciled.nationalRes,
    farms: reconciled.farms,
    dateMatch: reconciled.dateMatch,
  };
}

export function isEmbeddedEpiasDismissed(): boolean {
  try {
    return window.localStorage.getItem(EMBEDDED_EPIAS_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function setEmbeddedEpiasDismissed(dismissed: boolean): void {
  try {
    if (dismissed) {
      window.localStorage.setItem(EMBEDDED_EPIAS_DISMISSED_KEY, '1');
    } else {
      window.localStorage.removeItem(EMBEDDED_EPIAS_DISMISSED_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadStoredMarketProxyUrl(): string {
  try {
    return window.localStorage.getItem(MARKET_PROXY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveStoredMarketProxyUrl(url: string): void {
  try {
    const clean = url.trim();
    if (!clean) {
      window.localStorage.removeItem(MARKET_PROXY_STORAGE_KEY);
    } else {
      window.localStorage.setItem(MARKET_PROXY_STORAGE_KEY, clean);
    }
  } catch {
    // Ignore storage quota errors
  }
}
