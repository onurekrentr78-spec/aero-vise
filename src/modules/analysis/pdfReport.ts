import { jsPDF } from 'jspdf';
import type { CurrencyCode, SubscriberProfileId, TurbineCatalogItem } from './analysisConfig';
import { SUBSCRIBER_PROFILES } from './analysisConfig';
import type { ResultsViewMode } from './analysisJsonConfig';
import type { ExplainableAiReport } from '../ai/aiClient';
import {
  formatCurrencyAmount,
  formatPaybackStatus,
  type EngineeringAnalysisResult,
} from './windPhysics';

export interface PdfFontBundle {
  regularBase64: string;
  boldBase64: string;
}

export interface PdfReportInput {
  siteTitle: string;
  lat: number;
  lng: number;
  era5Source: 'live_era5' | 'calibrated_model';
  turbine: TurbineCatalogItem;
  turbineCount: number;
  hubHeightM: number;
  subscriberProfileId: SubscriberProfileId;
  annualConsumptionMWh: number;
  zeroExportBessMode: boolean;
  viewMode: ResultsViewMode;
  language: 'tr' | 'en';
  currency: CurrencyCode;
  result: EngineeringAnalysisResult;
  aiReport?: ExplainableAiReport | null;
  generatedAt?: Date;
  era5DateRange?: { start: string; end: string };
  epiasTimestamp?: string | null;
  fxRateNote?: string | null;
}

const TURKISH_SLUG_MAP: Record<string, string> = {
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

const MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function buildPdfReportFilename(
  siteTitle: string,
  viewMode: ResultsViewMode,
  now = new Date()
): string {
  const transliterated = siteTitle.replace(
    /[çÇğĞıİIöÖşŞüÜ]/g,
    (ch) => TURKISH_SLUG_MAP[ch] ?? ch
  );
  const slug = transliterated
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const datePart = now.toISOString().slice(0, 10);
  const modePart = viewMode === 'lite' ? 'lite' : 'pro';
  return `aerovise-rapor-${slug || 'konum'}-${modePart}-${datePart}.pdf`;
}

// Color palette aligned with AeroVise brand (deep teal navy + cyan-teal)
const C_NAVY: [number, number, number] = [7, 59, 76];
const C_TEAL: [number, number, number] = [8, 130, 156];
const C_TEAL_LIGHT: [number, number, number] = [235, 248, 251];
const C_SLATE_900: [number, number, number] = [15, 23, 42];
const C_SLATE_600: [number, number, number] = [71, 85, 105];
const C_SLATE_400: [number, number, number] = [148, 163, 184];
const C_BORDER: [number, number, number] = [226, 232, 240];
const C_BG_SOFT: [number, number, number] = [248, 250, 252];
const C_EMERALD: [number, number, number] = [5, 150, 105];
const C_AMBER: [number, number, number] = [180, 83, 9];
const C_ROSE: [number, number, number] = [190, 18, 60];

function registerTurkishFonts(doc: jsPDF, fonts?: PdfFontBundle): string {
  if (fonts?.regularBase64 && fonts?.boldBase64) {
    doc.addFileToVFS('DejaVuSans.ttf', fonts.regularBase64);
    doc.addFont('DejaVuSans.ttf', 'DejaVuSans', 'normal');
    doc.addFileToVFS('DejaVuSans-Bold.ttf', fonts.boldBase64);
    doc.addFont('DejaVuSans-Bold.ttf', 'DejaVuSans', 'bold');
    return 'DejaVuSans';
  }
  return 'helvetica';
}

function fmtNum(val: number, lang: 'tr' | 'en', maxFrac = 0): string {
  return val.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US', {
    maximumFractionDigits: maxFrac,
  });
}

function fmtMoney(usd: number, currency: CurrencyCode, compact = false): string {
  return formatCurrencyAmount(usd, currency, compact);
}

/**
 * Pure PDF builder that creates a structured AeroVise Lite or Pro A4 PDF document.
 * Runs cleanly in both browser and Node.js (`node:test`).
 */
