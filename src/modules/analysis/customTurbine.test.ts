import test from 'node:test';
import assert from 'node:assert/strict';
import { TURBINE_CATALOG } from './analysisConfig';
import {
  clampHubHeightM,
  clampTurbineCount,
  DEFAULT_CUSTOM_TURBINE_CONFIG,
  resolveActiveTurbine,
} from './customTurbine';

test('clampTurbineCount and clampHubHeightM enforce realistic bounds', () => {
  assert.equal(clampTurbineCount(0), 1);
  assert.equal(clampTurbineCount(25), 25);
  assert.equal(clampTurbineCount(999), 100);
  assert.equal(clampHubHeightM(5), 10);
  assert.equal(clampHubHeightM(118.4), 118);
  assert.equal(clampHubHeightM(400), 220);
});

test('resolveActiveTurbine builds custom turbine with PMSG motor efficiency boost', () => {
  const base = TURBINE_CATALOG.find((t) => t.id === 'ewt-dw61-1000')!;
  const custom = resolveActiveTurbine(
    base,
    {
      ...DEFAULT_CUSTOM_TURBINE_CONFIG,
      enabled: true,
      name: 'Özel 2.5 MW',
      ratedPowerKW: 2500,
      rotorDiameterM: 116,
      motorTypeId: 'pmsg_direct',
      cutInMs: 2.5,
      ratedMs: 11.0,
      cutOutMs: 25.0,
      capexPerKWUsd: 1100,
    },
    118
  );

  assert.equal(custom.id, 'custom-turbine');
  assert.equal(custom.ratedPowerKW, 2500);
  assert.equal(custom.ratedPowerMW, 2.5);
  assert.equal(custom.rotorDiameterM, 116);
  assert.ok(custom.name.includes('PMSG'));
  assert.ok(custom.cpEfficiencyFactor > 1.0);
  assert.ok(custom.hubHeightsM.includes(118));
});

test('resolveActiveTurbine applies SCIG lower CAPEX & efficiency to standard catalog turbine', () => {
  const base = TURBINE_CATALOG.find((t) => t.id === 'ewt-dw61-1000')!;
  const adjusted = resolveActiveTurbine(
    base,
    {
      ...DEFAULT_CUSTOM_TURBINE_CONFIG,
      enabled: false,
      motorTypeId: 'scig_geared',
    },
    100
  );
  assert.ok(adjusted.capexPerKWUsd < base.capexPerKWUsd);
  assert.ok(adjusted.cpEfficiencyFactor < base.cpEfficiencyFactor);
});
