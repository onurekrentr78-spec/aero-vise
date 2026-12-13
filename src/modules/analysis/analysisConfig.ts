export type CurrencyCode = 'TRY' | 'USD' | 'EUR';
export type TerrainClass = 'coastal' | 'open_plain' | 'ridge';

export type TurbineCategoryId =
  | 'all'
  | 'mikro_hawt'
  | 'kirsal_ipard'
  | 'ticari_sanayi'
  | 'ic_bolge'
  | 'utility_buyuk';

export type SubscriberProfileId =
  | 'industry_3shift'
  | 'industry_2shift'
  | 'commercial_1shift'
  | 'agri_ipard'
  | 'residential';

export interface WindPresetSite {
  id: string;
  nameTr: string;
  nameEn: string;
  regionTr: string;
  regionEn: string;
  lat: number;
  lng: number;
  baseWindSpeed80m: number; // m/s at 80m hub height
  elevationM: number;
  terrain: TerrainClass;
  suitabilityNoteTr: string;
  suitabilityNoteEn: string;
}

export interface TurbineCatalogItem {
  id: string;
  name: string;
  ratedPowerKW: number;
  ratedPowerMW: number;
  powerBadge: string;
  iecClass: string;
  rotorDiameterM: number;
  hubHeightsM: number[];
  defaultHubHeightM: number;
  capexPerKWUsd: number;
  capexPerMWUsd: number;
  category: Exclude<TurbineCategoryId, 'all'>;
  cutInMs: number;
  ratedMs: number;
  cutOutMs: number;
  cpEfficiencyFactor: number;
  noteTr: string;
  noteEn: string;
}

export interface TurbinePreset {
  id: string;
  label: string;
  ratedPowerMW: number;
  rotorDiameterM: number;
  defaultHubHeightM: number;
  capexPerMWUsd: number;
}

export interface SubstationInfo {
  name: string;
  remainingMWe: number;
  voltageKv: string;
  status: 'available' | 'limited' | 'congested';
  noteTr: string;
  noteEn: string;
}

export interface AnalysisQuickPreset {
  id: string;
  chipLabel: string;
  siteTitleTr: string;
  siteTitleEn: string;
  lat: number;
  lng: number;
  elevationM: number;
  terrain: TerrainClass;
  defaultTurbineId: string;
  defaultHubHeightM: number;
  defaultConsumptionMWh: number;
  baselineWind100m: number;
  hellmannAlpha: number;
  weibullK: number;
  weibullA: number;
  dominantDirection: string;
  gwaFactor: number;
  deltaZM: number;
  regionKey: 'karabuk' | 'eskisehir' | 'izmir' | 'bavaria';
  substation: SubstationInfo;
}

export interface SubscriberProfile {
  id: SubscriberProfileId;
  labelTr: string;
  labelEn: string;
  tariffUsdPerKwh: number;
  /** 24-hour normalized consumption weight curve (sum normalized in calculation) */
  hourlyLoadWeights: number[];
}

export interface SiteHunterCandidate {
  id: string;
  name: string;
  subtitleTr: string;
  subtitleEn: string;
  lat: number;
  lng: number;
  elevationM: number;
  fallbackWind100m: number;
  fallbackPowerDensity: number;
  fallbackCfPct: number;
  badgeTr?: string;
  badgeEn?: string;
}

export interface SiteHunterRegion {
  id: string;
  labelTr: string;
  labelEn: string;
  center: [number, number];
  zoom: number;
  candidates: SiteHunterCandidate[];
}

export const FX_RATES_FROM_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 0.92,
  TRY: 36.4,
};

export function updateLiveFxRates(rates: Partial<Record<CurrencyCode, number>>): void {
  if (typeof rates.EUR === 'number' && Number.isFinite(rates.EUR) && rates.EUR > 0.1 && rates.EUR < 5) {
    FX_RATES_FROM_USD.EUR = Number(rates.EUR.toFixed(4));
  }
  if (typeof rates.TRY === 'number' && Number.isFinite(rates.TRY) && rates.TRY > 1 && rates.TRY < 1000) {
    FX_RATES_FROM_USD.TRY = Number(rates.TRY.toFixed(4));
  }
  FX_RATES_FROM_USD.USD = 1;
}

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; code: CurrencyCode; locale: string }
> = {
  TRY: { symbol: '₺', code: 'TRY', locale: 'tr-TR' },
  USD: { symbol: '$', code: 'USD', locale: 'en-US' },
  EUR: { symbol: '€', code: 'EUR', locale: 'de-DE' },
};

export const TERRAIN_CONFIG: Record<
  TerrainClass,
  {
    shearAlpha: number;
    lossFactor: number;
    labelTr: string;
    labelEn: string;
  }
> = {
  coastal: {
    shearAlpha: 0.13,
    lossFactor: 0.9,
    labelTr: 'Açık Kıyı / Düşük Pürüzlülük',
    labelEn: 'Open Coast / Low Roughness',
  },
  open_plain: {
    shearAlpha: 0.17,
    lossFactor: 0.87,
    labelTr: 'Tarım Arazisi / Açık Ova',
    labelEn: 'Farmland / Open Plain',
  },
  ridge: {
    shearAlpha: 0.186,
    lossFactor: 0.908,
    labelTr: 'Sırt / Engebeli Tepe',
    labelEn: 'Ridge / Complex Terrain',
  },
};