export function buildAnalysisPdfDocument(
  input: PdfReportInput,
  fonts?: PdfFontBundle
): jsPDF {
  const {
    siteTitle,
    lat,
    lng,
    era5Source,
    turbine,
    turbineCount,
    hubHeightM,
    subscriberProfileId,
    annualConsumptionMWh,
    zeroExportBessMode,
    viewMode,
    language,
    currency,
    result,
    aiReport,
    generatedAt = new Date(),
    era5DateRange,
    epiasTimestamp,
    fxRateNote,
  } = input;

  const isTr = language === 'tr';
  const ymd = generatedAt.toISOString().slice(0, 10).replace(/-/g, '');
  const hashNum = Math.abs(Math.round((lat * 1000 + lng * 1000 + result.netAepMWh) * 13)) % 9000 + 1000;
  const reportId = `AV-${ymd}-${hashNum}`;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const fontFamily = registerTurkishFonts(doc, fonts);

  const PAGE_W = 210;
  const PAGE_H = 297;
  const M = 14;
  const CONTENT_W = PAGE_W - M * 2;
  const FOOTER_Y = PAGE_H - 10;

  let y = M;

  const setFont = (weight: 'normal' | 'bold', size: number, color = C_SLATE_900) => {
    doc.setFont(fontFamily, weight);
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > PAGE_H - 18) {
      doc.addPage();
      y = M + 4;
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(16);
    doc.setFillColor(C_TEAL[0], C_TEAL[1], C_TEAL[2]);
    doc.rect(M, y, 2.5, subtitle ? 9.5 : 5.5, 'F');
    setFont('bold', 11, C_NAVY);
    doc.text(title, M + 5, y + 4.2);
    if (subtitle) {
      setFont('normal', 7.8, C_SLATE_600);
      doc.text(subtitle, M + 5, y + 8.6);
      y += 12.5;
    } else {
      y += 8.5;
    }
  };

  const drawKpiGrid = (
    items: Array<{
      label: string;
      value: string;
      sub?: string;
      accent?: [number, number, number];
    }>,
    cols: number
  ) => {
    const gap = 3.5;
    const cardW = (CONTENT_W - gap * (cols - 1)) / cols;
    const cardH = 21.5;
    const rows = Math.ceil(items.length / cols);

    for (let r = 0; r < rows; r++) {
      ensureSpace(cardH + 4);
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const item = items[idx];
        if (!item) continue;
        const x = M + c * (cardW + gap);
        doc.setFillColor(C_BG_SOFT[0], C_BG_SOFT[1], C_BG_SOFT[2]);
        doc.setDrawColor(C_BORDER[0], C_BORDER[1], C_BORDER[2]);
        doc.setLineWidth(0.25);
        doc.roundedRect(x, y, cardW, cardH, 2.2, 2.2, 'FD');

        setFont('normal', 7.2, C_SLATE_600);
        doc.text(item.label, x + 3, y + 5.2, { maxWidth: cardW - 6 });

        const accent = item.accent ?? C_NAVY;
        setFont('bold', 11.2, accent);
        doc.text(item.value, x + 3, y + 12.4, { maxWidth: cardW - 6 });

        if (item.sub) {
          setFont('normal', 6.8, C_SLATE_600);
          doc.text(item.sub, x + 3, y + 18.2, { maxWidth: cardW - 6 });
        }
      }
      y += cardH + 3.5;
    }
  };

  const drawTable = (
    headers: string[],
    rows: string[][],
    colWidths: number[],
    alignments?: Array<'left' | 'right' | 'center'>,
    highlightRowIndexes?: Set<number>
  ) => {
    const rowH = 6.6;
    const headerH = 7.4;

    const renderHeader = () => {
      doc.setFillColor(C_NAVY[0], C_NAVY[1], C_NAVY[2]);
      doc.rect(M, y, CONTENT_W, headerH, 'F');
      setFont('bold', 7.4, [255, 255, 255]);
      let x = M;
      headers.forEach((h, i) => {
        const align = alignments?.[i] ?? 'left';
        const tx = align === 'right' ? x + colWidths[i] - 2.2 : align === 'center' ? x + colWidths[i] / 2 : x + 2.2;
        doc.text(h, tx, y + 4.9, { align, maxWidth: colWidths[i] - 3 });
        x += colWidths[i];
      });
      y += headerH;
    };

    ensureSpace(headerH + rowH * 2);
    renderHeader();

    rows.forEach((cells, rIdx) => {
      if (y + rowH > PAGE_H - 16) {
        doc.addPage();
        y = M + 4;
        renderHeader();
      }
      const isHighlight = highlightRowIndexes?.has(rIdx) ?? false;
      if (isHighlight) {
        doc.setFillColor(C_TEAL_LIGHT[0], C_TEAL_LIGHT[1], C_TEAL_LIGHT[2]);
        doc.rect(M, y, CONTENT_W, rowH, 'F');
      } else if (rIdx % 2 === 1) {
        doc.setFillColor(C_BG_SOFT[0], C_BG_SOFT[1], C_BG_SOFT[2]);
        doc.rect(M, y, CONTENT_W, rowH, 'F');
      }

      doc.setDrawColor(C_BORDER[0], C_BORDER[1], C_BORDER[2]);
      doc.setLineWidth(0.18);
      doc.line(M, y + rowH, M + CONTENT_W, y + rowH);

      let x = M;
      cells.forEach((cell, i) => {
        const align = alignments?.[i] ?? 'left';
        const tx = align === 'right' ? x + colWidths[i] - 2.2 : align === 'center' ? x + colWidths[i] / 2 : x + 2.2;
        setFont(isHighlight || i === 0 ? 'bold' : 'normal', 7.3, isHighlight ? C_NAVY : C_SLATE_900);
        doc.text(cell, tx, y + 4.5, { align, maxWidth: colWidths[i] - 3 });
        x += colWidths[i];
      });
      y += rowH;
    });
    y += 4;
  };

  const drawMonthlyBarChart = () => {
    const chartH = 44;
    ensureSpace(chartH + 10);

    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(C_BORDER[0], C_BORDER[1], C_BORDER[2]);
    doc.setLineWidth(0.25);
    doc.roundedRect(M, y, CONTENT_W, chartH, 2.2, 2.2, 'FD');

    const months = isTr ? MONTHS_TR : MONTHS_EN;
    const maxMWh = Math.max(...result.monthlyNetMWh, 10) * 1.15;
    const padL = 12;
    const padR = 6;
    const padT = 8;
    const padB = 11;
    const plotX = M + padL;
    const plotY = y + padT;
    const plotW = CONTENT_W - padL - padR;
    const plotH = chartH - padT - padB;
    const slotW = plotW / 12;
    const barW = slotW * 0.56;

    // Horizontal guide lines
    doc.setDrawColor(232, 238, 244);
    doc.setLineWidth(0.2);
    [0, 0.5, 1].forEach((f) => {
      const ly = plotY + plotH - f * plotH;
      doc.line(plotX, ly, plotX + plotW, ly);
      setFont('normal', 6.4, C_SLATE_400);
      doc.text(String(Math.round(maxMWh * f)), plotX - 1.5, ly + 1.5, { align: 'right' });
    });

    // Bars + labels
    result.monthlyNetMWh.forEach((mwh, idx) => {
      const h = Math.max(1.2, (mwh / maxMWh) * plotH);
      const bx = plotX + idx * slotW + (slotW - barW) / 2;
      const by = plotY + plotH - h;

      doc.setFillColor(C_TEAL[0], C_TEAL[1], C_TEAL[2]);
      doc.roundedRect(bx, by, barW, h, 0.8, 0.8, 'F');

      // Value on top
      setFont('normal', 6.1, C_SLATE_600);
      doc.text(String(Math.round(mwh)), bx + barW / 2, by - 1.2, { align: 'center' });

      // Month label
      setFont('bold', 6.6, C_SLATE_900);
      doc.text(months[idx], bx + barW / 2, plotY + plotH + 4.2, { align: 'center' });

      // Wind speed sublabel
      setFont('normal', 5.8, C_TEAL);
      doc.text(`${result.monthlyWindMs[idx].toFixed(1)}`, bx + barW / 2, plotY + plotH + 8.0, {
        align: 'center',
      });
    });

    setFont('normal', 6.1, C_SLATE_400);
    doc.text(isTr ? 'Üst: MWh · Alt: m/s' : 'Top: MWh · Bottom: m/s', M + CONTENT_W - 4, y + 4.5, {
      align: 'right',
    });

    y += chartH + 5;
  };

  // =========================================================================
  // TOP BRAND BANNER
  // =========================================================================
  const bannerH = 34;
  doc.setFillColor(C_NAVY[0], C_NAVY[1], C_NAVY[2]);
  doc.rect(0, 0, PAGE_W, bannerH, 'F');
  doc.setFillColor(C_TEAL[0], C_TEAL[1], C_TEAL[2]);
  doc.rect(0, bannerH - 1.6, PAGE_W, 1.6, 'F');

  // Brand title & report type badge
  setFont('bold', 15, [255, 255, 255]);
  doc.text('AeroVise', M, 12.5);

  const modeBadge =
    viewMode === 'lite'
      ? isTr
        ? 'LITE ÖZET RAPOR'
        : 'LITE SUMMARY REPORT'
      : isTr
        ? 'PRO MÜHENDİSLİK RAPORU'
        : 'PRO ENGINEERING REPORT';
  doc.setFillColor(C_TEAL[0], C_TEAL[1], C_TEAL[2]);
  doc.roundedRect(M + 30, 7.2, 46, 6.2, 1.4, 1.4, 'F');
  setFont('bold', 7.2, [255, 255, 255]);
  doc.text(modeBadge, M + 53, 11.4, { align: 'center' });

  const dateText = generatedAt.toLocaleDateString(isTr ? 'tr-TR' : 'en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  setFont('normal', 7.4, [203, 213, 225]);
  doc.text(`${dateText}  ·  ID: ${reportId}`, PAGE_W - M, 11.5, { align: 'right' });

  // Site Title
  setFont('bold', 12.5, [255, 255, 255]);
  doc.text(siteTitle, M, 21.5, { maxWidth: CONTENT_W });

  // Metadata subtitle line
  const sourceLabel =
    era5Source === 'live_era5'
      ? `ERA5 / Open-Meteo${era5DateRange ? ` (${era5DateRange.start} → ${era5DateRange.end})` : ' (8.760 saat)'}`
      : isTr
        ? 'Kalibreli ERA5 Modeli'
        : 'Calibrated ERA5 Model';
  const profileObj =
    SUBSCRIBER_PROFILES.find((p) => p.id === subscriberProfileId) ?? SUBSCRIBER_PROFILES[0];
  const profileLabel = isTr ? profileObj.labelTr : profileObj.labelEn;

  const extraAuditParts = [
    epiasTimestamp ? `EPİAŞ PTF: ${epiasTimestamp}` : '',
    fxRateNote ?? '',
  ].filter(Boolean);

  setFont('normal', 7.3, [203, 213, 225]);
  doc.text(
    `${lat.toFixed(4)}°N, ${lng.toFixed(4)}°E  ·  ${isTr ? 'Rakım' : 'Elev'}: ${result.elevationM} m  ·  ${turbineCount}× ${turbine.name} (${hubHeightM}m Hub)  ·  ${sourceLabel}${extraAuditParts.length > 0 ? `  ·  ${extraAuditParts.join(' · ')}` : ''}`,
    M,
    28.0,
    { maxWidth: CONTENT_W }
  );

  y = bannerH + 7;

  // Subscriber & consumption ribbon
  doc.setFillColor(C_TEAL_LIGHT[0], C_TEAL_LIGHT[1], C_TEAL_LIGHT[2]);
  doc.setDrawColor(186, 230, 253);
  doc.setLineWidth(0.25);
  doc.roundedRect(M, y, CONTENT_W, 9.5, 2, 2, 'FD');
  setFont('normal', 7.6, C_NAVY);
  doc.text(
    `${isTr ? 'Abone Profili' : 'Subscriber Profile'}: ${profileLabel}   |   ${isTr ? 'Yıllık Tüketim' : 'Annual Consumption'}: ${fmtNum(annualConsumptionMWh, language)} MWh/yıl   |   ${isTr ? 'Kurulu Güç' : 'Installed Power'}: ${result.installedCapacityMW >= 1 ? `${result.installedCapacityMW.toFixed(1)} MW` : `${result.installedCapacityKW} kW`}${zeroExportBessMode ? '   |   EPDK 5.1.ç + BESS' : ''}`,
    M + 3.2,
    y + 6.0,
    { maxWidth: CONTENT_W - 6 }
  );
  y += 14;

  const coveragePct =
    annualConsumptionMWh > 0 ? Math.round((result.netAepMWh / annualConsumptionMWh) * 100) : 0;

  const windQualityTr =
    result.windSpeedHubMs >= 6.8
      ? 'Çok Güçlü Rüzgar Potansiyeli'
      : result.windSpeedHubMs >= 5.5
        ? 'İyi / Ekonomik Rüzgar Potansiyeli'
        : 'Orta Düzey Rüzgar Potansiyeli';
  const windQualityEn =
    result.windSpeedHubMs >= 6.8
      ? 'Very Strong Wind Potential'
      : result.windSpeedHubMs >= 5.5
        ? 'Good / Viable Wind Potential'
        : 'Moderate Wind Potential';

  const effectivePayback = result.paybackAfterIncentiveYears ?? result.paybackYears;

  // =========================================================================
  // LITE (BASİT) REPORT PATH
  // =========================================================================
  if (viewMode === 'lite') {
    drawSectionHeading(
      isTr ? '1. Yönetici Özeti ve Temel Göstergeler' : '1. Executive Summary & Core KPIs',
      isTr
        ? 'Yatırım kararını hızlandırmak için sadeleştirilmiş temel üretim ve finansal metrikler'
        : 'Simplified production and financial metrics for rapid pre-feasibility review'
    );

    drawKpiGrid(
      [
        {
          label: isTr ? 'Yıllık Net Üretim' : 'Annual Net Generation',
          value: `${fmtNum(Math.round(result.netAepMWh), language)} MWh`,
          sub: `${isTr ? 'Kapasite Faktörü' : 'Capacity Factor'}: %${result.capacityFactorPct.toFixed(1)} · ${result.windSpeedHubMs.toFixed(2)} m/s`,
          accent: C_TEAL,
        },
        {
          label: isTr ? 'Tahmini Yatırım (CAPEX)' : 'Estimated CAPEX',
          value: fmtMoney(result.totalCapexUsd, currency, true),
          sub:
            (result.manualIncentivePct ?? 0) > 0 && result.effectiveCapexAfterIncentiveUsd < result.totalCapexUsd
              ? `${isTr ? `Manuel Teşvik (%${result.manualIncentivePct}) Sonrası` : `After ${result.manualIncentivePct}% Incentive`}: ${fmtMoney(result.effectiveCapexAfterIncentiveUsd, currency, true)}`
              : `${isTr ? 'Kurulu Güç' : 'Capacity'}: ${result.installedCapacityMW >= 1 ? `${result.installedCapacityMW.toFixed(1)} MW` : `${result.installedCapacityKW} kW`}`,
          accent: C_NAVY,
        },
        {
          label: isTr ? 'Geri Dönüş Süresi' : 'Payback Period',
          value: formatPaybackStatus(effectivePayback, language, result.annualNetCashflowUsd).text,
          sub:
            (result.manualIncentivePct ?? 0) > 0 &&
            result.paybackYears !== null &&
            result.paybackAfterIncentiveYears !== null &&
            result.paybackAfterIncentiveYears < result.paybackYears
              ? `${isTr ? 'Teşviksiz' : 'Before Incentives'}: ${formatPaybackStatus(result.paybackYears, language, result.annualNetCashflowUsd).text}`
              : formatPaybackStatus(effectivePayback, language, result.annualNetCashflowUsd).reason ??
                `IRR: %${result.irrPct.toFixed(1)}`,
          accent: C_EMERALD,
        },
        {
          label: isTr ? 'Yıllık Net Tasarruf' : 'Annual Net Savings',
          value: fmtMoney(result.annualNetCashflowUsd, currency, true),
          sub: `${fmtNum(Math.round(result.co2OffsetTonsPerYear), language)} ${isTr ? 'ton CO₂/yıl azaltım' : 't CO₂/yr avoided'}`,
          accent: C_EMERALD,
        },
      ],
      2
    );

    // Plain-language assessment card
    drawSectionHeading(
      isTr ? '2. Sade Saha ve Uygunluk Değerlendirmesi' : '2. Plain-Language Site Assessment'
    );

    ensureSpace(28);
    doc.setFillColor(C_BG_SOFT[0], C_BG_SOFT[1], C_BG_SOFT[2]);
    doc.setDrawColor(C_BORDER[0], C_BORDER[1], C_BORDER[2]);
    doc.roundedRect(M, y, CONTENT_W, 25, 2.2, 2.2, 'FD');

    setFont('bold', 9.2, result.windSpeedHubMs >= 5.5 ? C_EMERALD : C_AMBER);
    doc.text(isTr ? windQualityTr : windQualityEn, M + 4, y + 6.5);

    setFont('normal', 8.0, C_SLATE_900);
    const verdictLine1 = isTr
      ? `• Seçilen ${hubHeightM} m kule yüksekliğinde ortalama rüzgar hızı ${result.windSpeedHubMs.toFixed(2)} m/s, hakim rüzgar yönü ${result.dominantDirection} ve güç yoğunluğu ${result.powerDensityWm2} W/m² olarak hesaplanmıştır.`
      : `• At ${hubHeightM} m hub height, mean wind speed is ${result.windSpeedHubMs.toFixed(2)} m/s (dominant ${result.dominantDirection}) with ${result.powerDensityWm2} W/m² power density.`;
    const verdictLine2 = isTr
      ? `• Yıllık ${fmtNum(Math.round(result.netAepMWh), language)} MWh net üretim, tesisin yıllık tüketiminin %${coveragePct} oranını karşılamaktadır (${result.withinTwoXLimit ? '5.1.c/5.1.h 2× bedelli limitine uygun' : '2× bedelli üretim limitini aşıyor'}).`
      : `• Annual net generation of ${fmtNum(Math.round(result.netAepMWh), language)} MWh covers ${coveragePct}% of annual demand (${result.withinTwoXLimit ? 'within 2x regulatory limit' : 'exceeds 2x regulatory limit'}).`;

    const wrapped1 = doc.splitTextToSize(verdictLine1, CONTENT_W - 8);
    const wrapped2 = doc.splitTextToSize(verdictLine2, CONTENT_W - 8);
    doc.text(wrapped1, M + 4, y + 12.2);
    doc.text(wrapped2, M + 4, y + 18.8);
    y += 29;

    // 12-Month Generation Chart
    drawSectionHeading(
      isTr ? '3. 12 Aylık Net Üretim ve Rüzgar Dağılımı' : '3. 12-Month Net Generation & Wind Profile'
    );
    drawMonthlyBarChart();

    // Quick Wind vs Solar Snapshot Table
    const windRow = result.hybridMatrix[0];
    const solarRow = result.hybridMatrix[1];
    if (windRow && solarRow) {
      drawSectionHeading(
        isTr ? '4. Rüzgar (RES) vs. Eşdeğer Güneş (GES) Özeti' : '4. Wind (RES) vs. Equivalent Solar (GES) Snapshot'
      );
      drawTable(
        isTr
          ? ['Senaryo', 'Yıllık Net Üretim', 'Saatlik Öz Tüketim', 'Yatırım (CAPEX)', 'Geri Dönüş']
          : ['Scenario', 'Annual Net Output', 'Hourly Self-Cons.', 'CAPEX', 'Payback'],
        [
          [
            isTr ? windRow.labelTr : windRow.labelEn,
            `${fmtNum(Math.round(windRow.annualGenMWh), language)} MWh`,
            `%${windRow.hourlySelfConsumptionPct.toFixed(1)}`,
            fmtMoney(windRow.capexUsd, currency, true),
            formatPaybackStatus(windRow.paybackYears, language).text,
          ],
          [
            isTr ? solarRow.labelTr : solarRow.labelEn,
            `${fmtNum(Math.round(solarRow.annualGenMWh), language)} MWh`,
            `%${solarRow.hourlySelfConsumptionPct.toFixed(1)}`,
            fmtMoney(solarRow.capexUsd, currency, true),
            formatPaybackStatus(solarRow.paybackYears, language).text,
          ],
        ],
        [54, 34, 34, 34, 26],
        ['left', 'right', 'right', 'right', 'right'],
        new Set([0])
      );
    }
  } else {
    // =========================================================================
    // PRO (DETAYLI) ENGINEERING REPORT PATH
    // =========================================================================
    drawSectionHeading(
      isTr ? '1. Rüzgar Fiziği ve Türbin Mühendislik Özeti' : '1. Wind Physics & Turbine Engineering Summary',
      isTr
        ? 'Kule yüksekliği ekstrapolasyonu, Weibull dağılımı ve net enerji verimliliği'
        : 'Hub-height extrapolation, Weibull distribution and net energy yield'
    );

    drawKpiGrid(
      [
        {
          label: isTr ? 'Ort. Rüzgar (Kule)' : 'Mean Wind (Hub)',
          value: `${result.windSpeedHubMs.toFixed(2)} m/s`,
          sub: `${hubHeightM}m Hub / ${result.tipHeightM}m Tip`,
          accent: C_TEAL,
        },
        {
          label: isTr ? 'Güç Yoğunluğu' : 'Power Density',
          value: `${result.powerDensityWm2} W/m²`,
          sub: `${isTr ? 'Hava Yoğ.' : 'Air Dens.'}: ${result.airDensityKgM3.toFixed(3)} kg/m³`,
          accent: C_NAVY,
        },
        {
          label: 'Weibull (k / A)',
          value: `k=${result.weibullK.toFixed(2)} / A=${result.weibullA.toFixed(2)}`,
          sub: `Hellmann α: ${result.hellmannAlpha.toFixed(3)} · ${result.dominantDirection}`,
          accent: C_NAVY,
        },
        {
          label: isTr ? 'Net AEP (Yıllık)' : 'Net AEP (Annual)',
          value: `${fmtNum(Math.round(result.netAepMWh), language)} MWh`,
          sub: `${isTr ? 'Brüt' : 'Gross'}: ${fmtNum(Math.round(result.grossAepMWh), language)} MWh · CF %${result.capacityFactorPct.toFixed(1)}`,
          accent: C_TEAL,
        },
        {
          label: isTr ? 'Toplam CAPEX' : 'Total CAPEX',
          value: fmtMoney(result.totalCapexUsd, currency, true),
          sub:
            (result.manualIncentivePct ?? 0) > 0
              ? `${isTr ? `Teşvik (%${result.manualIncentivePct}) Sonrası` : `Net After ${result.manualIncentivePct}%`}: ${fmtMoney(result.effectiveCapexAfterIncentiveUsd, currency, true)}`
              : isTr
                ? 'Teşvik uygulanmadı (%0)'
                : 'No incentive applied (0%)',
          accent: C_NAVY,
        },
        {
          label: isTr ? 'Geri Dönüş & IRR' : 'Payback & IRR',
          value: formatPaybackStatus(effectivePayback, language, result.annualNetCashflowUsd).text,
          sub: `IRR %${result.irrPct.toFixed(1)} · NPV ${fmtMoney(result.npv20YrUsd, currency, true)}`,
          accent: C_EMERALD,
        },
      ],
      3
    );

    // 12-Month chart
    drawSectionHeading(
      isTr ? '2. 12 Aylık Rüzgar Hızı ve Net Üretim Profili' : '2. 12-Month Wind Speed & Net Generation Profile'
    );
    drawMonthlyBarChart();

    // Engineering Loss Chain Table
    drawSectionHeading(
      isTr ? '3. Mühendislik Kayıp Zinciri ve Kule Yüksekliği Karşılaştırması' : '3. Engineering Loss Chain & Hub Height Sensitivity'
    );

    const lossRows: string[][] = [
      [
        isTr ? 'Brüt Enerji Üretimi (Gross AEP)' : 'Gross Annual Energy (Gross AEP)',
        '—',
        '100.0%',
        `${fmtNum(Math.round(result.grossAepMWh), language)} MWh`,
      ],
      ...result.lossChain.map((step) => [
        isTr ? step.labelTr : step.labelEn,
        `${step.lossPct.toFixed(1)}%`,
        `${step.efficiencyPct.toFixed(1)}%`,
        '—',
      ]),
      [
        isTr ? 'Net Yıllık Üretim (Net AEP)' : 'Net Annual Energy (Net AEP)',
        `${(result.netSystemEfficiencyPct - 100).toFixed(1)}%`,
        `${result.netSystemEfficiencyPct.toFixed(1)}%`,
        `${fmtNum(Math.round(result.netAepMWh), language)} MWh`,
      ],
    ];

    drawTable(
      isTr
        ? ['Kayıp / Verimlilik Adımı', 'Kayıp Oranı', 'Adım Verimi', 'Enerji']
        : ['Loss / Efficiency Step', 'Loss %', 'Step Eff.', 'Energy'],
      lossRows,
      [78, 32, 34, 38],
      ['left', 'right', 'right', 'right'],
      new Set([lossRows.length - 1])
    );

    // Hub height comparison table
    const hubHighlightIdx = result.hubComparison.findIndex((h) => h.hubHeightM === hubHeightM);
    const baseHubAep = result.hubComparison[0]?.netAepMWh || 1;
    drawTable(
      isTr
        ? ['Kule Yüksekliği', 'Ort. Rüzgar v(hub)', 'Net AEP (MWh/yıl)', 'Kapasite Faktörü', 'Üretim Farkı']
        : ['Hub Height', 'Mean Wind v(hub)', 'Net AEP (MWh/yr)', 'Capacity Factor', 'Yield Delta'],
      result.hubComparison.map((h) => {
        const deltaPct = ((h.netAepMWh - baseHubAep) / baseHubAep) * 100;
        return [
          `${h.hubHeightM} m${h.hubHeightM === hubHeightM ? (isTr ? ' (Seçili)' : ' (Selected)') : ''}`,
          `${h.windSpeedMs.toFixed(2)} m/s`,
          `${fmtNum(Math.round(h.netAepMWh), language)} MWh`,
          `%${h.capacityFactorPct.toFixed(1)}`,
          `${deltaPct >= 0 ? '+' : ''}${deltaPct.toFixed(1)}%`,
        ];
      }),
      [42, 36, 40, 34, 30],
      ['left', 'right', 'right', 'right', 'right'],
      hubHighlightIdx >= 0 ? new Set([hubHighlightIdx]) : undefined
    );

    // Section 4: Hourly Net-Metering, 2x Limit, TEIAS Grid & Hybrid Matrix
    drawSectionHeading(
      isTr ? '4. Saatlik Mahsuplaşma (1 Mayıs 2026 EPDK), Şebeke ve Hibrit Matris' : '4. Hourly Net-Metering (May 2026 EPDK), Grid & Hybrid Matrix',
      isTr
        ? `5.1.c/5.1.h 2× Limiti: ${fmtNum(Math.round(result.twoXLimitMWh), language)} MWh (${result.withinTwoXLimit ? 'UYGUN' : 'LİMİT AŞIMI'}) · TEİAŞ TM: ${result.substation.name} (${result.substation.remainingMWe} MWe)`
        : `5.1.c/5.1.h 2× Limit: ${fmtNum(Math.round(result.twoXLimitMWh), language)} MWh (${result.withinTwoXLimit ? 'COMPLIANT' : 'EXCEEDED'}) · Substation: ${result.substation.name} (${result.substation.remainingMWe} MWe)`
    );

    drawTable(
      isTr
        ? ['Senaryo', 'Net Üretim', 'Saatlik Öz Tük.', 'Saatlik Kayıp', 'CAPEX', 'Geri Dönüş']
        : ['Scenario', 'Net Output', 'Hourly Self-C.', 'Hourly Loss', 'CAPEX', 'Payback'],
      result.hybridMatrix.map((row) => [
        isTr ? row.labelTr : row.labelEn,
        `${fmtNum(Math.round(row.annualGenMWh), language)} MWh`,
        `%${row.hourlySelfConsumptionPct.toFixed(1)}`,
        `-${Math.abs(row.hourlyNetMeteringLossPct).toFixed(1)}%`,
        fmtMoney(row.capexUsd, currency, true),
        formatPaybackStatus(row.paybackYears, language).text,
      ]),
      [48, 28, 28, 26, 28, 24],
      ['left', 'right', 'right', 'right', 'right', 'right'],
      new Set([0])
    );

    // Section 5: Financials, 2026 Incentives & SKDM (CBAM)
    drawSectionHeading(
      isTr ? '5. Finansal Analiz, 2026 Teşvikleri ve SKDM (CBAM)' : '5. Financial Analysis, 2026 Incentives & CBAM',
      isTr
        ? 'Yatırım maliyeti, işletme gideri, teşvik etkisi ve karbon sınır düzenleme avantajı'
        : 'Investment cost, OPEX, incentive impact and carbon border adjustment benefit'
    );

    drawTable(
      isTr ? ['Finansal / Çevresel Kalem', 'Değer', 'Açıklama'] : ['Financial / ESG Metric', 'Value', 'Notes'],
      [
        [
          isTr ? 'Türbin & Kurulum CAPEX' : 'Turbine & Turnkey CAPEX',
          fmtMoney(result.capexUsd, currency),
          zeroExportBessMode
            ? `+ BESS ${fmtMoney(result.bessCapexUsd, currency)}`
            : isTr
              ? 'Anahtar teslim tahmin'
              : 'Turnkey estimate',
        ],
        [
          isTr ? 'Teşvik Sonrası Efektif CAPEX' : 'Effective CAPEX After Incentives',
          fmtMoney(result.effectiveCapexAfterIncentiveUsd, currency),
          (result.manualIncentivePct ?? 0) > 0
            ? `${isTr ? 'Manuel Teşvik' : 'Manual Incentive'} (%${result.manualIncentivePct}: -${fmtMoney(result.ipardEstimatedGrantUsd, currency, true)})`
            : isTr
              ? 'Manuel teşvik girilmedi (%0)'
              : 'No manual incentive entered (0%)',
        ],
        [
          isTr ? 'Yıllık Brüt Elektrik Tasarrufu' : 'Annual Gross Electricity Savings',
          fmtMoney(result.annualGrossSavingsUsd, currency),
          isTr ? `Tüketim karşılama: %${coveragePct}` : `Demand coverage: ${coveragePct}%`,
        ],
        [
          isTr ? 'Yıllık Bakım & İşletme (OPEX)' : 'Annual O&M (OPEX)',
          `-${fmtMoney(result.annualOpexUsd, currency)}`,
          isTr ? 'Periyodik servis & sigorta' : 'Scheduled service & insurance',
        ],
        [
          isTr ? 'Yıllık Net Nakit Akışı (1. Yıl)' : 'Annual Net Cashflow (Year 1)',
          fmtMoney(result.annualNetCashflowUsd, currency),
          `IRR: %${result.irrPct.toFixed(1)} · NPV: ${fmtMoney(result.npv20YrUsd, currency, true)}`,
        ],
        [
          isTr ? 'SKDM (CBAM) Yıllık Karbon Avantajı' : 'Annual CBAM Carbon Benefit',
          fmtMoney(result.skdmAnnualBenefitUsd, currency),
          `${fmtNum(Math.round(result.co2OffsetTonsPerYear), language)} ${isTr ? 'ton CO₂/yıl azaltım' : 't CO₂/yr avoided'}`,
        ],
      ],
      [64, 46, 72],
      ['left', 'right', 'left'],
      new Set([4])
    );

    // Section 6: 20-Year Cashflow Ledger (2-column compact 10+10 layout so all 20 years fit cleanly!)
    drawSectionHeading(
      isTr ? '6. 20 Yıllık Nakit Akışı Tablosu' : '6. 20-Year Cashflow Ledger',
      isTr
        ? 'Yıllık net nakit akışı ve kümülatif geri dönüş projeksiyonu (Yıl 1 – Yıl 20)'
        : 'Annual net cashflow and cumulative break-even projection (Year 1 – Year 20)'
    );

    const pairedRows: string[][] = [];
    const positiveRows = new Set<number>();
    for (let i = 0; i < 10; i++) {
      const left = result.cashflow20Yr[i];
      const right = result.cashflow20Yr[i + 10];
      const leftCrossed =
        left &&
        left.cumulativeUsd >= 0 &&
        (i === 0 || (result.cashflow20Yr[i - 1]?.cumulativeUsd ?? -1) < 0);
      const rightCrossed =
        right &&
        right.cumulativeUsd >= 0 &&
        (result.cashflow20Yr[i + 9]?.cumulativeUsd ?? -1) < 0;
      if (leftCrossed || rightCrossed) {
        positiveRows.add(i);
      }
      pairedRows.push([
        left ? `${isTr ? 'Yıl' : 'Yr'} ${left.year}` : '',
        left ? fmtMoney(left.annualUsd, currency, true) : '',
        left ? fmtMoney(left.cumulativeUsd, currency, true) : '',
        right ? `${isTr ? 'Yıl' : 'Yr'} ${right.year}` : '',
        right ? fmtMoney(right.annualUsd, currency, true) : '',
        right ? fmtMoney(right.cumulativeUsd, currency, true) : '',
      ]);
    }

    drawTable(
      isTr
        ? ['Yıl', 'Yıllık Net', 'Kümülatif', 'Yıl', 'Yıllık Net', 'Kümülatif']
        : ['Year', 'Annual Net', 'Cumulative', 'Year', 'Annual Net', 'Cumulative'],
      pairedRows,
      [20, 35, 36, 20, 35, 36],
      ['left', 'right', 'right', 'left', 'right', 'right'],
      positiveRows
    );
  }

  // =========================================================================
  // OPTIONAL AI EXPLAINABLE SUMMARY (if user generated one)
  // =========================================================================
  if (aiReport) {
    drawSectionHeading(
      isTr ? 'AI Mühendislik Özeti' : 'AI Engineering Executive Brief'
    );
    const summaryLines = doc.splitTextToSize(aiReport.summary, CONTENT_W - 8);
    const bulletItems = [
      ...aiReport.strengths.slice(0, 2),
      ...(aiReport.nextStep ? [aiReport.nextStep] : []),
    ];
    const recLines = bulletItems.flatMap((r) => doc.splitTextToSize(`• ${r}`, CONTENT_W - 10));
    const boxH = Math.min(68, 11 + (summaryLines.length + recLines.length) * 4.0);
    ensureSpace(boxH + 4);
    doc.setFillColor(C_BG_SOFT[0], C_BG_SOFT[1], C_BG_SOFT[2]);
    doc.setDrawColor(C_BORDER[0], C_BORDER[1], C_BORDER[2]);
    doc.roundedRect(M, y, CONTENT_W, boxH, 2.2, 2.2, 'FD');

    setFont('normal', 7.6, C_SLATE_900);
    doc.text(summaryLines, M + 4, y + 5.5);
    const recY = y + 6.5 + summaryLines.length * 4.0;
    setFont('normal', 7.3, C_SLATE_600);
    doc.text(recLines, M + 5, recY);
    y += boxH + 5;
  }

  // =========================================================================
  // DISCLAIMER NOTE
  // =========================================================================
  ensureSpace(16);
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(253, 230, 138);
  doc.roundedRect(M, y, CONTENT_W, 13.5, 1.8, 1.8, 'FD');
  setFont('normal', 6.8, C_AMBER);
  const disclaimerText = isTr
    ? 'YATIRIM TAVSİYESİ DEĞİLDİR: Bu rapor ERA5 uydu reanaliz verileri ve IEC 61400-12-1 tabanlı ön fizibilite modelleriyle üretilen bilgilendirme amaçlı bir tahmindir. Kesin yatırım kararı öncesinde sahada direk/LiDAR rüzgar ölçümü, mikro konumlandırma ve resmi TEİAŞ/EPDK kapasite teyidi gereklidir.'
    : 'NOT INVESTMENT ADVICE: This report is an informational pre-feasibility estimate generated using ERA5 reanalysis data and IEC 61400-12-1 models. On-site wind measurement (LiDAR/met mast), certified micro-siting, and official grid capacity confirmation are required prior to any final investment decision.';
  doc.text(doc.splitTextToSize(disclaimerText, CONTENT_W - 6), M + 3, y + 4.4);

  // =========================================================================
  // PAGE FOOTERS ON EVERY PAGE
  // =========================================================================
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(C_BORDER[0], C_BORDER[1], C_BORDER[2]);
    doc.setLineWidth(0.2);
    doc.line(M, PAGE_H - 14, PAGE_W - M, PAGE_H - 14);
    setFont('normal', 6.8, C_SLATE_400);
    doc.text(
      isTr
        ? `AeroVise · Rapor ${reportId} · Yatırım Tavsiyesi Değildir · iletisim@aerovise.energy`
        : `AeroVise · Report ${reportId} · Not Investment Advice · iletisim@aerovise.energy`,
      M,
      FOOTER_Y
    );
    doc.text(
      isTr ? `Sayfa ${p} / ${totalPages}` : `Page ${p} / ${totalPages}`,
      PAGE_W - M,
      FOOTER_Y,
      { align: 'right' }
    );
  }

  return doc;
}

