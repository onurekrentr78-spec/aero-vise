import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { TURBINE_CATALOG } from './analysisConfig';
import { buildCalibratedEra5Data, computeEngineeringAnalysis } from './windPhysics';
import {
  buildAnalysisPdfDocument,
  buildPdfReportFilename,
  generateAnalysisPdfBytes,
  type PdfFontBundle,
} from './pdfReport';

function loadTestFonts(): PdfFontBundle {
  const regPath = path.resolve(process.cwd(), 'public/fonts/DejaVuSans.ttf');
  const boldPath = path.resolve(process.cwd(), 'public/fonts/DejaVuSans-Bold.ttf');
  return {
    regularBase64: fs.readFileSync(regPath).toString('base64'),
    boldBase64: fs.readFileSync(boldPath).toString('base64'),
  };
}

test('buildPdfReportFilename transliterates Turkish chars and tags lite/pro mode', () => {
  const fixedDate = new Date('2026-12-12T10:00:00.000Z');
  assert.equal(
    buildPdfReportFilename('Çeşme Özel Parsel', 'lite', fixedDate),
    'aerovise-rapor-cesme-ozel-parsel-lite-2026-12-12.pdf'
  );
  assert.equal(
    buildPdfReportFilename('İzmir / Alaçatı', 'pro', fixedDate),
    'aerovise-rapor-izmir-alacati-pro-2026-12-12.pdf'
  );
});

test('generateAnalysisPdfBytes builds valid Lite PDF with Turkish DejaVuSans fonts', () => {
  const fonts = loadTestFonts();
  const turbine = TURBINE_CATALOG.find((t) => t.id === 'ewt-dw61-1000')!;
  const era5 = buildCalibratedEra5Data(38.282, 26.377, null);
  const result = computeEngineeringAnalysis({
    lat: 38.282,
    lng: 26.377,
    era5,
    turbine,
    turbineCount: 1,
    hubHeightM: 100,
    subscriberProfileId: 'industry_3shift',
    annualConsumptionMWh: 3200,
    zeroExportBessMode: false,
    matchedPreset: null,
  });

  const doc = buildAnalysisPdfDocument(
    {
      siteTitle: 'Çeşme Alaçatı Öz Tüketim Sahası',
      lat: 38.282,
      lng: 26.377,
      era5Source: 'calibrated_model',
      turbine,
      turbineCount: 1,
      hubHeightM: 100,
      subscriberProfileId: 'industry_3shift',
      annualConsumptionMWh: 3200,
      zeroExportBessMode: false,
      viewMode: 'lite',
      language: 'tr',
      currency: 'TRY',
      result,
    },
    fonts
  );

  const bytes = new Uint8Array(doc.output('arraybuffer'));
  const header = Buffer.from(bytes.subarray(0, 5)).toString('utf8');
  assert.equal(header, '%PDF-');
  assert.ok(bytes.byteLength > 15_000, 'Expected non-trivial PDF with embedded Turkish font');
  assert.ok(doc.getNumberOfPages() >= 1 && doc.getNumberOfPages() <= 2);
});

test('generateAnalysisPdfBytes builds multi-page Pro PDF across languages and currencies', () => {
  const fonts = loadTestFonts();
  const turbine = TURBINE_CATALOG.find((t) => t.id === 'nordex-n131-3600')!;
  const era5 = buildCalibratedEra5Data(41.072, 32.938, null);
  const result = computeEngineeringAnalysis({
    lat: 41.072,
    lng: 32.938,
    era5,
    turbine,
    turbineCount: 2,
    hubHeightM: 114,
    subscriberProfileId: 'industry_2shift',
    annualConsumptionMWh: 12000,
    zeroExportBessMode: true,
    matchedPreset: null,
  });

  const docTr = buildAnalysisPdfDocument(
    {
      siteTitle: 'Karabük Ovacık Sanayi Tesisi',
      lat: 41.072,
      lng: 32.938,
      era5Source: 'live_era5',
      turbine,
      turbineCount: 2,
      hubHeightM: 114,
      subscriberProfileId: 'industry_2shift',
      annualConsumptionMWh: 12000,
      zeroExportBessMode: true,
      viewMode: 'pro',
      language: 'tr',
      currency: 'USD',
      result,
      aiReport: {
        summary: 'Saha rüzgar hızı ve saatlik öz tüketim uyumu yüksek bir yatırım profili sunmaktadır.',
        strengths: ['Yüksek kule rüzgar hızı', 'Düşük geri dönüş süresi'],
        considerations: ['Trafo kapasitesi kontrolü'],
        nextStep: 'LiDAR ölçüm kampanyası başlatılmalı ve 5. Bölge teşvik başvurusu planlanmalı.',
      },
    },
    fonts
  );

  const bytesTr = new Uint8Array(docTr.output('arraybuffer'));
  assert.equal(Buffer.from(bytesTr.subarray(0, 5)).toString('utf8'), '%PDF-');
  assert.ok(docTr.getNumberOfPages() >= 2, 'Expected Pro engineering report to span multiple pages');

  const bytesEn = generateAnalysisPdfBytes(
    {
      siteTitle: 'Karabuk Industrial Plant',
      lat: 41.072,
      lng: 32.938,
      era5Source: 'live_era5',
      turbine,
      turbineCount: 2,
      hubHeightM: 114,
      subscriberProfileId: 'industry_2shift',
      annualConsumptionMWh: 12000,
      zeroExportBessMode: true,
      viewMode: 'pro',
      language: 'en',
      currency: 'EUR',
      result,
    },
    fonts
  );
  assert.equal(Buffer.from(bytesEn.subarray(0, 5)).toString('utf8'), '%PDF-');
  assert.ok(bytesEn.byteLength > 15_000);
});