export const TURBINE_CATEGORIES: Array<{
  id: TurbineCategoryId;
  labelTr: string;
  labelEn: string;
}> = [
  { id: 'all', labelTr: 'Tümü', labelEn: 'All' },
  { id: 'mikro_hawt', labelTr: 'Mikro (10 kW)', labelEn: 'Micro (10 kW)' },
  { id: 'kirsal_ipard', labelTr: 'Kırsal / IPARD (90–500 kW)', labelEn: 'Rural / IPARD (90–500 kW)' },
  { id: 'ticari_sanayi', labelTr: 'Sanayi / OSB (1–2.3 MW)', labelEn: 'Industrial (1–2.3 MW)' },
  { id: 'ic_bolge', labelTr: 'İç Bölge (3.6 MW)', labelEn: 'Inland Class III (3.6 MW)' },
  { id: 'utility_buyuk', labelTr: 'Büyük Ölçek (4.2–6.2 MW)', labelEn: 'Utility Scale (4.2–6.2 MW)' },
];

export const DEFAULT_TURBINE_ID = 'ewt-dw61-1000';

export const LEGACY_TURBINE_ID_MAP: Record<string, string> = {
  'hummer-10kw': 'bergey-excel-10',
  'aeolos-20kw': 'eocycle-eox-m26',
  'ewt-500kw': 'ewt-dw54-500',
  'senvion-1mw': 'ewt-dw61-1000',
  'enercon-2300': 'enercon-e82-e2',
  'nordex-3600': 'nordex-n131-3600',
  'vestas-4200': 'vestas-v150-4200',
};

