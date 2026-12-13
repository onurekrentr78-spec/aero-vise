import type { TurbineCatalogItem } from './analysisConfig';

export type GeneratorMotorTypeId =
  | 'pmsg_direct'
  | 'dfig_geared'
  | 'eesg_direct'
  | 'scig_geared';

export interface GeneratorMotorSpec {
  id: GeneratorMotorTypeId;
  shortLabel: string;
  labelTr: string;
  labelEn: string;
  efficiencyMultiplier: number; // applied to turbine Cp factor
  capexMultiplier: number; // applied to CAPEX/kW
  noteTr: string;
  noteEn: string;
}

export const GENERATOR_MOTOR_CATALOG: GeneratorMotorSpec[] = [
  {
    id: 'pmsg_direct',
    shortLabel: 'PMSG (Direct Drive)',
    labelTr: 'PMSG — Sabit Mıknatıslı Senkron (Dişlisiz / Direct Drive)',
    labelEn: 'PMSG — Permanent Magnet Synchronous (Direct Drive)',
    efficiencyMultiplier: 1.03,
    capexMultiplier: 1.04,
    noteTr: 'Dişli kutusu yok; düşük rüzgarlarda yüksek verim ve düşük bakım gereksinimi.',
    noteEn: 'Gearless design; higher partial-load efficiency and lower mechanical maintenance.',
  },
  {
    id: 'dfig_geared',
    shortLabel: 'DFIG (Dişli Kutulu)',
    labelTr: 'DFIG — Çift Beslemeli Asenkron Jeneratör (Dişli Kutulu)',
    labelEn: 'DFIG — Doubly-Fed Induction Generator (Geared)',
    efficiencyMultiplier: 1.0,
    capexMultiplier: 1.0,
    noteTr: 'Sanayi standardı değişken hızlı motor; maliyet/performans dengesi yüksek.',
    noteEn: 'Industry-standard variable-speed drivetrain with optimal CAPEX/yield balance.',
  },
  {
    id: 'eesg_direct',
    shortLabel: 'EESG (Enercon Tipi)',
    labelTr: 'EESG — Elektrik Uyartımlı Senkron Motor (Dişlisiz)',
    labelEn: 'EESG — Electrically Excited Synchronous (Direct Drive)',
    efficiencyMultiplier: 1.01,
    capexMultiplier: 1.03,
    noteTr: 'Nadir toprak mıknatısı gerektirmez; şebeke reaktif güç desteği güçlüdür.',
    noteEn: 'Rare-earth-free direct drive with strong reactive grid support.',
  },
  {
    id: 'scig_geared',
    shortLabel: 'SCIG (Sabit Hızlı)',
    labelTr: 'SCIG — Sincap Kafesli Asenkron Motor (Klasik)',
    labelEn: 'SCIG — Squirrel-Cage Induction Generator (Classic)',
    efficiencyMultiplier: 0.94,
    capexMultiplier: 0.92,
    noteTr: 'Daha düşük ilk yatırım maliyeti; değişken rüzgarlarda verim görece düşüktür.',
    noteEn: 'Lower upfront CAPEX; slightly lower aerodynamic efficiency across variable winds.',
  },
];

export interface CustomTurbineConfig {
  enabled: boolean;
  name: string;
  ratedPowerKW: number;
  rotorDiameterM: number;
  motorTypeId: GeneratorMotorTypeId;
  cutInMs: number;
  ratedMs: number;
  cutOutMs: number;
  capexPerKWUsd: number;
}

export const DEFAULT_CUSTOM_TURBINE_CONFIG: CustomTurbineConfig = {
  enabled: false,
  name: 'Özel Türbin & Motor 1.5 MW',
  ratedPowerKW: 1500,
  rotorDiameterM: 92,
  motorTypeId: 'pmsg_direct',
  cutInMs: 2.5,
  ratedMs: 10.5,
  cutOutMs: 25.0,
  capexPerKWUsd: 1180,
};

export function clampTurbineCount(raw: number): number {
  if (!Number.isFinite(raw)) return 1;
  return Math.max(1, Math.min(100, Math.round(raw)));
}

export function clampHubHeightM(raw: number): number {
  if (!Number.isFinite(raw)) return 100;
  return Math.max(10, Math.min(220, Math.round(raw)));
}

