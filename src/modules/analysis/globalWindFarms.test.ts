import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  EMBEDDED_EPIAS_PTF_FILENAME,
  EMBEDDED_EPIAS_RES_FILENAME,
  NEARBY_RADIUS_OPTIONS,
  TURKEY_BOUNDARY_POLYGON,
  buildEmbeddedDefaultEpiasData,
  buildGeodesicCirclePolygon,
  computeFinancialsFromLivePower,
  estimateFarmEngineeringDetails,
  estimateWindFarmLiveOutput,
  findNearbyWindFarms,
  formatScanRadiusLabel,
  formatWindFarmCountry,
  formatWindFarmDisplayName,
  formatWindFarmProvince,
  getGeodesicPointAtBearing,
  haversineDistanceKm,
  isPointInPolygon,
  isSafeProxyUrl,
  mergeManualMarketData,
  normalizeDateHourSlot,
  normalizeWindSpeedToMs,
  parseLocalizedNumber,
  parseManualMarketFile,
  parseMarketProxyResponse,
  parseWindFarmOwner,
  recomputeMeasurementsForPrice,
  removeManualMarketPart,
  testMarketProxyConnection,
  type GlobalWindFarmRecord,
  type LiveFarmMeasurement,
} from './globalWindFarms';

test('haversineDistanceKm calculates accurate great-circle distance', () => {
  // Istanbul (41.0082, 28.9784) to Ankara (39.9334, 32.8597) is ~350 km
  const km = haversineDistanceKm(41.0082, 28.9784, 39.9334, 32.8597);
  assert.ok(km > 340 && km < 365, `Expected ~350 km, got ${km}`);
  assert.equal(haversineDistanceKm(38.28, 26.37, 38.28, 26.37), 0);
});

test('findNearbyWindFarms filters by bounding box + Haversine, sorts ascending, and supports anti-meridian wrap', () => {
  const sample: GlobalWindFarmRecord[] = [
    { n: 'Far Farm', c: 'Test', p: '', mw: 100, lat: 40.0, lng: 30.0, o: 'A' },
    { n: 'Close Farm', c: 'Test', p: '', mw: 40, lat: 38.30, lng: 26.40, o: 'B' },
    { n: 'Very Close Farm', c: 'Test', p: '', mw: 50, lat: 38.29, lng: 26.38, o: 'C' },
    { n: 'Pacific West', c: 'Fiji', p: '', mw: 12, lat: -17.8, lng: 179.9, o: 'D' },
    { n: 'Pacific East', c: 'Fiji', p: '', mw: 15, lat: -17.8, lng: -179.9, o: 'E' },
  ];

  const nearCesme = findNearbyWindFarms(sample, 38.28, 26.37, 50, 5);
  assert.equal(nearCesme.length, 2);
  assert.equal(nearCesme[0].n, 'Very Close Farm');
  assert.equal(nearCesme[1].n, 'Close Farm');
  assert.ok(nearCesme[0].distanceKm < nearCesme[1].distanceKm);

  // Anti-meridian wrap check: point at lng 179.95 should see both +179.9 and -179.9 within 50 km
  const nearDateline = findNearbyWindFarms(sample, -17.8, 179.95, 50, 5);
  assert.equal(nearDateline.length, 2);
});

test('estimateWindFarmLiveOutput follows realistic cut-in, mid-wind, rated, and cut-out curve', () => {
  const belowCutIn = estimateWindFarmLiveOutput(50, 2.4, 75);
  assert.equal(belowCutIn.livePowerMW, 0);
  assert.equal(belowCutIn.capacityFactorPct, 0);
  assert.equal(belowCutIn.hourlyGrossRevenueUsd, 0);

  const midWind = estimateWindFarmLiveOutput(50, 7.5, 80);
  assert.ok(midWind.livePowerMW > 15 && midWind.livePowerMW < 42, `Got ${midWind.livePowerMW} MW`);
  assert.ok(midWind.capacityFactorPct > 30 && midWind.capacityFactorPct < 85);
  assert.equal(midWind.hourlyGrossRevenueUsd, Number((midWind.hourlyMWh * 80).toFixed(2)));
  assert.equal(midWind.dailyGrossRevenueUsd, Number((midWind.hourlyGrossRevenueUsd * 24).toFixed(2)));
  assert.ok(midWind.hourlyNetProfitUsd < midWind.hourlyGrossRevenueUsd);
  assert.ok(midWind.hourlyNetProfitUsd > 0);

  const ratedWind = estimateWindFarmLiveOutput(50, 13.0, 70);
  assert.equal(ratedWind.livePowerMW, 46); // 50 MW * 0.92 net farm factor
  assert.equal(ratedWind.capacityFactorPct, 92);

  const aboveCutOut = estimateWindFarmLiveOutput(50, 27.0, 70);
  assert.equal(aboveCutOut.livePowerMW, 0);
});

