import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NET_SYSTEM_EFFICIENCY,
  buildCalibratedEra5Data,
  calculatePaybackModel,
  calculateWindFeasibility,
  clampManualIncentivePct,
  computeEngineeringAnalysis,
  computeFinancialSensitivityMatrix,
  computeMultiTurbineWakeInfo,
  convertUsdToCurrency,
  estimateWindSpeedFromCoords,
  evaluateGridProximityAndSiting,
  evaluateTurbinePowerAtDensityKW,
  evaluateTurbinePowerKW,
  formatCurrencyAmount,
  formatPaybackStatus,
  gammaFunction,
  solveIrrBisection,
  validateCoordinates,
  weibullBinProbabilityPct,
} from './windPhysics';
import {
  ANALYSIS_QUICK_PRESETS,
  DEFAULT_TURBINE_ID,
  FX_RATES_FROM_USD,
  SUBSCRIBER_PROFILES,
  TURBINE_CATALOG,
  resolveTurbineCatalogItem,
} from './analysisConfig';

test('estimateWindSpeedFromCoords returns anchor speed at Cesme', () => {
  const res = estimateWindSpeedFromCoords(38.304, 26.372);
  assert.equal(res.windSpeed80m, 8.4);
  assert.equal(res.elevationM, 115);
});

test('higher hub height increases wind speed and annual energy production', () => {
  const lowHub = calculateWindFeasibility({
    lat: 38.304,
    lng: 26.372,
    turbinePowerMW: 3.6,
    turbineCount: 1,
    hubHeightM: 80,
    terrain: 'coastal',
    tariffUsdPerKwh: 0.082,
  });

  const highHub = calculateWindFeasibility({
    lat: 38.304,
    lng: 26.372,
    turbinePowerMW: 3.6,
    turbineCount: 1,
    hubHeightM: 120,
    terrain: 'coastal',
    tariffUsdPerKwh: 0.082,
  });

  assert.ok(highHub.windSpeedHubMs > lowHub.windSpeedHubMs);
  assert.ok(highHub.annualEnergyMWh > lowHub.annualEnergyMWh);
  assert.ok(lowHub.paybackYears !== null && highHub.paybackYears !== null);
  assert.ok(highHub.paybackYears < lowHub.paybackYears);
});

test('monthly distribution sums closely to annual energy MWh', () => {
  const result = calculateWindFeasibility({
    lat: 40.352,
    lng: 27.971,
    turbinePowerMW: 3.6,
    turbineCount: 2,
    hubHeightM: 100,
    terrain: 'coastal',
    tariffUsdPerKwh: 0.085,
  });

  assert.equal(result.monthlyDistributionMWh.length, 12);
  const sum = result.monthlyDistributionMWh.reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(sum - result.annualEnergyMWh) <= 12);
});

test('currency conversion matches FX rates and formats compactly', () => {
  assert.equal(convertUsdToCurrency(100, 'USD'), 100);
  assert.equal(convertUsdToCurrency(100, 'EUR'), 100 * FX_RATES_FROM_USD.EUR);
  assert.equal(convertUsdToCurrency(100, 'TRY'), 100 * FX_RATES_FROM_USD.TRY);

  const formattedTry = formatCurrencyAmount(1_000_000, 'TRY', true);
  assert.ok(formattedTry.startsWith('₺'));
  const formattedEur = formatCurrencyAmount(1_000_000, 'EUR', true);
  assert.ok(formattedEur.startsWith('€'));
});

test('validateCoordinates rejects empty or out-of-range inputs', () => {
  assert.deepEqual(validateCoordinates('', '27.5'), { valid: false, reason: 'empty' });
  assert.deepEqual(validateCoordinates('95', '27.5'), { valid: false, reason: 'range' });
  assert.deepEqual(validateCoordinates('38.30', '26.37'), { valid: true, lat: 38.3, lng: 26.37 });
});

test('turbine power curve respects cut-in, rated, and cut-out wind speeds', () => {
  const ewt = TURBINE_CATALOG.find((t) => t.id === DEFAULT_TURBINE_ID)!;
  assert.equal(evaluateTurbinePowerKW(ewt, 2.0), 0);
  assert.ok(evaluateTurbinePowerKW(ewt, 6.5) > 200);
  assert.equal(evaluateTurbinePowerKW(ewt, 14.0), 1000);
  assert.equal(evaluateTurbinePowerKW(ewt, 26.0), 0);
});

