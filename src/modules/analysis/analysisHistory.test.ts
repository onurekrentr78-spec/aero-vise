import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeComparisonWinners,
  createSavedAnalysisRecord,
  parseSavedAnalysesJson,
  pickDefaultComparisonIds,
  prependSavedAnalysis,
  removeSavedAnalysis,
  toggleComparisonSelection,
} from './analysisHistory';
import { TURBINE_CATALOG } from './analysisConfig';
import { buildCalibratedEra5Data, computeEngineeringAnalysis } from './windPhysics';

function makeRecord(opts: {
  title: string;
  lat: number;
  lng: number;
  hubHeightM: number;
  turbineIndex?: number;
  nowMs: number;
}) {
  const turbine = TURBINE_CATALOG[opts.turbineIndex ?? 3];
  const era5 = buildCalibratedEra5Data(opts.lat, opts.lng, null);
  const result = computeEngineeringAnalysis({
    lat: opts.lat,
    lng: opts.lng,
    era5,
    turbine,
    turbineCount: 1,
    hubHeightM: opts.hubHeightM,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 3200,
    zeroExportBessMode: false,
    matchedPreset: null,
  });
  return createSavedAnalysisRecord({
    siteTitle: opts.title,
    lat: opts.lat,
    lng: opts.lng,
    turbineId: turbine.id,
    turbineName: turbine.name,
    turbineCount: 1,
    hubHeightM: opts.hubHeightM,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 3200,
    zeroExportBessMode: false,
    era5Source: era5.source,
    result,
    now: new Date(opts.nowMs),
  });
}

test('prependSavedAnalysis orders newest first and caps history length', () => {
  const r1 = makeRecord({ title: 'Site A', lat: 38.3, lng: 26.37, hubHeightM: 100, nowMs: 1_000_000 });
  const r2 = makeRecord({ title: 'Site B', lat: 39.45, lng: 31.53, hubHeightM: 100, nowMs: 2_000_000 });
  const r3 = makeRecord({ title: 'Site C', lat: 40.35, lng: 27.97, hubHeightM: 100, nowMs: 3_000_000 });

  let list = prependSavedAnalysis([], r1, 2);
  list = prependSavedAnalysis(list, r2, 2);
  list = prependSavedAnalysis(list, r3, 2);

  assert.equal(list.length, 2);
  assert.equal(list[0].siteTitle, 'Site C');
  assert.equal(list[1].siteTitle, 'Site B');
});

test('parseSavedAnalysesJson safely handles corrupt JSON and valid arrays', () => {
  assert.deepEqual(parseSavedAnalysesJson('not-json'), []);
  assert.deepEqual(parseSavedAnalysesJson(null), []);

  const rec = makeRecord({ title: 'Cesme', lat: 38.304, lng: 26.372, hubHeightM: 100, nowMs: 5_000_000 });
  const parsed = parseSavedAnalysesJson(JSON.stringify([rec, { broken: true }]));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].siteTitle, 'Cesme');
});

test('toggleComparisonSelection enforces max item limit and removal', () => {
  let sel = toggleComparisonSelection([], 'a', 3);
  sel = toggleComparisonSelection(sel, 'b', 3);
  sel = toggleComparisonSelection(sel, 'c', 3);
  assert.deepEqual(sel, ['a', 'b', 'c']);

  // Adding a 4th replaces the last slot cleanly
  sel = toggleComparisonSelection(sel, 'd', 3);
  assert.deepEqual(sel, ['a', 'b', 'd']);

  // Toggling an existing ID removes it
  sel = toggleComparisonSelection(sel, 'b', 3);
  assert.deepEqual(sel, ['a', 'd']);
});

test('computeComparisonWinners identifies stronger coastal wind site over inland site', () => {
  const coastal = makeRecord({
    title: 'Cesme Coast',
    lat: 38.304,
    lng: 26.372,
    hubHeightM: 100,
    nowMs: 10_000_000,
  });
  const inland = makeRecord({
    title: 'Inland Plain',
    lat: 39.238,
    lng: 37.386,
    hubHeightM: 80,
    nowMs: 11_000_000,
  });

  const winners = computeComparisonWinners([inland, coastal]);
  assert.equal(winners.bestWindId, coastal.id);
  assert.equal(winners.bestAepId, coastal.id);
  assert.equal(winners.bestCfId, coastal.id);
  assert.equal(winners.bestNpvId, coastal.id);
  assert.equal(winners.bestPaybackId, coastal.id);

  // Removing coastal leaves 1 item -> winners are null
  const remaining = removeSavedAnalysis([inland, coastal], coastal.id);
  assert.equal(remaining.length, 1);
  assert.equal(computeComparisonWinners(remaining).bestAepId, null);

  // pickDefaultComparisonIds prioritizes activeId
  assert.deepEqual(pickDefaultComparisonIds([inland, coastal], coastal.id, 2), [
    coastal.id,
    inland.id,
  ]);
});

test('computeComparisonWinners excludes non-viable >30yr paybacks and uses post-incentive effective payback', () => {
  const r1 = makeRecord({ title: 'Slow A', lat: 39.0, lng: 33.0, hubHeightM: 60, nowMs: 20_000_000 });
  const r2 = makeRecord({ title: 'Slow B', lat: 39.1, lng: 33.1, hubHeightM: 60, nowMs: 21_000_000 });

  const nonViableA = {
    ...r1,
    result: { ...r1.result, paybackYears: 31, paybackAfterIncentiveYears: 31 },
  };
  const nonViableB = {
    ...r2,
    result: { ...r2.result, paybackYears: null, paybackAfterIncentiveYears: null },
  };
  assert.equal(computeComparisonWinners([nonViableA, nonViableB]).bestPaybackId, null);

  const grantedSite = {
    ...r1,
    manualIncentivePct: 50,
    result: {
      ...r1.result,
      manualIncentivePct: 50,
      paybackYears: 9.5,
      paybackAfterIncentiveYears: 4.8,
    },
  };
  const ungrantedSite = {
    ...r2,
    manualIncentivePct: 0,
    result: {
      ...r2.result,
      manualIncentivePct: 0,
      paybackYears: 7.2,
      paybackAfterIncentiveYears: 7.2,
    },
  };
  assert.equal(computeComparisonWinners([ungrantedSite, grantedSite]).bestPaybackId, grantedSite.id);
});