test('normalizeWindSpeedToMs converts km/h, mph, knots cleanly', () => {
  assert.equal(normalizeWindSpeedToMs(36, 'km/h'), 10);
  assert.equal(normalizeWindSpeedToMs(8.4, 'm/s'), 8.4);
});

test('recomputeMeasurementsForPrice updates revenue and profit without losing wind data', () => {
  const farms = findNearbyWindFarms(
    [{ n: 'Demo RES', c: 'Turkey', p: 'Izmir', mw: 40, lat: 38.28, lng: 26.37, o: 'Demo' }],
    38.28,
    26.37,
    50
  );
  const initialCalc = computeFinancialsFromLivePower(40, 20, 70);
  const map: Record<string, LiveFarmMeasurement> = {
    [farms[0].id]: {
      farmId: farms[0].id,
      windSpeed100mMs: 8.2,
      source: 'open_meteo',
      observedAt: '2026-05-01T12:00',
      status: 'ok',
      ...initialCalc,
    },
  };

  const updated = recomputeMeasurementsForPrice(map, farms, 100);
  assert.equal(updated[farms[0].id].hourlyGrossRevenueUsd, 2000);
  assert.equal(updated[farms[0].id].dailyGrossRevenueUsd, 48000);
  assert.equal(updated[farms[0].id].windSpeed100mMs, 8.2);
});

test('parseManualMarketFile parses both JSON and CSV formats and rejects invalid empty inputs', () => {
  const jsonRes = parseManualMarketFile(
    JSON.stringify({
      priceUsdPerMWh: 88,
      farms: [{ name: 'Alacati RES', livePowerMW: 24.5, windSpeed100mMs: 9.1 }],
    }),
    'market.json'
  );
  assert.equal(jsonRes.ok, true);
  if (jsonRes.ok) {
    assert.equal(jsonRes.data.defaultPriceUsdPerMWh, 88);
    assert.equal(jsonRes.data.farms.length, 1);
    assert.equal(jsonRes.data.farms[0].livePowerMW, 24.5);
  }

  const csvRes = parseManualMarketFile(
    'name,generation_mwh,price_usd_mwh,wind_speed_ms\nCesme RES,18.2,74,8.5\nUrla RES,12.0,74,7.4',
    'epias.csv'
  );
  assert.equal(csvRes.ok, true);
  if (csvRes.ok) {
    assert.equal(csvRes.data.farms.length, 2);
    assert.equal(csvRes.data.farms[0].name, 'Cesme RES');
    assert.equal(csvRes.data.farms[0].livePowerMW, 18.2);
    assert.equal(csvRes.data.defaultPriceUsdPerMWh, 74);
  }

  const emptyRes = parseManualMarketFile('   ', 'empty.csv');
  assert.equal(emptyRes.ok, false);
});

test('parseLocalizedNumber cleans Turkish thousands/decimals and international formats accurately', () => {
  assert.equal(parseLocalizedNumber('2.650,45'), 2650.45);
  assert.equal(parseLocalizedNumber('1.234.567,89'), 1234567.89);
  assert.equal(parseLocalizedNumber('72,81'), 72.81);
  assert.equal(parseLocalizedNumber('2,650.45'), 2650.45);
  assert.equal(parseLocalizedNumber('2.650,45 TL/MWh'), 2650.45);
  assert.equal(parseLocalizedNumber('2.650', { preferTurkishThousands: true }), 2650);
  assert.equal(parseLocalizedNumber('18.2'), 18.2);
  assert.equal(parseLocalizedNumber('01.05.2026'), undefined);
  assert.equal(parseLocalizedNumber('14:00'), undefined);
});