test('engineering loss chain equals 90.8% net system efficiency', () => {
  assert.equal(Number((NET_SYSTEM_EFFICIENCY * 100).toFixed(1)), 90.8);
});

test('Karabuk Ovacik engineering analysis computes hub comparison, 2x limit, and hybrid matrix', () => {
  const ovacik = ANALYSIS_QUICK_PRESETS[0];
  const ewt = TURBINE_CATALOG.find((t) => t.id === DEFAULT_TURBINE_ID)!;
  const era5 = buildCalibratedEra5Data(ovacik.lat, ovacik.lng, ovacik);

  const res = computeEngineeringAnalysis({
    lat: ovacik.lat,
    lng: ovacik.lng,
    era5,
    turbine: ewt,
    turbineCount: 1,
    hubHeightM: 100,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 3200,
    zeroExportBessMode: false,
    matchedPreset: ovacik,
  });

  assert.equal(res.netSystemEfficiencyPct, 90.8);
  assert.equal(res.hubComparison.length, ewt.hubHeightsM.length);
  assert.ok(
    res.hubComparison[res.hubComparison.length - 1].netAepMWh > res.hubComparison[0].netAepMWh
  );
  assert.equal(res.twoXLimitMWh, 6400);
  assert.equal(res.withinTwoXLimit, true);
  assert.equal(res.hybridMatrix.length, 4);
  assert.equal(res.monthlyNetMWh.length, 12);
  assert.equal(res.hourlyResKW.length, 24);
  assert.equal(res.windRose16.length, 16);
  assert.ok(res.netAepMWh > 1800 && res.netAepMWh < 4500);
});

test('incentives are never applied automatically and strictly follow manual percentage input (0-100%)', () => {
  const ovacik = ANALYSIS_QUICK_PRESETS[0];
  const ewt = TURBINE_CATALOG.find((t) => t.id === DEFAULT_TURBINE_ID)!;
  const era5 = buildCalibratedEra5Data(ovacik.lat, ovacik.lng, ovacik);

  // Even for <= 1 MW agricultural/rural profile, default incentive must be 0% (no automatic IPARD grant)
  const noIncentive = computeEngineeringAnalysis({
    lat: ovacik.lat,
    lng: ovacik.lng,
    era5,
    turbine: ewt,
    turbineCount: 1,
    hubHeightM: 100,
    subscriberProfileId: 'agri_ipard',
    annualConsumptionMWh: 2000,
    zeroExportBessMode: false,
    matchedPreset: ovacik,
  });

  assert.equal(noIncentive.manualIncentivePct, 0);
  assert.equal(noIncentive.ipardEligible, false);
  assert.equal(noIncentive.ipardEstimatedGrantUsd, 0);
  assert.equal(noIncentive.effectiveCapexAfterIncentiveUsd, noIncentive.totalCapexUsd);
  assert.equal(noIncentive.paybackAfterIncentiveYears, noIncentive.paybackYears);

  // Manual 25% incentive applies exactly 25% reduction to totalCapexUsd
  const with25Pct = computeEngineeringAnalysis({
    lat: ovacik.lat,
    lng: ovacik.lng,
    era5,
    turbine: ewt,
    turbineCount: 1,
    hubHeightM: 100,
    subscriberProfileId: 'agri_ipard',
    annualConsumptionMWh: 2000,
    zeroExportBessMode: false,
    manualIncentivePct: 25,
    matchedPreset: ovacik,
  });

  assert.equal(with25Pct.manualIncentivePct, 25);
  assert.equal(with25Pct.ipardEstimatedGrantUsd, Math.round(with25Pct.totalCapexUsd * 0.25));
  assert.equal(
    with25Pct.effectiveCapexAfterIncentiveUsd,
    with25Pct.totalCapexUsd - with25Pct.ipardEstimatedGrantUsd
  );
  assert.ok(
    with25Pct.paybackAfterIncentiveYears !== null &&
      with25Pct.paybackYears !== null &&
      with25Pct.paybackAfterIncentiveYears < with25Pct.paybackYears
  );

  // Out-of-bounds values clamp cleanly to 0..100
  assert.equal(clampManualIncentivePct(-15), 0);
  assert.equal(clampManualIncentivePct(145), 100);
  assert.equal(clampManualIncentivePct(Number.NaN), 0);
});