export const TURBINE_CATALOG: TurbineCatalogItem[] = [
  {
    id: 'bergey-excel-10',
    name: 'Bergey Excel 10 (10 kW)',
    ratedPowerKW: 10,
    ratedPowerMW: 0.01,
    powerBadge: '10 kW',
    iecClass: 'IEC 61400-2 Small',
    rotorDiameterM: 7.0,
    hubHeightsM: [24, 30, 37, 49],
    defaultHubHeightM: 30,
    capexPerKWUsd: 5200,
    capexPerMWUsd: 5_200_000,
    category: 'mikro_hawt',
    cutInMs: 2.5,
    ratedMs: 11.6,
    cutOutMs: 25.0,
    cpEfficiencyFactor: 0.84,
    noteTr: 'ABD menşeli doğrudan tahrikli gerçek mikro türbin (konut, çiftlik ve baz istasyonu)',
    noteEn: 'US-built direct-drive small HAWT (rural homes, farms & off-grid sites)',
  },
  {
    id: 'eocycle-eox-m26',
    name: 'Eocycle EOX M-26 (90 kW)',
    ratedPowerKW: 90,
    ratedPowerMW: 0.09,
    powerBadge: '90 kW',
    iecClass: 'IEC Class IIIA',
    rotorDiameterM: 26,
    hubHeightsM: [30, 36, 42],
    defaultHubHeightM: 36,
    capexPerKWUsd: 2450,
    capexPerMWUsd: 2_450_000,
    category: 'kirsal_ipard',
    cutInMs: 2.75,
    ratedMs: 10.5,
    cutOutMs: 20.0,
    cpEfficiencyFactor: 0.94,
    noteTr: '26m rotorlu doğrudan tahrikli dağıtık rüzgar türbini — tarımsal işletme ve soğuk hava deposu',
    noteEn: '26m-rotor direct-drive distributed turbine for farms & cold storage facilities',
  },
  {
    id: 'ewt-dw54-500',
    name: 'EWT DW54-500 (500 kW)',
    ratedPowerKW: 500,
    ratedPowerMW: 0.5,
    powerBadge: '500 kW',
    iecClass: 'IEC Class IIIA',
    rotorDiameterM: 54,
    hubHeightsM: [40, 50, 59],
    defaultHubHeightM: 50,
    capexPerKWUsd: 1350,
    capexPerMWUsd: 1_350_000,
    category: 'kirsal_ipard',
    cutInMs: 2.5,
    ratedMs: 10.0,
    cutOutMs: 25.0,
    cpEfficiencyFactor: 0.99,
    noteTr: 'Hollanda menşeli dişlisiz doğrudan tahrik; IPARD III kırsal ve KOBİ öz tüketimi için ideal',
    noteEn: 'Dutch gearless direct-drive turbine; ideal for IPARD III rural & SME self-consumption',
  },
  {
    id: 'ewt-dw61-1000',
    name: 'EWT DW61-1000 (1.0 MW)',
    ratedPowerKW: 1000,
    ratedPowerMW: 1.0,
    powerBadge: '1.0 MW',
    iecClass: 'IEC Class IIA',
    rotorDiameterM: 61,
    hubHeightsM: [46, 69, 75, 90, 100],
    defaultHubHeightM: 75,
    capexPerKWUsd: 1220,
    capexPerMWUsd: 1_220_000,
    category: 'ticari_sanayi',
    cutInMs: 2.5,
    ratedMs: 12.5,
    cutOutMs: 25.0,
    cpEfficiencyFactor: 1.0,
    noteTr: '61m rotorlu doğrudan tahrikli 1 MW ticari/sanayi sınıfı — OSB ve 3 vardiya fabrikalar',
    noteEn: '61m-rotor direct-drive 1 MW commercial/industrial class for factories & industrial parks',
  },
  {
    id: 'vestas-v110-2000',
    name: 'Vestas V110-2.0 MW',
    ratedPowerKW: 2000,
    ratedPowerMW: 2.0,
    powerBadge: '2.0 MW',
    iecClass: 'IEC Class IIIA',
    rotorDiameterM: 110,
    hubHeightsM: [80, 95, 125],
    defaultHubHeightM: 95,
    capexPerKWUsd: 1140,
    capexPerMWUsd: 1_140_000,
    category: 'ticari_sanayi',
    cutInMs: 3.0,
    ratedMs: 11.5,
    cutOutMs: 20.0,
    cpEfficiencyFactor: 1.02,
    noteTr: '110m geniş rotorla düşük-orta rüzgarlı iç bölgelerde yüksek kapasite faktörü sunan 2 MW platform',
    noteEn: 'Large 110m rotor delivering high capacity factors on low-to-medium wind inland sites',
  },
  {
    id: 'enercon-e82-e2',
    name: 'Enercon E-82 E2 (2.3 MW)',
    ratedPowerKW: 2300,
    ratedPowerMW: 2.3,
    powerBadge: '2.3 MW',
    iecClass: 'IEC Class IIA',
    rotorDiameterM: 82,
    hubHeightsM: [78, 98, 108, 138],
    defaultHubHeightM: 98,
    capexPerKWUsd: 1120,
    capexPerMWUsd: 1_120_000,
    category: 'ticari_sanayi',
    cutInMs: 2.5,
    ratedMs: 12.0,
    cutOutMs: 28.0,
    cpEfficiencyFactor: 0.99,
    noteTr: 'Türkiye RES sahalarında yaygın kullanılan dişlisiz doğrudan tahrikli ve fırtına kontrollü model',
    noteEn: 'Proven gearless direct-drive turbine widely deployed across Turkish wind farms with Storm Control',
  },
  {
    id: 'nordex-n131-3600',
    name: 'Nordex N131/3600 (3.6 MW)',
    ratedPowerKW: 3600,
    ratedPowerMW: 3.6,
    powerBadge: '3.6 MW',
    iecClass: 'IEC Class IIIA',
    rotorDiameterM: 131,
    hubHeightsM: [84, 106, 114, 134],
    defaultHubHeightM: 114,
    capexPerKWUsd: 1060,
    capexPerMWUsd: 1_060_000,
    category: 'ic_bolge',
    cutInMs: 3.0,
    ratedMs: 12.0,
    cutOutMs: 20.0,
    cpEfficiencyFactor: 1.04,
    noteTr: '131m rotorla iç Anadolu ve düşük-orta rüzgar koridorları için optimize edilmiş 3.6 MW sınıfı',
    noteEn: '131m-rotor 3.6 MW platform optimized for low-to-medium wind inland corridors',
  },
  {
    id: 'enercon-e138-ep3',
    name: 'Enercon E-138 EP3 E2 (4.2 MW)',
    ratedPowerKW: 4200,
    ratedPowerMW: 4.2,
    powerBadge: '4.2 MW',
    iecClass: 'IEC Class IIIA',
    rotorDiameterM: 138.6,
    hubHeightsM: [81, 99, 111, 131, 160],
    defaultHubHeightM: 111,
    capexPerKWUsd: 1040,
    capexPerMWUsd: 1_040_000,
    category: 'utility_buyuk',
    cutInMs: 2.5,
    ratedMs: 10.8,
    cutOutMs: 25.0,
    cpEfficiencyFactor: 1.05,
    noteTr: '138.6m rotor ve kalıcı mıknatıslı doğrudan tahrik EP3 platformu; düşük rüzgar yüksek verim',
    noteEn: '138.6m rotor permanent-magnet direct-drive EP3 platform for low-wind utility sites',
  },
  {
    id: 'vestas-v150-4200',
    name: 'Vestas V150-4.2 MW',
    ratedPowerKW: 4200,
    ratedPowerMW: 4.2,
    powerBadge: '4.2 MW',
    iecClass: 'IEC Class IIIB',
    rotorDiameterM: 150,
    hubHeightsM: [105, 125, 145, 166],
    defaultHubHeightM: 125,
    capexPerKWUsd: 1020,
    capexPerMWUsd: 1_020_000,
    category: 'utility_buyuk',
    cutInMs: 3.0,
    ratedMs: 9.9,
    cutOutMs: 22.5,
    cpEfficiencyFactor: 1.07,
    noteTr: '150m süpürme çapı ve 9.9 m/s nominal hızla düşük-orta rüzgar sahalarında lider üretim',
    noteEn: '150m swept diameter and 9.9 m/s rated speed maximizing AEP on low-to-medium wind sites',
  },
  {
    id: 'nordex-n149-5x',
    name: 'Nordex N149/5.X (5.7 MW)',
    ratedPowerKW: 5700,
    ratedPowerMW: 5.7,
    powerBadge: '5.7 MW',
    iecClass: 'IEC Class S (Delta4000)',
    rotorDiameterM: 149.1,
    hubHeightsM: [105, 125, 135, 155, 164],
    defaultHubHeightM: 125,
    capexPerKWUsd: 990,
    capexPerMWUsd: 990_000,
    category: 'utility_buyuk',
    cutInMs: 3.0,
    ratedMs: 12.0,
    cutOutMs: 26.0,
    cpEfficiencyFactor: 1.06,
    noteTr: 'Delta4000 serisi esnek 5.X MW işletme modu; yüksek kapasiteli lisanslı ve büyük öz tüketim RES',
    noteEn: 'Delta4000 series flexible 5.X MW platform for utility-scale & large industrial wind parks',
  },
  {
    id: 'vestas-v162-6200',
    name: 'Vestas V162-6.2 MW EnVentus',
    ratedPowerKW: 6200,
    ratedPowerMW: 6.2,
    powerBadge: '6.2 MW',
    iecClass: 'IEC Class S (EnVentus)',
    rotorDiameterM: 162,
    hubHeightsM: [119, 125, 148, 166],
    defaultHubHeightM: 125,
    capexPerKWUsd: 980,
    capexPerMWUsd: 980_000,
    category: 'utility_buyuk',
    cutInMs: 3.0,
    ratedMs: 10.0,
    cutOutMs: 25.0,
    cpEfficiencyFactor: 1.08,
    noteTr: '20.612 m² süpürme alanlı yeni nesil EnVentus 6.2 MW türbin — büyük ölçekli yüksek AEP',
    noteEn: 'Next-generation EnVentus 6.2 MW turbine with 20,612 m² swept area for maximum utility AEP',
  },
];