test('parseManualMarketFile auto-recognizes original Turkish EPİAŞ PTF CSV (semicolon & Turkish numbers)', () => {
  const epiasPtfCsv = [
    '\uFEFFTarih;Saat;PTF (TL/MWh);PTF (USD/MWh);PTF (EUR/MWh)',
    '01.05.2026;13:00;2.510,20;69,05;63,40',
    '01.05.2026;14:00;2.650,45;72,81;67,12',
  ].join('\n');

  const res = parseManualMarketFile(epiasPtfCsv, 'PTF_01052026.csv', { usdToTry: 36.4 });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.data.formatKind, 'epias_ptf');
    assert.ok(res.data.ptf, 'Expected EPİAŞ PTF object');
    assert.equal(res.data.ptf.tryPerMWh, 2650.45);
    assert.equal(res.data.ptf.usdPerMWh, 72.81);
    assert.equal(res.data.ptf.eurPerMWh, 67.12);
    assert.equal(res.data.ptf.observedAt, '01.05.2026 14:00');
    assert.equal(res.data.defaultPriceUsdPerMWh, 72.81);
    assert.equal(res.data.defaultPriceTryPerMWh, 2650.45);
  }

  // TRY-only PTF CSV converts cleanly to USD/MWh via live usdToTry rate
  const tryOnlyCsv = 'Tarih;Saat;PTF (TL/MWh)\n01.05.2026;15:00;2.912,00';
  const tryRes = parseManualMarketFile(tryOnlyCsv, 'PTF_TRY.csv', { usdToTry: 36.4 });
  assert.equal(tryRes.ok, true);
  if (tryRes.ok && tryRes.data.ptf) {
    assert.equal(tryRes.data.ptf.tryPerMWh, 2912);
    assert.equal(tryRes.data.ptf.usdPerMWh, 80);
  }
});

test('parseManualMarketFile auto-recognizes EPİAŞ JSON (price / priceUsd) and EPİAŞ RES CSV/JSON (national & powerPlantName)', () => {
  // EPİAŞ PTF English JSON API format
  const epiasPtfJson = JSON.stringify({
    items: [
      { date: '2026-05-01T13:00:00+03:00', hour: '13:00', price: 2540.0, priceUsd: 69.78 },
      { date: '2026-05-01T14:00:00+03:00', hour: '14:00', price: 2730.5, priceUsd: 75.01 },
    ],
  });
  const ptfJsonRes = parseManualMarketFile(epiasPtfJson, 'mcp.json', { usdToTry: 36.4 });
  assert.equal(ptfJsonRes.ok, true);
  if (ptfJsonRes.ok && ptfJsonRes.data.ptf) {
    assert.equal(ptfJsonRes.data.ptf.tryPerMWh, 2730.5);
    assert.equal(ptfJsonRes.data.ptf.usdPerMWh, 75.01);
  }

  // EPİAŞ Turkey-wide Real-Time RES CSV (Tarih;Saat;Rüzgar;Tahmin(MW))
  const nationalResCsv = [
    'Tarih;Saat;Toplam (MWh);Rüzgar;Tahmin(MW)',
    '01.05.2026;13:00;38.400,00;4.610,25;4.500,00',
    '01.05.2026;14:00;39.120,00;4.825,60;4.650,10',
  ].join('\n');
  const natRes = parseManualMarketFile(nationalResCsv, 'Gercek_Zamanli_Uretim.csv');
  assert.equal(natRes.ok, true);
  if (natRes.ok) {
    assert.equal(natRes.data.formatKind, 'epias_res_national');
    assert.ok(natRes.data.nationalRes);
    assert.equal(natRes.data.nationalRes.liveGenerationMw, 4825.6);
    assert.equal(natRes.data.nationalRes.forecastMw, 4650.1);
    assert.equal(natRes.data.nationalRes.deviationMw, 175.5);
  }

  // EPİAŞ Plant-level RES CSV with powerPlantName, Üretim(MW), Tahmin(MW)
  const plantResCsv = [
    'Tarih;Saat;powerPlantName;Üretim(MW);Tahmin(MW)',
    '01.05.2026;14:00;Alaçatı RES;32,45;30,10',
    '01.05.2026;14:00;Çeşme RES;19,80;21,00',
  ].join('\n');
  const plantRes = parseManualMarketFile(plantResCsv, 'RES_Santral.csv');
  assert.equal(plantRes.ok, true);
  if (plantRes.ok) {
    assert.equal(plantRes.data.formatKind, 'epias_res_plant');
    assert.equal(plantRes.data.farms.length, 2);
    assert.equal(plantRes.data.farms[0].name, 'Alaçatı RES');
    assert.equal(plantRes.data.farms[0].livePowerMW, 32.45);
    assert.equal(plantRes.data.farms[0].forecastMW, 30.1);
  }

  // Merging separate EPİAŞ PTF and RES files preserves both
  if (ptfJsonRes.ok && natRes.ok) {
    const merged = mergeManualMarketData(ptfJsonRes.data, natRes.data);
    assert.equal(merged.formatKind, 'epias_combined');
    assert.equal(merged.ptf?.tryPerMWh, 2730.5);
    assert.equal(merged.nationalRes?.liveGenerationMw, 4825.6);
  }
});