test('real turbine catalog has verified models and resolves legacy IDs', () => {
  assert.ok(TURBINE_CATALOG.length >= 10);
  for (const t of TURBINE_CATALOG) {
    assert.ok(!t.name.toLowerCase().includes('generic'), `Unexpected generic turbine: ${t.name}`);
    assert.ok(!t.name.toLowerCase().includes('senvion'), `Unexpected legacy Senvion turbine: ${t.name}`);
    assert.ok(t.ratedPowerKW > 0 && t.rotorDiameterM > 0);
  }
  assert.equal(resolveTurbineCatalogItem('senvion-1mw')?.id, 'ewt-dw61-1000');
  assert.equal(resolveTurbineCatalogItem('nordex-3600')?.id, 'nordex-n131-3600');
});

test('multi-turbine wake model scales wake losses for arrays while preserving single-turbine 2% baseline', () => {
  const single = computeMultiTurbineWakeInfo(1, 131, 'NNE');
  const array4 = computeMultiTurbineWakeInfo(4, 131, 'NNE');
  assert.equal(single.wakeLossPct, -2.0);
  assert.ok(array4.wakeLossPct < single.wakeLossPct);
  assert.ok(array4.recommendedAreaHa > single.recommendedAreaHa);
});

test('TEİAŞ Haversine siting screening finds nearby Turkish substation and flags aviation height', () => {
  const siting = evaluateGridProximityAndSiting({
    lat: 38.304,
    lng: 26.372,
    elevationM: 115,
    tipHeightM: 166,
    windSpeedHubMs: 8.4,
    substation: {
      name: 'Alaçatı TM',
      remainingMWe: 24,
      voltageKv: '154/34.5 kV',
      status: 'available',
      noteTr: '',
      noteEn: '',
    },
  });
  assert.ok(siting.directDistanceKm < 80);
  const aviationCheck = siting.constraints.find((c) => c.id === 'aviation');
  assert.ok(aviationCheck && aviationCheck.severity === 'action_required');
});

test('financial sensitivity matrix improves payback under upside wind and tariff scenarios', () => {
  const matrix = computeFinancialSensitivityMatrix(
    {
      annualGrossSavingsUsd: 400_000,
      annualOpexUsd: 35_000,
      effectiveCapexAfterIncentiveUsd: 1_800_000,
      totalCapexUsd: 1_800_000,
    },
    0
  );
  const flatCells = matrix.cells.flat();
  assert.equal(flatCells.length, 9);
  const downside = flatCells.find((c) => c.windDeltaPct === -10 && c.tariffDeltaPct === -20)!;
  const upside = flatCells.find((c) => c.windDeltaPct === 10 && c.tariffDeltaPct === 20)!;
  assert.ok(upside.annualNetCashflowUsd > downside.annualNetCashflowUsd);
  assert.ok(
    upside.paybackYears !== null &&
      downside.paybackYears !== null &&
      upside.paybackYears < downside.paybackYears
  );
});

test('formatPaybackStatus returns clear non-viable explanation instead of blank dash', () => {
  const nonViableTr = formatPaybackStatus(null, 'tr');
  assert.equal(nonViableTr.text, 'Amorti Etmez');
  assert.equal(nonViableTr.isViable, false);
  assert.ok(nonViableTr.reason && nonViableTr.reason.includes('OPEX'));

  const nonViableEn = formatPaybackStatus(null, 'en');
  assert.equal(nonViableEn.text, 'Not Viable');
  assert.equal(nonViableEn.isViable, false);
  assert.ok(nonViableEn.reason && nonViableEn.reason.includes('OPEX'));

  const tooLongTr = formatPaybackStatus(42.5, 'tr');
  assert.equal(tooLongTr.text, '>30 yıl');
  assert.equal(tooLongTr.isViable, false);
  assert.ok(tooLongTr.reason);

  const viableTr = formatPaybackStatus(6.4, 'tr');
  assert.equal(viableTr.text, '6.4 yıl');
  assert.equal(viableTr.isViable, true);
  assert.equal(viableTr.reason, null);

  const viableEn = formatPaybackStatus(6.4, 'en');
  assert.equal(viableEn.text, '6.4 yrs');
  assert.equal(viableEn.isViable, true);
});