export function resolveTurbineCatalogItem(id: string | undefined | null): TurbineCatalogItem | undefined {
  if (!id) return undefined;
  const mappedId = LEGACY_TURBINE_ID_MAP[id] ?? id;
  return TURBINE_CATALOG.find((t) => t.id === mappedId);
}

export const SUBSCRIBER_PROFILES: SubscriberProfile[] = [
  {
    id: 'industry_3shift',
    labelTr: '3 Vardiya Sanayi (7/24 Dengeli)',
    labelEn: '3-Shift Industry (24/7 Balanced)',
    tariffUsdPerKwh: 0.112,
    hourlyLoadWeights: [
      0.92, 0.90, 0.90, 0.90, 0.92, 0.95, 1.0, 1.06, 1.12, 1.15, 1.16, 1.15,
      1.12, 1.14, 1.15, 1.14, 1.10, 1.06, 1.02, 0.98, 0.96, 0.94, 0.93, 0.92,
    ],
  },
  {
    id: 'industry_2shift',
    labelTr: '2 Vardiya Sanayi (06:00–22:00)',
    labelEn: '2-Shift Industry (06:00–22:00)',
    tariffUsdPerKwh: 0.116,
    hourlyLoadWeights: [
      0.32, 0.30, 0.30, 0.30, 0.34, 0.55, 1.05, 1.25, 1.38, 1.42, 1.44, 1.40,
      1.32, 1.38, 1.42, 1.40, 1.35, 1.28, 1.18, 1.12, 1.04, 0.85, 0.45, 0.34,
    ],
  },
  {
    id: 'commercial_1shift',
    labelTr: 'Tek Vardiya Ticarethane (08:00–18:00)',
    labelEn: 'Single-Shift Commercial (08:00–18:00)',
    tariffUsdPerKwh: 0.128,
    hourlyLoadWeights: [
      0.22, 0.20, 0.20, 0.20, 0.22, 0.28, 0.48, 0.88, 1.45, 1.65, 1.72, 1.70,
      1.55, 1.62, 1.68, 1.62, 1.48, 1.18, 0.65, 0.42, 0.34, 0.28, 0.24, 0.22,
    ],
  },
  {
    id: 'agri_ipard',
    labelTr: 'Tarımsal Sulama / Soğuk Hava (IPARD III)',
    labelEn: 'Agricultural Irrigation / Cold Storage (IPARD III)',
    tariffUsdPerKwh: 0.098,
    hourlyLoadWeights: [
      0.75, 0.72, 0.70, 0.72, 0.82, 1.05, 1.25, 1.32, 1.28, 1.22, 1.15, 1.10,
      1.08, 1.12, 1.16, 1.20, 1.22, 1.18, 1.06, 0.95, 0.88, 0.82, 0.78, 0.76,
    ],
  },
  {
    id: 'residential',
    labelTr: 'Mesken / Konut & Mikro Öz Tüketim',
    labelEn: 'Residential & Micro Self-Consumption',
    tariffUsdPerKwh: 0.088,
    hourlyLoadWeights: [
      0.55, 0.48, 0.45, 0.45, 0.48, 0.58, 0.85, 1.10, 1.02, 0.85, 0.78, 0.82,
      0.88, 0.84, 0.82, 0.88, 1.05, 1.28, 1.52, 1.65, 1.58, 1.38, 1.05, 0.72,
    ],
  },
];