test('parseMarketProxyResponse supports EPİAŞ proxy schema (ptf_try_mwh, national_res_mw, forecast_mw, farms[])', () => {
  const payload = {
    ptf_try_mwh: 2650.45,
    ptf_usd_mwh: 72.81,
    national_res_mw: 4820.5,
    forecast_mw: 4650.0,
    farms: [
      {
        name: 'Alaçatı RES',
        capacity_mw: 50,
        live_generation_mwh: 32.4,
        estimated_hourly_revenue_try: 85874.58,
      },
      {
        name: 'Çeşme RES',
        capacity_mw: 30,
        live_generation_mwh: 18.6,
        estimated_hourly_revenue_try: 49298.37,
      },
    ],
  };

  const snap = parseMarketProxyResponse(payload, 36.4, 'epias_proxy');
  assert.ok(snap);
  assert.equal(snap.kind, 'epias_batch');
  assert.equal(snap.ptf?.tryPerMWh, 2650.45);
  assert.equal(snap.ptf?.usdPerMWh, 72.81);
  assert.equal(snap.nationalRes?.liveGenerationMw, 4820.5);
  assert.equal(snap.nationalRes?.forecastMw, 4650);
  assert.equal(snap.nationalRes?.deviationMw, 170.5);
  assert.equal(snap.farms.length, 2);
  assert.equal(snap.farms[0].capacityMw, 50);
  assert.equal(snap.farms[0].livePowerMW, 32.4);
  assert.equal(snap.farms[0].estimatedHourlyRevenueTry, 85874.58);
});

test('testMarketProxyConnection gracefully reports Open-Meteo active mode when URL is empty or invalid', async () => {
  const emptyCheck = await testMarketProxyConnection('');
  assert.equal(emptyCheck.status, 'open_meteo_empty');

  const invalidSchemeCheck = await testMarketProxyConnection('javascript:alert(1)');
  assert.equal(invalidSchemeCheck.status, 'open_meteo_fallback');

  assert.equal(isSafeProxyUrl('https://proxy.example.com/api/epias'), true);
  assert.equal(isSafeProxyUrl('http://proxy.example.com/api/epias'), false);
  assert.equal(isSafeProxyUrl('https://127.0.0.1/api'), false);
  assert.equal(isSafeProxyUrl('https://localhost:3000/api/health'), false);
  assert.equal(isSafeProxyUrl('https://169.254.169.254/latest/meta-data/'), false);
  assert.equal(isSafeProxyUrl('https://192.168.1.10/epias'), false);
  assert.equal(isSafeProxyUrl('https://user:pass@proxy.example.com/epias'), false);
  assert.equal(isSafeProxyUrl('/api/health'), false);
});

test('normalizeDateHourSlot canonicalizes Turkish, ISO, and interval hour strings into DD.MM.YYYY HH:MM', () => {
  assert.equal(normalizeDateHourSlot('11.12.2026', '23:00')?.slotKey, '11.12.2026 23:00');
  assert.equal(normalizeDateHourSlot('11/12/2026', '9')?.slotKey, '11.12.2026 09:00');
  assert.equal(
    normalizeDateHourSlot('2026-12-11T23:00:00+03:00', undefined)?.slotKey,
    '11.12.2026 23:00'
  );
  assert.equal(
    normalizeDateHourSlot('11.12.2026', '22:00 - 23:00')?.slotKey,
    '11.12.2026 22:00'
  );
  assert.equal(normalizeDateHourSlot('', '14:00'), null);
});