export function generateAnalysisPdfBytes(
  input: PdfReportInput,
  fonts?: PdfFontBundle
): Uint8Array {
  const doc = buildAnalysisPdfDocument(input, fonts);
  return new Uint8Array(doc.output('arraybuffer'));
}

// ===========================================================================
// BROWSER FONT LOADER & DOWNLOAD TRIGGER
// ===========================================================================
let cachedBrowserFonts: PdfFontBundle | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

async function loadBrowserTurkishFonts(): Promise<PdfFontBundle | undefined> {
  if (cachedBrowserFonts) return cachedBrowserFonts;
  try {
    const [regRes, boldRes] = await Promise.all([
      fetch('/fonts/DejaVuSans.ttf'),
      fetch('/fonts/DejaVuSans-Bold.ttf'),
    ]);
    if (!regRes.ok || !boldRes.ok) return undefined;
    const [regBuf, boldBuf] = await Promise.all([
      regRes.arrayBuffer(),
      boldRes.arrayBuffer(),
    ]);
    cachedBrowserFonts = {
      regularBase64: arrayBufferToBase64(regBuf),
      boldBase64: arrayBufferToBase64(boldBuf),
    };
    return cachedBrowserFonts;
  } catch {
    return undefined;
  }
}

export async function downloadAnalysisPdfReport(
  input: PdfReportInput
): Promise<{ filename: string; pageCount: number; byteLength: number }> {
  const fonts = await loadBrowserTurkishFonts();
  const doc = buildAnalysisPdfDocument(input, fonts);
  const bytes = new Uint8Array(doc.output('arraybuffer'));
  const filename = buildPdfReportFilename(input.siteTitle, input.viewMode, input.generatedAt);

  const blob = new Blob([bytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return {
    filename,
    pageCount: doc.getNumberOfPages(),
    byteLength: bytes.byteLength,
  };
}