test('calculatePaybackModel break-even year matches exact zero-crossing of 20-year cumulative cashflow', () => {
  const model = calculatePaybackModel({
    grossCapexUsd: 4_500_000,
    year1GrossRevenueUsd: 950_000,
    year1OpexUsd: 115_000,
    incentivePct: 0,
  });

  assert.ok(model.paybackYears !== null && model.paybackYears > 4 && model.paybackYears < 8);
  assert.equal(model.cashflow20Yr.length, 20);

  // Verify the reported fractional payback year brackets the exact zero crossing of cashflow20Yr
  const floorYr = Math.floor(model.paybackYears);
  const ceilYr = Math.ceil(model.paybackYears);
  if (floorYr >= 1) {
    assert.ok(
      model.cashflow20Yr[floorYr - 1].cumulativeUsd < 0,
      `Expected year ${floorYr} cumulative cashflow to be negative before payback (${model.paybackYears})`
    );
  }
  assert.ok(
    model.cashflow20Yr[ceilYr - 1].cumulativeUsd >= 0,
    `Expected year ${ceilYr} cumulative cashflow to be non-negative at ceil(payback) (${model.paybackYears})`
  );

  // Because revenue degrades (-0.5%/yr) and OPEX escalates (+1%/yr), realistic payback must be longer than naive CAPEX / Year1_Net
  const naiveSimplePayback = 4_500_000 / (950_000 - 115_000);
  assert.ok(
    model.paybackYears > naiveSimplePayback,
    `Expected realistic payback (${model.paybackYears}) > naive (${naiveSimplePayback.toFixed(2)})`
  );
});

test('calculatePaybackModel computes accurate bisection IRR where NPV(IRR) ≈ 0', () => {
  const model = calculatePaybackModel({
    grossCapexUsd: 3_000_000,
    year1GrossRevenueUsd: 680_000,
    year1OpexUsd: 90_000,
    incentivePct: 0,
  });

  assert.ok(model.irrPct > 10 && model.irrPct < 25, `Expected realistic IRR, got ${model.irrPct}%`);

  // Verify NPV evaluated at solved IRR is near zero (within 1.5% of CAPEX given 0.1% rounding of irrPct)
  const r = model.irrPct / 100;
  let npvAtIrr = -model.effectiveCapexUsd;
  for (const row of model.cashflow20Yr) {
    npvAtIrr += row.annualUsd / Math.pow(1 + r, row.year);
  }
  assert.ok(
    Math.abs(npvAtIrr) < model.effectiveCapexUsd * 0.015,
    `Expected NPV(IRR) ≈ 0, got ${npvAtIrr.toFixed(0)} USD`
  );

  // Also test solveIrrBisection directly on a known constant annuity
  const directIrr = solveIrrBisection(1000, Array(20).fill(200));
  assert.ok(Math.abs(directIrr - 19.4) < 0.3, `Expected ~19.4%, got ${directIrr}%`);
});