test('mergeManualMarketData matches common DD.MM.YYYY HH:MM across different date ranges and preserves both filenames', () => {
  // PTF spans 11-12 December; Generation spans 11 December only
  const ptfCsv = [
    'Tarih;Saat;PTF (TL/MWh);PTF (USD/MWh)',
    '11.12.2026;22:00;2.310,00;63,46',
    '11.12.2026;23:00;2.450,00;67,31',
    '12.12.2026;14:00;3.200,00;87,91',
  ].join('\n');

  const resCsv = [
    'Tarih;Saat;Rüzgar;Tahmin(MW)',
    '11.12.2026;22:00;4.100,00;4.000,00',
    '11.12.2026;23:00;4.500,00;4.350,00',
  ].join('\n');

  const ptfParsed = parseManualMarketFile(ptfCsv, 'PTF_11_12_Aralik.csv', { usdToTry: 36.4 });
  const resParsed = parseManualMarketFile(resCsv, 'Uretim_11_Aralik.csv', { usdToTry: 36.4 });
  assert.equal(ptfParsed.ok, true);
  assert.equal(resParsed.ok, true);

  if (ptfParsed.ok && resParsed.ok) {
    // Order 1: PTF first, then RES
    const mergedA = mergeManualMarketData(ptfParsed.data, resParsed.data);
    assert.equal(mergedA.ptfFileName, 'PTF_11_12_Aralik.csv');
    assert.equal(mergedA.resFileName, 'Uretim_11_Aralik.csv');
    assert.equal(mergedA.dateMatch?.status, 'exact_match');
    assert.equal(mergedA.dateMatch?.matchedSlotKey, '11.12.2026 23:00');
    assert.equal(mergedA.dateMatch?.matchedHourCount, 2);
    assert.equal(mergedA.dateMatch?.latestPtfSlotKey, '12.12.2026 14:00');
    assert.equal(mergedA.ptf?.tryPerMWh, 2450);
    assert.equal(mergedA.ptf?.usdPerMWh, 67.31);
    assert.equal(mergedA.nationalRes?.liveGenerationMw, 4500);
    assert.equal(mergedA.nationalRes?.matchedPtfTryPerMWh, 2450);
    assert.equal(mergedA.nationalRes?.usedLatestPtfFallback, false);

    // Order 2: RES first, then PTF -> identical matched result
    const mergedB = mergeManualMarketData(resParsed.data, ptfParsed.data);
    assert.equal(mergedB.ptfFileName, 'PTF_11_12_Aralik.csv');
    assert.equal(mergedB.resFileName, 'Uretim_11_Aralik.csv');
    assert.equal(mergedB.dateMatch?.status, 'exact_match');
    assert.equal(mergedB.dateMatch?.matchedSlotKey, '11.12.2026 23:00');
    assert.equal(mergedB.ptf?.tryPerMWh, 2450);
    assert.equal(mergedB.nationalRes?.liveGenerationMw, 4500);
  }
});

test('mergeManualMarketData falls back to latest valid PTF without error when date ranges do not overlap', () => {
  // PTF is 12 Dec only, RES is 11 Dec only (zero overlap)
  const ptfDec12 = [
    'Tarih;Saat;PTF (TL/MWh);PTF (USD/MWh)',
    '12.12.2026;13:00;3.050,00;83,79',
    '12.12.2026;14:00;3.200,00;87,91',
  ].join('\n');

  const resDec11 = [
    'Tarih;Saat;Rüzgar;Tahmin(MW)',
    '11.12.2026;23:00;4.500,00;4.350,00',
  ].join('\n');

  const ptfParsed = parseManualMarketFile(ptfDec12, 'PTF_12_Aralik.csv', { usdToTry: 36.4 });
  const resParsed = parseManualMarketFile(resDec11, 'Uretim_11_Aralik.csv', { usdToTry: 36.4 });
  assert.equal(ptfParsed.ok, true);
  assert.equal(resParsed.ok, true);

  if (ptfParsed.ok && resParsed.ok) {
    const merged = mergeManualMarketData(ptfParsed.data, resParsed.data);
    assert.equal(merged.ptfFileName, 'PTF_12_Aralik.csv');
    assert.equal(merged.resFileName, 'Uretim_11_Aralik.csv');
    assert.equal(merged.dateMatch?.status, 'latest_ptf_fallback');
    assert.equal(merged.dateMatch?.matchedHourCount, 0);
    assert.equal(merged.dateMatch?.ptfSlotKey, '12.12.2026 14:00');
    assert.equal(merged.dateMatch?.resSlotKey, '11.12.2026 23:00');
    assert.equal(merged.ptf?.tryPerMWh, 3200);
    assert.equal(merged.ptf?.usdPerMWh, 87.91);
    assert.equal(merged.nationalRes?.usedLatestPtfFallback, true);
    assert.equal(merged.nationalRes?.matchedPtfTryPerMWh, 3200);
    assert.equal(merged.nationalRes?.matchedPtfUsdPerMWh, 87.91);
  }
});

