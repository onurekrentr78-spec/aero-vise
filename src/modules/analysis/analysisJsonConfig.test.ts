import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSettingsFilename,
  parseAnalysisSettingsJson,
  serializeAnalysisSettingsJson,
} from './analysisJsonConfig';

test('serializeAnalysisSettingsJson and parseAnalysisSettingsJson round-trip cleanly', () => {
  const raw = serializeAnalysisSettingsJson(
    {
      siteTitle: 'İzmir Alaçatı Test Parseli',
      lat: 38.282,
      lng: 26.377,
      turbineId: 'nordex-n131-3600',
      turbineCount: 2,
      hubHeightM: 114,
      subscriberProfileId: 'industry_2shift',
      annualConsumptionMWh: 8500,
      zeroExportBessMode: true,
      viewMode: 'lite',
    },
    new Date('2026-12-12T10:00:00.000Z')
  );

  const parsed = parseAnalysisSettingsJson(raw);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.settings.siteTitle, 'İzmir Alaçatı Test Parseli');
    assert.equal(parsed.settings.lat, 38.282);
    assert.equal(parsed.settings.lng, 26.377);
    assert.equal(parsed.settings.turbineId, 'nordex-n131-3600');
    assert.equal(parsed.settings.turbineCount, 2);
    assert.equal(parsed.settings.hubHeightM, 114);
    assert.equal(parsed.settings.subscriberProfileId, 'industry_2shift');
    assert.equal(parsed.settings.annualConsumptionMWh, 8500);
    assert.equal(parsed.settings.zeroExportBessMode, true);
    assert.equal(parsed.settings.viewMode, 'lite');
  }
});

test('parseAnalysisSettingsJson supports flat JSON objects with sensible defaults', () => {
  const parsed = parseAnalysisSettingsJson(
    JSON.stringify({
      lat: 40.352,
      lng: 27.971,
      turbineId: 'enercon-e82-e2',
    })
  );
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.settings.turbineCount, 1);
    assert.equal(parsed.settings.hubHeightM, 98);
    assert.equal(parsed.settings.annualConsumptionMWh, 3200);
  }
});

test('parseAnalysisSettingsJson migrates legacy senvion-1mw ID cleanly to ewt-dw61-1000', () => {
  const legacyParsed = parseAnalysisSettingsJson(
    JSON.stringify({ lat: 39.5, lng: 31.5, turbineId: 'senvion-1mw' })
  );
  assert.equal(legacyParsed.ok, true);
  if (legacyParsed.ok) {
    assert.equal(legacyParsed.settings.turbineId, 'ewt-dw61-1000');
  }
});

test('parseAnalysisSettingsJson rejects invalid JSON, out-of-range coords, and unknown turbine', () => {
  assert.deepEqual(parseAnalysisSettingsJson('{broken'), {
    ok: false,
    errorCode: 'invalid_json',
  });
  assert.deepEqual(parseAnalysisSettingsJson(JSON.stringify({ lat: 99, lng: 28 })), {
    ok: false,
    errorCode: 'invalid_coords',
  });
  assert.deepEqual(
    parseAnalysisSettingsJson(
      JSON.stringify({ lat: 39.5, lng: 31.5, turbineId: 'unknown-turbine' })
    ),
    {
      ok: false,
      errorCode: 'invalid_turbine',
    }
  );
  assert.deepEqual(
    parseAnalysisSettingsJson(
      JSON.stringify({ lat: 39.5, lng: 31.5, turbineId: 'senvion-1mw', turbineCount: 150 })
    ),
    {
      ok: false,
      errorCode: 'invalid_values',
    }
  );

  const customParsed = parseAnalysisSettingsJson(
    JSON.stringify({
      lat: 39.5,
      lng: 31.5,
      turbineId: 'custom-turbine',
      turbineCount: 14,
      hubHeightM: 123,
      customTurbine: {
        enabled: true,
        name: 'Custom PMSG 2.5 MW',
        ratedPowerKW: 2500,
        rotorDiameterM: 112,
        motorTypeId: 'pmsg_direct',
        cutInMs: 2.5,
        ratedMs: 11,
        cutOutMs: 25,
        capexPerKWUsd: 1200,
      },
    })
  );
  assert.equal(customParsed.ok, true);
  if (customParsed.ok) {
    assert.equal(customParsed.settings.turbineCount, 14);
    assert.equal(customParsed.settings.hubHeightM, 123);
    assert.equal(customParsed.settings.customTurbine?.motorTypeId, 'pmsg_direct');
  }
});

test('buildSettingsFilename creates a clean .json filename', () => {
  const name = buildSettingsFilename('Çeşme — Alaçatı', new Date('2026-12-12T10:00:00.000Z'));
  assert.equal(name, 'aerovise-ayarlar-cesme-alacati-2026-12-12.json');
});

test('parseAnalysisSettingsJson enforces monotonic cutIn < rated < cutOut spacing on custom turbines', () => {
  const parsed = parseAnalysisSettingsJson(
    JSON.stringify({
      lat: 39.5,
      lng: 31.5,
      turbineId: 'custom-turbine',
      customTurbine: {
        enabled: true,
        name: 'Inverted Speeds Test',
        cutInMs: 5.5,
        ratedMs: 5.0,
        cutOutMs: 12.0,
      },
    })
  );
  assert.equal(parsed.ok, true);
  if (parsed.ok && parsed.settings.customTurbine) {
    assert.equal(parsed.settings.customTurbine.cutInMs, 5.5);
    assert.ok(parsed.settings.customTurbine.ratedMs >= 8.5);
    assert.ok(parsed.settings.customTurbine.cutOutMs >= parsed.settings.customTurbine.ratedMs + 4);
  }
});