export const ANALYSIS_QUICK_PRESETS: AnalysisQuickPreset[] = [
  {
    id: 'karabuk-ovacik',
    chipLabel: 'Karabük / Ovacık',
    siteTitleTr: 'Ovacık Yaylası, Karabük (R3 Karabük 2 RES Sırtı)',
    siteTitleEn: 'Ovacik Plateau, Karabuk (R3 Karabuk 2 WPP Ridge)',
    lat: 41.072,
    lng: 32.938,
    elevationM: 1164,
    terrain: 'ridge',
    defaultTurbineId: 'ewt-dw61-1000',
    defaultHubHeightM: 75,
    defaultConsumptionMWh: 3200,
    baselineWind100m: 6.37,
    hellmannAlpha: 0.186,
    weibullK: 1.9,
    weibullA: 7.18,
    dominantDirection: 'NW',
    gwaFactor: 2.32,
    deltaZM: 175,
    regionKey: 'karabuk',
    substation: {
      name: 'Karabük TM / Eskipazar-Ovacık Fideri',
      remainingMWe: 14.5,
      voltageKv: '154/34.5 kV',
      status: 'limited',
      noteTr: 'Dağıtım seviyesinde sınırlı kapasite; R3 Karabük 2 RES (20 MWe) bölgesi.',
      noteEn: 'Limited distribution capacity; R3 Karabuk 2 WPP (20 MWe) zone.',
    },
  },
  {
    id: 'eskisehir-sivrihisar',
    chipLabel: 'Eskişehir / Sivrihisar',
    siteTitleTr: 'Sivrihisar Platosu, Eskişehir (İç Anadolu Koridoru)',
    siteTitleEn: 'Sivrihisar Plateau, Eskisehir (Central Anatolia Corridor)',
    lat: 39.45,
    lng: 31.53,
    elevationM: 1085,
    terrain: 'open_plain',
    defaultTurbineId: 'ewt-dw61-1000',
    defaultHubHeightM: 75,
    defaultConsumptionMWh: 3200,
    baselineWind100m: 6.68,
    hellmannAlpha: 0.172,
    weibullK: 2.05,
    weibullA: 7.52,
    dominantDirection: 'NNE',
    gwaFactor: 1.48,
    deltaZM: 92,
    regionKey: 'eskisehir',
    substation: {
      name: 'Sivrihisar TM / OSB Fideri',
      remainingMWe: 28.0,
      voltageKv: '154/34.5 kV',
      status: 'available',
      noteTr: 'OSB ve 5.1.c/5.1.h sanayi öz tüketimi için uygun trafo kapasitesi mevcut.',
      noteEn: 'Available substation capacity for industrial 5.1.c/5.1.h self-consumption.',
    },
  },
  {
    id: 'izmir-alacati',
    chipLabel: 'İzmir / Alaçatı',
    siteTitleTr: 'Alaçatı — Çeşme Rüzgar Koridoru, İzmir',
    siteTitleEn: 'Alacati — Cesme Wind Corridor, Izmir',
    lat: 38.282,
    lng: 26.377,
    elevationM: 118,
    terrain: 'coastal',
    defaultTurbineId: 'ewt-dw61-1000',
    defaultHubHeightM: 75,
    defaultConsumptionMWh: 3200,
    baselineWind100m: 8.42,
    hellmannAlpha: 0.132,
    weibullK: 2.18,
    weibullA: 9.48,
    dominantDirection: 'N',
    gwaFactor: 1.16,
    deltaZM: 42,
    regionKey: 'izmir',
    substation: {
      name: 'Urla — Alaçatı TM (154 kV)',
      remainingMWe: 4.2,
      voltageKv: '154/34.5 kV',
      status: 'congested',
      noteTr: 'Yüksek RES yoğunluğu nedeniyle şebeke kapasitesi kritik; 5.1.ç sıfır veriş + BESS önerilir.',
      noteEn: 'Substation capacity critical due to high RES density; 5.1.ç zero-export + BESS advised.',
    },
  },
  {
    id: 'karabuk-merkez',
    chipLabel: 'Karabük Merkez (10 kW)',
    siteTitleTr: 'Karabük Merkez (Vadi Tabanı — 10 kW Mikro Test)',
    siteTitleEn: 'Karabuk Center (Valley Floor — 10 kW Micro Test)',
    lat: 41.2061,
    lng: 32.6204,
    elevationM: 311,
    terrain: 'ridge',
    defaultTurbineId: 'bergey-excel-10',
    defaultHubHeightM: 30,
    defaultConsumptionMWh: 18,
    baselineWind100m: 2.65,
    hellmannAlpha: 0.242,
    weibullK: 1.52,
    weibullA: 2.94,
    dominantDirection: 'WNW',
    gwaFactor: 0.92,
    deltaZM: -84,
    regionKey: 'karabuk',
    substation: {
      name: 'Karabük Merkez AG/OG Dağıtım Fideri',
      remainingMWe: 14.5,
      voltageKv: '34.5/0.4 kV',
      status: 'limited',
      noteTr: 'Çukur vadi yerleşimi: yüksek türbülans ve düşük rüzgar hızı nedeniyle düşük verim uyarısı.',
      noteEn: 'Valley settlement: low yield warning due to high turbulence and low wind speed.',
    },
  },
  {
    id: 'bavaria-de',
    chipLabel: 'Bavaria / DE (EU)',
    siteTitleTr: 'Regensburg — Bavaria Inland Ridge, DE (EU)',
    siteTitleEn: 'Regensburg — Bavaria Inland Ridge, DE (EU)',
    lat: 49.0134,
    lng: 12.1016,
    elevationM: 428,
    terrain: 'open_plain',
    defaultTurbineId: 'nordex-n131-3600',
    defaultHubHeightM: 134,
    defaultConsumptionMWh: 9500,
    baselineWind100m: 6.75,
    hellmannAlpha: 0.194,
    weibullK: 2.12,
    weibullA: 7.62,
    dominantDirection: 'WSW',
    gwaFactor: 1.14,
    deltaZM: 55,
    regionKey: 'bavaria',
    substation: {
      name: 'Bayernwerk 110/20 kV Regensburg Nord',
      remainingMWe: 42.0,
      voltageKv: '110/20 kV',
      status: 'available',
      noteTr: 'AB EEG 2026 & CBAM (SKDM) referans kıyaslama sahası; yüksek şebeke erişilebilirliği.',
      noteEn: 'EU EEG 2026 & CBAM reference benchmark site; high grid availability.',
    },
  },
];