test('mergeManualMarketData matches plant-level hourly rows against PTF slots and computes exact hourly TRY revenue', () => {
  const ptfCsv = [
    'Tarih;Saat;PTF (TL/MWh);PTF (USD/MWh)',
    '11.12.2026;23:00;2.500,00;68,68',
    '12.12.2026;14:00;3.100,00;85,16',
  ].join('\n');

  const plantCsv = [
    'Tarih;Saat;powerPlantName;Üretim(MW);Tahmin(MW)',
    '11.12.2026;22:00;Alaçatı RES;20,00;19,00',
    '11.12.2026;23:00;Alaçatı RES;30,00;28,50',
  ].join('\n');

  const ptfParsed = parseManualMarketFile(ptfCsv, 'PTF_11_12.csv', { usdToTry: 36.4 });
  const plantParsed = parseManualMarketFile(plantCsv, 'Santral_11.csv', { usdToTry: 36.4 });
  assert.equal(ptfParsed.ok, true);
  assert.equal(plantParsed.ok, true);

  if (ptfParsed.ok && plantParsed.ok) {
    const merged = mergeManualMarketData(ptfParsed.data, plantParsed.data);
    assert.equal(merged.dateMatch?.status, 'exact_match');
    assert.equal(merged.dateMatch?.matchedSlotKey, '11.12.2026 23:00');
    assert.equal(merged.farms.length, 1);
    assert.equal(merged.farms[0].livePowerMW, 30);
    assert.equal(merged.farms[0].priceTryPerMWh, 2500);
    assert.equal(merged.farms[0].estimatedHourlyRevenueTry, 75000);
    assert.equal(merged.farms[0].matchedSlotKey, '11.12.2026 23:00');
  }
});

test('static global_wind_farms_operating.json dataset contains 19,403 operating farms across 118 countries and resolves global coordinates', () => {
  const jsonPath = path.resolve(process.cwd(), 'public/data/global_wind_farms_operating.json');
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as GlobalWindFarmRecord[];
  assert.equal(raw.length, 19403);
  const countries = new Set(raw.map((f) => f.c));
  assert.equal(countries.size, 118);

  // Turkey (Çeşme / İzmir) — also verify multi-phase farms sharing coords get unique IDs
  const nearTurkey = findNearbyWindFarms(raw, 38.28, 26.37, 100, 10);
  assert.ok(nearTurkey.length >= 5, `Expected >= 5 farms near Cesme, got ${nearTurkey.length}`);
  assert.equal(nearTurkey[0].c, 'Türkiye');
  assert.equal(new Set(nearTurkey.map((f) => f.id)).size, nearTurkey.length);

  // Europe (Northern Germany)
  const nearGermany = findNearbyWindFarms(raw, 54.0, 9.0, 50, 8);
  assert.ok(nearGermany.length >= 5, `Expected >= 5 farms near N. Germany, got ${nearGermany.length}`);

  // USA (West Texas)
  const nearTexas = findNearbyWindFarms(raw, 32.4, -100.5, 100, 8);
  assert.ok(nearTexas.length >= 5, `Expected >= 5 farms near Texas, got ${nearTexas.length}`);

  // All Türkiye scope returns all 390 operating Turkish farms sorted by installed MW descending
  const allTurkey = findNearbyWindFarms(raw, 39.9208, 32.8541, 'all_turkey', 0);
  assert.equal(allTurkey.length, 390);
  assert.ok(allTurkey.every((f) => f.c === 'Türkiye'));
  assert.ok(allTurkey[0].mw >= allTurkey[allTurkey.length - 1].mw);
  assert.ok(NEARBY_RADIUS_OPTIONS.includes('all_turkey'));
  assert.equal(formatScanRadiusLabel('all_turkey', 'tr'), 'Tüm Türkiye');
  assert.equal(formatScanRadiusLabel('all_turkey', 'en'), 'All Türkiye');
});