test('calculatePaybackModel handles non-viable, slow (>30yr), and manual incentive (25%/50%/100%) cases', () => {
  // 1) OPEX exceeds revenue -> non-viable (null payback, 0% IRR, negative NPV)
  const nonViable = calculatePaybackModel({
    grossCapexUsd: 1_220_000,
    year1GrossRevenueUsd: 28_000,
    year1OpexUsd: 34_000,
    incentivePct: 0,
  });
  assert.equal(nonViable.paybackYears, null);
  assert.equal(nonViable.irrPct, 0);
  assert.ok(nonViable.npvUsd < -1_220_000);
  assert.equal(formatPaybackStatus(nonViable.paybackYears, 'tr').text, 'Amorti Etmez');

  // 2) Tiny positive Year-1 margin that fails to recover CAPEX within 30 years
  const slowSite = calculatePaybackModel({
    grossCapexUsd: 2_000_000,
    year1GrossRevenueUsd: 80_000,
    year1OpexUsd: 35_000,
    incentivePct: 0,
  });
  assert.ok(
    slowSite.paybackYears === null || slowSite.paybackYears > 30,
    `Expected non-viable or >30 yrs, got ${slowSite.paybackYears}`
  );
  assert.equal(formatPaybackStatus(slowSite.paybackYears, 'tr').isViable, false);

  // 3) Increasing manual incentives (0% -> 25% -> 50% -> 100%) strictly improves payback, NPV, and IRR
  const base = calculatePaybackModel({
    grossCapexUsd: 2_000_000,
    year1GrossRevenueUsd: 380_000,
    year1OpexUsd: 50_000,
    incentivePct: 0,
  });
  const inc25 = calculatePaybackModel({
    grossCapexUsd: 2_000_000,
    year1GrossRevenueUsd: 380_000,
    year1OpexUsd: 50_000,
    incentivePct: 25,
  });
  const inc50 = calculatePaybackModel({
    grossCapexUsd: 2_000_000,
    year1GrossRevenueUsd: 380_000,
    year1OpexUsd: 50_000,
    incentivePct: 50,
  });
  const inc100 = calculatePaybackModel({
    grossCapexUsd: 2_000_000,
    year1GrossRevenueUsd: 380_000,
    year1OpexUsd: 50_000,
    incentivePct: 100,
  });

  assert.equal(inc25.grantUsd, 500_000);
  assert.equal(inc25.effectiveCapexUsd, 1_500_000);
  assert.ok(base.paybackYears !== null && inc25.paybackYears !== null && inc50.paybackYears !== null);
  assert.ok(inc50.paybackYears < inc25.paybackYears && inc25.paybackYears < base.paybackYears);
  assert.ok(inc50.npvUsd > inc25.npvUsd && inc25.npvUsd > base.npvUsd);
  assert.ok(inc50.irrPct > inc25.irrPct && inc25.irrPct > base.irrPct);
  assert.equal(inc100.effectiveCapexUsd, 0);
  assert.equal(inc100.paybackYears, 0);
  assert.equal(inc100.irrPct, 100);
  assert.equal(formatPaybackStatus(inc100.paybackYears, 'tr').isViable, true);
  assert.equal(formatPaybackStatus(inc100.paybackYears, 'tr').text, '0.0 yıl');
});

test('gammaFunction and weibullBinProbabilityPct satisfy exact analytical identities', () => {
  assert.ok(Math.abs(gammaFunction(1) - 1) < 1e-10);
  assert.ok(Math.abs(gammaFunction(2) - 1) < 1e-10);
  assert.ok(Math.abs(gammaFunction(3) - 2) < 1e-10);
  assert.ok(Math.abs(gammaFunction(4) - 6) < 1e-10);
  assert.ok(Math.abs(gammaFunction(0.5) - Math.sqrt(Math.PI)) < 1e-9);
  assert.ok(Math.abs(gammaFunction(1.5) - 0.5 * Math.sqrt(Math.PI)) < 1e-9);

  // Sum of Weibull interval probabilities over [0,1), [1,2), ..., [17,∞) must equal 100%
  const totalPct = Array.from({ length: 18 }, (_, i) =>
    weibullBinProbabilityPct(i, i === 17 ? null : i + 1, 1.95, 7.8)
  ).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(totalPct - 100) < 1e-9, `Expected 100%, got ${totalPct}`);
});

test('evaluateTurbinePowerKW obeys Betz limit across all catalog turbines and responds to rotor diameter & air density', () => {
  const BETZ_LIMIT = 16 / 27; // 0.59259...
  for (const turbine of TURBINE_CATALOG) {
    const area = (Math.PI * turbine.rotorDiameterM * turbine.rotorDiameterM) / 4;
    for (let v = turbine.cutInMs; v <= turbine.cutOutMs; v += 0.5) {
      const pElecW = evaluateTurbinePowerKW(turbine, v) * 1000;
      const pWindW = 0.5 * 1.225 * area * Math.pow(v, 3);
      const cp = pWindW > 0 ? pElecW / pWindW : 0;
      assert.ok(
        cp < BETZ_LIMIT,
        `Betz violation on ${turbine.id} at ${v} m/s: Cp=${cp.toFixed(3)}`
      );
    }
  }

  // Larger rotor diameter at identical rated kW must generate higher partial-load output
  const baseTurbine = TURBINE_CATALOG.find((t) => t.id === DEFAULT_TURBINE_ID)!;
  const largerRotor = { ...baseTurbine, rotorDiameterM: 76 };
  assert.ok(
    evaluateTurbinePowerKW(largerRotor, 6.5) > evaluateTurbinePowerKW(baseTurbine, 6.5),
    'Expected larger rotor diameter to yield more power at partial-load wind speed'
  );

  // Higher air density yields higher partial-load power without premature storm cut-out
  const pThinAir = evaluateTurbinePowerAtDensityKW(baseTurbine, 7.0, 1.05);
  const pDenseAir = evaluateTurbinePowerAtDensityKW(baseTurbine, 7.0, 1.26);
  assert.ok(pDenseAir > pThinAir);
  assert.equal(evaluateTurbinePowerAtDensityKW(baseTurbine, 24.9, 1.27), baseTurbine.ratedPowerKW);
});