export const SITE_HUNTER_REGIONS: SiteHunterRegion[] = [
  {
    id: 'karabuk',
    labelTr: 'Karabük (TR) (10 pts)',
    labelEn: 'Karabuk (TR) (10 pts)',
    center: [41.15, 32.72],
    zoom: 10,
    candidates: [
      {
        id: 'kb-ovacik',
        name: 'Ovacık Yaylası (Kuzey Sırtı)',
        subtitleTr: 'Açık yüksek plato — R3 Karabük 2 RES (20 MWe) koridoru',
        subtitleEn: 'Open high plateau — R3 Karabuk 2 WPP (20 MWe) corridor',
        lat: 41.072,
        lng: 32.938,
        elevationM: 1164,
        fallbackWind100m: 6.09,
        fallbackPowerDensity: 236,
        fallbackCfPct: 34.9,
        badgeTr: 'R3 Karabük 2 RES (20 MWe Ön Lisans Bölgesi)',
        badgeEn: 'R3 Karabuk 2 WPP (20 MWe Pre-License Zone)',
      },
      {
        id: 'kb-cerkes',
        name: 'Ovacık – Çerkeş Sınır Tepesi',
        subtitleTr: 'İç Anadolu geçiş sırtı',
        subtitleEn: 'Central Anatolia transition ridge',
        lat: 40.985,
        lng: 32.892,
        elevationM: 1326,
        fallbackWind100m: 6.09,
        fallbackPowerDensity: 233,
        fallbackCfPct: 34.6,
      },
      {
        id: 'kb-keltepe',
        name: 'Keltepe Sırtı (1.990m Hat)',
        subtitleTr: 'Yüksek dağ sırtı — güçlü serbest akış rüzgarı',
        subtitleEn: 'High mountain ridge — strong free-stream wind',
        lat: 41.051,
        lng: 32.478,
        elevationM: 1656,
        fallbackWind100m: 5.69,
        fallbackPowerDensity: 205,
        fallbackCfPct: 30.5,
      },
      {
        id: 'kb-eflani',
        name: 'Eflani Yaylası',
        subtitleTr: 'Düz yüksek plato — tarımsal IPARD III uygun',
        subtitleEn: 'Flat high plateau — IPARD III agricultural eligible',
        lat: 41.425,
        lng: 32.956,
        elevationM: 908,
        fallbackWind100m: 5.26,
        fallbackPowerDensity: 153,
        fallbackCfPct: 27.8,
      },
      {
        id: 'kb-eskipazar-sirt',
        name: 'Eskipazar Yüksekleri (Güney Sırtı)',
        subtitleTr: 'Eskipazar-Gerede geçidi rüzgar kanalı',
        subtitleEn: 'Eskipazar-Gerede pass wind channel',
        lat: 40.923,
        lng: 32.521,
        elevationM: 896,
        fallbackWind100m: 4.34,
        fallbackPowerDensity: 98,
        fallbackCfPct: 19.3,
      },
      {
        id: 'kb-safranbolu-kuzey',
        name: 'Safranbolu Kuzey Platosu (Kıranköy Üstü)',
        subtitleTr: 'Kuzey plato açık alan',
        subtitleEn: 'Northern open plateau',
        lat: 41.318,
        lng: 32.735,
        elevationM: 949,
        fallbackWind100m: 4.36,
        fallbackPowerDensity: 85,
        fallbackCfPct: 18.4,
      },
      {
        id: 'kb-eskipazar-osb',
        name: 'Eskipazar OSB / Ova Kenarı',
        subtitleTr: 'Sanayi & sulama hattı erişimi kolay',
        subtitleEn: 'Easy industrial & irrigation grid access',
        lat: 40.958,
        lng: 32.562,
        elevationM: 784,
        fallbackWind100m: 3.72,
        fallbackPowerDensity: 63,
        fallbackCfPct: 13.7,
      },
      {
        id: 'kb-yenice',
        name: 'Yenice Orman Sırtları',
        subtitleTr: 'Batı Karadeniz geçidi yüksek sırt',
        subtitleEn: 'West Black Sea pass forested ridge',
        lat: 41.201,
        lng: 32.354,
        elevationM: 446,
        fallbackWind100m: 2.35,
        fallbackPowerDensity: 17,
        fallbackCfPct: 3.6,
      },
      {
        id: 'kb-merkez',
        name: 'Karabük Merkez (Vadi Tabanı)',
        subtitleTr: 'Çukur vadi — yüksek türbülans ve düşük rüzgar',
        subtitleEn: 'Deep valley — elevated turbulence and low wind',
        lat: 41.2061,
        lng: 32.6204,
        elevationM: 311,
        fallbackWind100m: 2.11,
        fallbackPowerDensity: 10,
        fallbackCfPct: 1.9,
      },
      {
        id: 'kb-safranbolu-cukur',
        name: 'Safranbolu Merkez Çukuru',
        subtitleTr: 'Kanyon/vadi yerleşimi — düşük rüzgar',
        subtitleEn: 'Canyon/valley settlement — low wind',
        lat: 41.2508,
        lng: 32.6942,
        elevationM: 469,
        fallbackWind100m: 2.11,
        fallbackPowerDensity: 10,
        fallbackCfPct: 1.8,
      },
    ],
  },
  {
    id: 'izmir',
    labelTr: 'İzmir & Ege (TR) (6 pts)',
    labelEn: 'Izmir & Aegean (TR) (6 pts)',
    center: [38.55, 26.65],
    zoom: 9,
    candidates: [
      {
        id: 'iz-alacati',
        name: 'Alaçatı — Çeşme Sırtı',
        subtitleTr: 'Kıyı poyraz koridoru — yüksek süreklilik',
        subtitleEn: 'Coastal poyraz corridor — high persistence',
        lat: 38.282,
        lng: 26.377,
        elevationM: 118,
        fallbackWind100m: 8.42,
        fallbackPowerDensity: 615,
        fallbackCfPct: 48.2,
        badgeTr: 'Ege 1. Sınıf Kıyı Koridoru',
        badgeEn: 'Aegean Class-1 Coastal Corridor',
      },
      {
        id: 'iz-karaburun',
        name: 'Karaburun Yarımadası Tepeleri',
        subtitleTr: 'Açık deniz rüzgar koridoru',
        subtitleEn: 'Open maritime wind ridge',
        lat: 38.612,
        lng: 26.482,
        elevationM: 540,
        fallbackWind100m: 8.15,
        fallbackPowerDensity: 560,
        fallbackCfPct: 46.5,
      },
      {
        id: 'iz-aliaga',
        name: 'Aliağa — Kuzey Sanayi Sırtı',
        subtitleTr: 'OSB & liman tüketim merkezine yakın',
        subtitleEn: 'Near industrial & port load center',
        lat: 38.798,
        lng: 26.985,
        elevationM: 285,
        fallbackWind100m: 7.45,
        fallbackPowerDensity: 432,
        fallbackCfPct: 42.1,
      },
      {
        id: 'iz-bergama',
        name: 'Bergama — Kozak Yaylası',
        subtitleTr: 'Kuzey Ege yüksek plato',
        subtitleEn: 'North Aegean high plateau',
        lat: 39.218,
        lng: 27.118,
        elevationM: 615,
        fallbackWind100m: 6.95,
        fallbackPowerDensity: 345,
        fallbackCfPct: 38.4,
      },
      {
        id: 'iz-urla',
        name: 'Urla — Yağcılar Sırtı',
        subtitleTr: 'Orta yükseklik kıyı sırtı',
        subtitleEn: 'Mid-elevation coastal ridge',
        lat: 38.245,
        lng: 26.682,
        elevationM: 265,
        fallbackWind100m: 6.72,
        fallbackPowerDensity: 318,
        fallbackCfPct: 36.8,
      },
      {
        id: 'iz-kemalpasa',
        name: 'Kemalpaşa OSB (İç Vadi)',
        subtitleTr: 'Sanayi bölgesi — görece korunaklı',
        subtitleEn: 'Industrial zone — relatively sheltered',
        lat: 38.431,
        lng: 27.418,
        elevationM: 195,
        fallbackWind100m: 4.48,
        fallbackPowerDensity: 102,
        fallbackCfPct: 19.6,
      },
    ],
  },
  {
    id: 'eskisehir',
    labelTr: 'Eskişehir & İç Anadolu (TR) (5 pts)',
    labelEn: 'Eskisehir & Central Anatolia (TR) (5 pts)',
    center: [39.55, 31.15],
    zoom: 9,
    candidates: [
      {
        id: 'es-sivrihisar',
        name: 'Sivrihisar Güney Platosu',
        subtitleTr: 'Geniş açık plato — şebeke kapasitesi müsait',
        subtitleEn: 'Wide open plateau — grid capacity available',
        lat: 39.45,
        lng: 31.53,
        elevationM: 1085,
        fallbackWind100m: 6.68,
        fallbackPowerDensity: 304,
        fallbackCfPct: 37.2,
        badgeTr: 'İç Anadolu Yüksek Potansiyel',
        badgeEn: 'Central Anatolia High Potential',
      },
      {
        id: 'es-mihaliccik',
        name: 'Mihalıççık — Sündiken Sırtı',
        subtitleTr: 'Yüksek dağ sırtı — güçlü kuzey akışı',
        subtitleEn: 'High mountain ridge — strong north flow',
        lat: 39.882,
        lng: 31.495,
        elevationM: 1410,
        fallbackWind100m: 6.42,
        fallbackPowerDensity: 272,
        fallbackCfPct: 35.4,
      },
      {
        id: 'es-alpu',
        name: 'Alpu — Kuzey Yaylası',
        subtitleTr: 'Tarım & sanayi geçiş koridoru',
        subtitleEn: 'Agri & industrial transition corridor',
        lat: 39.812,
        lng: 30.954,
        elevationM: 940,
        fallbackWind100m: 5.84,
        fallbackPowerDensity: 210,
        fallbackCfPct: 31.2,
      },
      {
        id: 'es-osb',
        name: 'Eskişehir OSB Doğu Eksen',
        subtitleTr: 'Tüketim noktasına çok yakın',
        subtitleEn: 'Adjacent to major industrial demand',
        lat: 39.742,
        lng: 30.652,
        elevationM: 810,
        fallbackWind100m: 5.12,
        fallbackPowerDensity: 146,
        fallbackCfPct: 25.1,
      },
      {
        id: 'es-seyitgazi',
        name: 'Seyitgazi Güney Yaylası',
        subtitleTr: 'Kırsal / IPARD III uygun açık alan',
        subtitleEn: 'Rural / IPARD III eligible open plain',
        lat: 39.442,
        lng: 30.695,
        elevationM: 1020,
        fallbackWind100m: 5.58,
        fallbackPowerDensity: 184,
        fallbackCfPct: 29.0,
      },
    ],
  },
  {
    id: 'bavaria',
    labelTr: 'Bavaria (DE / EU) (5 pts)',
    labelEn: 'Bavaria (DE / EU) (5 pts)',
    center: [49.05, 11.9],
    zoom: 8,
    candidates: [
      {
        id: 'bv-regensburg',
        name: 'Regensburg — Oberpfalz Ridge',
        subtitleTr: 'Class III yüksek kule iç bölge sahası',
        subtitleEn: 'Class III tall-tower inland site',
        lat: 49.0134,
        lng: 12.1016,
        elevationM: 428,
        fallbackWind100m: 6.75,
        fallbackPowerDensity: 318,
        fallbackCfPct: 38.6,
        badgeTr: 'AB EEG 2026 Referans Sahası',
        badgeEn: 'EU EEG 2026 Reference Site',
      },
      {
        id: 'bv-hof',
        name: 'Hof — Frankenwald Sırtı',
        subtitleTr: 'Kuzey Bavyera yüksek rüzgar koridoru',
        subtitleEn: 'North Bavaria strong ridge corridor',
        lat: 50.312,
        lng: 11.918,
        elevationM: 580,
        fallbackWind100m: 7.12,
        fallbackPowerDensity: 374,
        fallbackCfPct: 41.2,
      },
      {
        id: 'bv-wurzburg',
        name: 'Würzburg — Mainfranken Platosu',
        subtitleTr: 'Açık tarım platosu — Class IIIA',
        subtitleEn: 'Open agricultural plateau — Class IIIA',
        lat: 49.791,
        lng: 9.953,
        elevationM: 345,
        fallbackWind100m: 6.38,
        fallbackPowerDensity: 274,
        fallbackCfPct: 35.2,
      },
      {
        id: 'bv-ingolstadt',
        name: 'Ingolstadt — Sanayi Kuzeyi',
        subtitleTr: 'Otomotiv sanayi öz tüketim hattı',
        subtitleEn: 'Automotive industrial load corridor',
        lat: 48.812,
        lng: 11.425,
        elevationM: 402,
        fallbackWind100m: 5.92,
        fallbackPowerDensity: 224,
        fallbackCfPct: 31.8,
      },
      {
        id: 'bv-augsburg',
        name: 'Augsburg — Batı Orman Sırtı',
        subtitleTr: 'Orta rüzgar iç bölge sahası',
        subtitleEn: 'Moderate wind inland site',
        lat: 48.366,
        lng: 10.742,
        elevationM: 515,
        fallbackWind100m: 5.64,
        fallbackPowerDensity: 196,
        fallbackCfPct: 29.4,
      },
    ],
  },
];