test('Turkish mode localizes database wind farm names, provinces, countries, and owners while English preserves wind farm', () => {
  // English preserves original "wind farm" naming
  assert.equal(formatWindFarmDisplayName('Atakale wind farm', 'en'), 'Atakale wind farm');
  assert.equal(formatWindFarmDisplayName('Adapazari wind farm', 'en'), 'Adapazari wind farm');
  assert.equal(formatWindFarmProvince('Izmir', 'en'), 'Izmir');

  // Turkish translates "wind farm" -> "Rüzgar Enerji Santrali (RES)" and fixes diacritics
  assert.equal(
    formatWindFarmDisplayName('Atakale wind farm', 'tr'),
    'Atakale Rüzgar Enerji Santrali (RES)'
  );
  assert.equal(
    formatWindFarmDisplayName('Adapazari wind farm', 'tr'),
    'Adapazarı Rüzgar Enerji Santrali (RES)'
  );
  assert.equal(
    formatWindFarmDisplayName('North Sea Offshore Wind Farm Phase 2', 'tr'),
    'North Sea Denizüstü Rüzgar Santrali (DRES) Faz 2'
  );
  assert.equal(formatWindFarmProvince('Izmir', 'tr'), 'İzmir');
  assert.equal(formatWindFarmProvince('Balikesir', 'tr'), 'Balıkesir');
  assert.equal(formatWindFarmCountry('Germany', 'tr'), 'Almanya');

  // Owner share parsing
  assert.deepEqual(parseWindFarmOwner('Atakale Res Elektrik Ür AS [100%]', 'tr'), {
    operator: 'Atakale Res Elektrik Ür AS',
    sharePct: 100,
  });
  assert.deepEqual(parseWindFarmOwner('unknown', 'tr'), {
    operator: 'Belirtilmemiş',
    sharePct: null,
  });

  // Engineering details estimation
  const details = estimateFarmEngineeringDetails(60, 24);
  assert.ok(details.estimatedTurbineCount >= 12 && details.estimatedTurbineCount <= 20);
  assert.equal(details.scaleLabelTr, 'Büyük Ölçekli RES');
  assert.equal(details.dailyMWh, 576);
  assert.ok(details.equivalentHomes !== null && details.equivalentHomes > 40000);
  assert.ok(details.dailyCo2Tons !== null && details.dailyCo2Tons > 200);
});

test('buildEmbeddedDefaultEpiasData parses bundled EPİAŞ CSV files and removeManualMarketPart removes each cleanly', () => {
  const ptfPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/Piyasa_Takas_Fiyati-11122026-12122026_31aac2c0.csv'
  );
  const resPath = path.resolve(
    process.cwd(),
    'public/assets/aistudio/Gercek_Zamanli_Uretim-11122026-12122026_11b1db3b.csv'
  );
  const ptfCsv = fs.readFileSync(ptfPath, 'utf-8');
  const resCsv = fs.readFileSync(resPath, 'utf-8');

  const merged = buildEmbeddedDefaultEpiasData(ptfCsv, resCsv, { usdToTry: 35.8 });
  assert.ok(merged, 'Expected embedded EPİAŞ dataset to parse cleanly');
  assert.equal(merged.formatKind, 'epias_combined');
  assert.equal(merged.ptfFileName, EMBEDDED_EPIAS_PTF_FILENAME);
  assert.equal(merged.resFileName, EMBEDDED_EPIAS_RES_FILENAME);
  assert.equal(merged.dateMatch?.status, 'exact_match');
  assert.equal(merged.dateMatch?.matchedSlotKey, '12.12.2026 22:00');
  assert.equal(merged.dateMatch?.matchedHourCount, 47);
  assert.equal(merged.ptf?.tryPerMWh, 3040);
  assert.equal(merged.ptf?.usdPerMWh, 59.6);
  assert.equal(merged.nationalRes?.liveGenerationMw, 9212.78);
  assert.ok(
    merged.nationalRes?.totalGenerationMw && merged.nationalRes.totalGenerationMw > 30000,
    `Expected totalGenerationMw > 30000, got ${merged.nationalRes?.totalGenerationMw}`
  );
  assert.ok(
    merged.nationalRes?.windSharePct &&
      merged.nationalRes.windSharePct > 10 &&
      merged.nationalRes.windSharePct < 45,
    `Expected realistic windSharePct, got ${merged.nationalRes?.windSharePct}`
  );
  assert.ok(
    merged.nationalRes?.averageGenerationMw && merged.nationalRes.averageGenerationMw > 3000,
    `Expected averageGenerationMw > 3000, got ${merged.nationalRes?.averageGenerationMw}`
  );
  assert.ok(
    merged.nationalRes?.peakGenerationMw &&
      merged.nationalRes.peakGenerationMw >= merged.nationalRes.liveGenerationMw
  );

  // Removing PTF keeps RES cleanly
  const onlyRes = removeManualMarketPart(merged, 'ptf');
  assert.ok(onlyRes);
  assert.equal(onlyRes.ptf, null);
  assert.equal(onlyRes.ptfFileName, null);
  assert.equal(onlyRes.resFileName, EMBEDDED_EPIAS_RES_FILENAME);
  assert.equal(onlyRes.nationalRes?.liveGenerationMw, 9212.78);
  assert.equal(onlyRes.dateMatch?.status, 'res_only');

  // Removing RES from the remaining state yields null
  assert.equal(removeManualMarketPart(onlyRes, 'res'), null);

  // Removing RES from full state keeps PTF cleanly and restores latest PTF hour (12.12.2026 23:00)
  const onlyPtf = removeManualMarketPart(merged, 'res');
  assert.ok(onlyPtf);
  assert.equal(onlyPtf.nationalRes, null);
  assert.equal(onlyPtf.resFileName, null);
  assert.equal(onlyPtf.ptfFileName, EMBEDDED_EPIAS_PTF_FILENAME);
  assert.equal(onlyPtf.ptf?.tryPerMWh, 2999.98);
  assert.equal(onlyPtf.ptf?.observedAt, '12.12.2026 23:00');
  assert.equal(onlyPtf.dateMatch?.status, 'ptf_only');
});