export function getGeneratorMotorSpec(id: GeneratorMotorTypeId): GeneratorMotorSpec {
  return (
    GENERATOR_MOTOR_CATALOG.find((m) => m.id === id) ?? GENERATOR_MOTOR_CATALOG[1]
  );
}

/**
 * Builds an active TurbineCatalogItem from either a customized turbine/motor configuration
 * or a standard catalog turbine paired with a selected generator/motor drivetrain.
 */
export function resolveActiveTurbine(
  baseTurbine: TurbineCatalogItem,
  customConfig: CustomTurbineConfig,
  hubHeightM: number
): TurbineCatalogItem {
  const motor = getGeneratorMotorSpec(customConfig.motorTypeId);

  if (!customConfig.enabled) {
    // Even for catalog turbines, allow user's selected motor/generator drivetrain adjustment
    if (customConfig.motorTypeId === 'dfig_geared') {
      return baseTurbine;
    }
    return {
      ...baseTurbine,
      name: `${baseTurbine.name} · ${motor.shortLabel}`,
      capexPerKWUsd: Math.round(baseTurbine.capexPerKWUsd * motor.capexMultiplier),
      capexPerMWUsd: Math.round(baseTurbine.capexPerMWUsd * motor.capexMultiplier),
      cpEfficiencyFactor: Number(
        Math.min(1.12, Math.max(0.6, baseTurbine.cpEfficiencyFactor * motor.efficiencyMultiplier)).toFixed(3)
      ),
    };
  }

  const ratedPowerKW = Math.max(5, Math.min(15_000, Math.round(customConfig.ratedPowerKW || 1000)));
  const ratedPowerMW = Number((ratedPowerKW / 1000).toFixed(3));
  const rotorDiameterM = Math.max(4, Math.min(240, Math.round(customConfig.rotorDiameterM || 77)));
  const cutInMs = Math.max(1.0, Math.min(6.0, Number(customConfig.cutInMs) || 2.5));
  const ratedMs = Math.max(cutInMs + 3.0, Math.min(18.0, Number(customConfig.ratedMs) || 10.5));
  const cutOutMs = Math.max(ratedMs + 4.0, Math.min(35.0, Number(customConfig.cutOutMs) || 25.0));
  const baseCapexKW = Math.max(
    400,
    Math.min(12_000, Math.round(customConfig.capexPerKWUsd || (ratedPowerKW < 100 ? 4200 : 1150)))
  );
  const effectiveCapexKW = Math.round(baseCapexKW * motor.capexMultiplier);
  const safeHub = clampHubHeightM(hubHeightM);
  const lowHub = Math.max(10, Math.round(safeHub * 0.8));
  const highHub = Math.min(220, Math.round(safeHub * 1.2));
  const hubHeightsM = Array.from(new Set([lowHub, safeHub, highHub])).sort((a, b) => a - b);

  const powerBadge =
    ratedPowerKW >= 1000
      ? `${(ratedPowerKW / 1000).toFixed(ratedPowerKW % 1000 === 0 ? 1 : 2)} MW`
      : `${ratedPowerKW} kW`;

  const displayName =
    customConfig.name.trim().slice(0, 80) || `Özel Türbin (${powerBadge})`;

  return {
    id: 'custom-turbine',
    name: `${displayName} · ${motor.shortLabel}`,
    ratedPowerKW,
    ratedPowerMW,
    powerBadge,
    iecClass: `Custom · ${motor.shortLabel}`,
    rotorDiameterM,
    hubHeightsM,
    defaultHubHeightM: safeHub,
    capexPerKWUsd: effectiveCapexKW,
    capexPerMWUsd: effectiveCapexKW * 1000,
    category: ratedPowerKW < 100 ? 'mikro_hawt' : ratedPowerKW <= 600 ? 'kirsal_ipard' : 'ticari_sanayi',
    cutInMs,
    ratedMs,
    cutOutMs,
    cpEfficiencyFactor: Number(Math.min(1.12, Math.max(0.65, 1.0 * motor.efficiencyMultiplier)).toFixed(3)),
    noteTr: motor.noteTr,
    noteEn: motor.noteEn,
  };
}