// Backward-compatible exports used by HomePage / SampleAnalysisCard / legacy tests
export const TURBINE_PRESETS: TurbinePreset[] = [
  {
    id: 'av-2200',
    label: '2.2 MW — Orta Ölçek',
    ratedPowerMW: 2.2,
    rotorDiameterM: 112,
    defaultHubHeightM: 84,
    capexPerMWUsd: 1_280_000,
  },
  {
    id: 'av-3600',
    label: '3.6 MW — Kara Tipi Standart',
    ratedPowerMW: 3.6,
    rotorDiameterM: 136,
    defaultHubHeightM: 100,
    capexPerMWUsd: 1_190_000,
  },
  {
    id: 'av-5500',
    label: '5.5 MW — Yüksek Kapasite',
    ratedPowerMW: 5.5,
    rotorDiameterM: 158,
    defaultHubHeightM: 120,
    capexPerMWUsd: 1_140_000,
  },
];

export const PRESET_WIND_SITES: WindPresetSite[] = [
  {
    id: 'cesme',
    nameTr: 'Çeşme — Alaçatı Koridoru',
    nameEn: 'Cesme — Alacati Corridor',
    regionTr: 'İzmir, Ege',
    regionEn: 'Izmir, Aegean',
    lat: 38.304,
    lng: 26.372,
    baseWindSpeed80m: 8.4,
    elevationM: 115,
    terrain: 'coastal',
    suitabilityNoteTr: 'Yüksek kıyı rüzgar sürekliliği, düşük türbülans profili.',
    suitabilityNoteEn: 'High coastal wind consistency with low turbulence profile.',
  },
  {
    id: 'bandirma',
    nameTr: 'Bandırma — Kapıdağ Sırtı',
    nameEn: 'Bandirma — Kapidag Ridge',
    regionTr: 'Balıkesir, Güney Marmara',
    regionEn: 'Balikesir, South Marmara',
    lat: 40.352,
    lng: 27.971,
    baseWindSpeed80m: 7.9,
    elevationM: 210,
    terrain: 'coastal',
    suitabilityNoteTr: 'Marmara kuzeydoğu poyraz koridoru, güçlü şebeke yakınlığı.',
    suitabilityNoteEn: 'Marmara northeast wind corridor with strong grid proximity.',
  },
  {
    id: 'canakkale',
    nameTr: 'Çanakkale — Bozcaada Hattı',
    nameEn: 'Canakkale — Bozcaada Line',
    regionTr: 'Çanakkale, Kuzey Ege',
    regionEn: 'Canakkale, North Aegean',
    lat: 39.835,
    lng: 26.185,
    baseWindSpeed80m: 8.7,
    elevationM: 90,
    terrain: 'coastal',
    suitabilityNoteTr: 'Türkiye’nin en istikrarlı yıllık rüzgar yoğunluk bölgelerinden biri.',
    suitabilityNoteEn: 'One of the highest-persistence annual wind density corridors in Turkey.',
  },
  {
    id: 'belen',
    nameTr: 'Belen Geçidi — Amanos',
    nameEn: 'Belen Pass — Amanos',
    regionTr: 'Hatay, Doğu Akdeniz',
    regionEn: 'Hatay, East Mediterranean',
    lat: 36.491,
    lng: 36.195,
    baseWindSpeed80m: 8.1,
    elevationM: 640,
    terrain: 'ridge',
    suitabilityNoteTr: 'Doğal vadi kanal etkisi ile yüksek kapasite faktörü.',
    suitabilityNoteEn: 'Natural valley channeling effect supporting high capacity factor.',
  },
  {
    id: 'sivas',
    nameTr: 'Kangal — Yüksek Yayla',
    nameEn: 'Kangal — High Plateau',
    regionTr: 'Sivas, İç Anadolu',
    regionEn: 'Sivas, Central Anatolia',
    lat: 39.238,
    lng: 37.386,
    baseWindSpeed80m: 6.9,
    elevationM: 1480,
    terrain: 'open_plain',
    suitabilityNoteTr: 'Geniş parsel müsaitliği; yüksek irtifa hava yoğunluğu düzeltmesi uygulanır.',
    suitabilityNoteEn: 'Ample land availability; high-altitude air density adjustment applied.',
  },
  {
    id: 'tekirdag',
    nameTr: 'Şarköy — Ganos Yamaçları',
    nameEn: 'Sarkoy — Ganos Slopes',
    regionTr: 'Tekirdağ, Trakya',
    regionEn: 'Tekirdag, Thrace',
    lat: 40.662,
    lng: 27.142,
    baseWindSpeed80m: 7.7,
    elevationM: 320,
    terrain: 'ridge',
    suitabilityNoteTr: 'Sanayi tüketim merkezlerine yakın, dengeli mevsimsel üretim.',
    suitabilityNoteEn: 'Close to industrial demand centers with balanced seasonal generation.',
  },
];

export const DEFAULT_TARIFF_USD_PER_KWH = 0.082;
export const DEFAULT_OPEX_RATE = 0.026;
export const CO2_TONS_PER_MWH = 0.43;
export const CBAM_EUR_PER_TON_CO2 = 80;