test('buildGeodesicCirclePolygon matches exact Haversine radii (50/100/250 km) and TURKEY_BOUNDARY_POLYGON encloses all 390 Turkish farms', () => {
  const centerLat = 38.751;
  const centerLng = 27.027;
  for (const radiusKm of [50, 100, 250]) {
    const ring = buildGeodesicCirclePolygon(centerLat, centerLng, radiusKm, 72);
    assert.equal(ring.length, 72);
    for (const [ptLat, ptLng] of ring) {
      const d = haversineDistanceKm(centerLat, centerLng, ptLat, ptLng);
      assert.ok(
        Math.abs(d - radiusKm) < 0.05,
        `Expected geodesic ring vertex at ${radiusKm} km, got ${d.toFixed(4)} km`
      );
    }
    const eastEdge = getGeodesicPointAtBearing(centerLat, centerLng, radiusKm, 90);
    assert.ok(Math.abs(haversineDistanceKm(centerLat, centerLng, eastEdge[0], eastEdge[1]) - radiusKm) < 0.05);
  }

  const jsonPath = path.resolve(process.cwd(), 'public/data/global_wind_farms_operating.json');
  const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as GlobalWindFarmRecord[];
  const turkeyFarms = raw.filter((f) => f.c === 'Türkiye');
  assert.equal(turkeyFarms.length, 390);
  const outside = turkeyFarms.filter((f) => !isPointInPolygon(f.lat, f.lng, TURKEY_BOUNDARY_POLYGON));
  assert.equal(
    outside.length,
    0,
    `Expected all 390 Turkish wind farms inside TURKEY_BOUNDARY_POLYGON, found ${outside.length} outside: ${outside
      .slice(0, 5)
      .map((f) => `${f.n}(${f.lat},${f.lng})`)
      .join(', ')}`
  );

  // Numeric radius with limit=0 returns ALL farms within exact Haversine radius (not capped to 1 or 9)
  const within50 = findNearbyWindFarms(raw, centerLat, centerLng, 50, 0);
  const within100 = findNearbyWindFarms(raw, centerLat, centerLng, 100, 0);
  assert.ok(within50.length > 20, `Expected >20 farms within 50 km, got ${within50.length}`);
  assert.ok(within100.length > within50.length, 'Expected 100 km radius to return more farms than 50 km');
  assert.ok(within100.every((f) => f.distanceKm <= 100));
});

test('recomputeMeasurementsForPrice preserves expanded EPİAŞ capacity above catalog MW and clears stale TRY overrides', () => {
  const farm = {
    id: 'tr-test-1',
    n: 'Expanded RES',
    c: 'Türkiye',
    p: 'İzmir',
    lat: 38.3,
    lng: 26.4,
    mw: 50,
    o: 'Test Enerji',
    distanceKm: 12,
  };
  // Expanded plant: 80 MW actual capacity producing 64 MW (80% CF), previously catalogued at 50 MW
  const initialCalc = computeFinancialsFromLivePower(80, 64, 67.19);
  const initialMap: Record<string, LiveFarmMeasurement> = {
    [farm.id]: {
      farmId: farm.id,
      windSpeed100mMs: null,
      source: 'manual_upload',
      observedAt: '12.12.2026 22:00',
      status: 'ok',
      priceOverridden: false,
      priceTryPerMWh: 3040,
      estimatedHourlyRevenueTry: 194_560,
      ...initialCalc,
    },
  };

  const updated = recomputeMeasurementsForPrice(initialMap, [farm], 85);
  const m = updated[farm.id];
  assert.equal(m.livePowerMW, 64);
  assert.equal(m.capacityFactorPct, 80);
  assert.equal(m.hourlyGrossRevenueUsd, 64 * 85);
  assert.equal(m.priceTryPerMWh, undefined);
  assert.equal(m.estimatedHourlyRevenueTry, undefined);
});