test('computeEngineeringAnalysis supports >20 turbines, exact monthly sum, month-hour weighting, EPDK 2x/zero-export caps, and 100% grant matrix', () => {
  const ovacik = ANALYSIS_QUICK_PRESETS[0];
  const ewt = TURBINE_CATALOG.find((t) => t.id === DEFAULT_TURBINE_ID)!;
  const era5 = buildCalibratedEra5Data(ovacik.lat, ovacik.lng, ovacik);

  // 1) 50 turbines scales installedCapacityMW to 50 MW (not clamped at 20)
  const fleet50 = computeEngineeringAnalysis({
    lat: ovacik.lat,
    lng: ovacik.lng,
    era5,
    turbine: ewt,
    turbineCount: 50,
    hubHeightM: 100,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 150_000,
    zeroExportBessMode: false,
  });
  assert.equal(fleet50.installedCapacityMW, 50);
  assert.equal(
    fleet50.monthlyNetMWh.reduce((a, b) => a + b, 0),
    Math.round(fleet50.netAepMWh)
  );

  // 2) Uniform monthly wind speed gives 31-day January (744h) > 28-day February (672h)
  const uniformEra5 = {
    ...era5,
    monthlyWind100m: Array(12).fill(7.5),
  };
  const uniformRes = computeEngineeringAnalysis({
    lat: ovacik.lat,
    lng: ovacik.lng,
    era5: uniformEra5,
    turbine: ewt,
    turbineCount: 1,
    hubHeightM: 100,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 4000,
    zeroExportBessMode: false,
  });
  assert.ok(
    uniformRes.monthlyNetMWh[0] > uniformRes.monthlyNetMWh[1],
    `Expected Jan (${uniformRes.monthlyNetMWh[0]}) > Feb (${uniformRes.monthlyNetMWh[1]})`
  );

  // 3) EPDK 5.1.ç Zero-Export mode never earns more than 100% of facility annual electricity bill
  const oversizedZeroExport = computeEngineeringAnalysis({
    lat: ovacik.lat,
    lng: ovacik.lng,
    era5,
    turbine: ewt,
    turbineCount: 5,
    hubHeightM: 100,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 500,
    zeroExportBessMode: true,
  });
  const profileTariff = SUBSCRIBER_PROFILES.find((p) => p.id === 'industry_3shift')!.tariffUsdPerKwh;
  const maxAnnualBillUsd = Math.round(500 * 1000 * profileTariff);
  assert.ok(
    oversizedZeroExport.annualGrossSavingsUsd <= maxAnnualBillUsd,
    `Zero-export savings (${oversizedZeroExport.annualGrossSavingsUsd}) cannot exceed annual bill (${maxAnnualBillUsd})`
  );

  // 4) Micro-rotor recommendedAreaHa is strictly monotonic as turbineCount increases 1 -> 2
  const micro1 = computeMultiTurbineWakeInfo(1, 7, 'NW');
  const micro2 = computeMultiTurbineWakeInfo(2, 7, 'NW');
  assert.ok(micro2.recommendedAreaHa > micro1.recommendedAreaHa);

  // 5) Sensitivity matrix respects 100% grant (effectiveCapexAfterIncentiveUsd === 0)
  const matrix100 = computeFinancialSensitivityMatrix(
    {
      annualGrossSavingsUsd: 250_000,
      annualOpexUsd: 30_000,
      effectiveCapexAfterIncentiveUsd: 0,
      totalCapexUsd: 1_200_000,
    },
    0
  );
  const centerCell = matrix100.cells[1][1];
  assert.equal(centerCell.paybackYears, 0);
  assert.equal(centerCell.irrPct, 100);
});




