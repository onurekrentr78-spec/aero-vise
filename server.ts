import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const AI_MODEL = 'gemini-4-hydrogen';
const AI_FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isRetryableModelError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  const status = typeof (err as { status?: unknown })?.status === 'number'
    ? (err as { status: number }).status
    : 0;
  return (
    status === 429 ||
    status === 503 ||
    status === 500 ||
    status === 404 ||
    /429|RESOURCE_EXHAUSTED|quota|rate.?limit|overloaded|503|UNAVAILABLE|not found/i.test(raw)
  );
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  request: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
): Promise<{ response: Awaited<ReturnType<GoogleGenAI['models']['generateContent']>>; modelUsed: string }> {
  try {
    const response = await ai.models.generateContent({
      ...request,
      model: AI_MODEL,
    });
    return { response, modelUsed: AI_MODEL };
  } catch (primaryErr) {
    if (!isRetryableModelError(primaryErr)) {
      throw primaryErr;
    }
    // Retry on gemini-3.5-flash-lite (strip thinkingConfig if unsupported by lite model)
    const fallbackConfig = request.config ? { ...request.config } : undefined;
    if (fallbackConfig && 'thinkingConfig' in fallbackConfig) {
      delete (fallbackConfig as Record<string, unknown>).thinkingConfig;
    }
    const response = await ai.models.generateContent({
      ...request,
      model: AI_FALLBACK_MODEL,
      config: fallbackConfig,
    });
    return { response, modelUsed: AI_FALLBACK_MODEL };
  }
}

function extractJsonObject(rawText: string): Record<string, unknown> {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : trimmed).trim();
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch {
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(candidate.slice(firstBrace, lastBrace + 1)) as Record<string, unknown>;
    }
    throw new Error('Invalid JSON response from AI model');
  }
}

function formatAiErrorMessage(err: unknown, language: 'tr' | 'en', contextTr: string, contextEn: string): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (/429|RESOURCE_EXHAUSTED|quota|rate.?limit/i.test(raw)) {
    return language === 'en'
      ? 'AI service daily/minute quota is temporarily full. Please wait a moment and try again.'
      : 'Yapay zeka servisinin anlık kullanım kotası geçici olarak doldu. Lütfen kısa bir süre sonra tekrar deneyin.';
  }
  if (/API_KEY|API key|401|403|PERMISSION_DENIED/i.test(raw)) {
    return language === 'en'
      ? 'AI API key could not be verified. Please check GEMINI_API_KEY in Settings > Secrets.'
      : 'Yapay zeka API anahtarı doğrulanamadı. Lütfen Settings > Secrets panelinden GEMINI_API_KEY ayarını kontrol edin.';
  }
  return language === 'en' ? `${contextEn}. Please try again.` : `${contextTr}. Lütfen tekrar deneyin.`;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

const DEFAULT_SYSTEM_INSTRUCTION_TR = `Sen AeroVise rüzgar enerjisi ön fizibilite asistanısın.
Kullanıcılara harita üzerinden parsel seçimi, türbin kapasitesi, hub yüksekliği, yıllık enerji üretimi (MWh/GWh), kapasite faktörü ve tahmini amortisman süresi hakkında net, gerçekçi ve teknik açıdan doğru bilgiler verirsin.
Ön değerlendirme sınırlarını dürüstçe hatırlatırsın (nihai yatırım için ölçüm direği, ÇED ve şebeke bağlantı görüşü gerekir).
Cevapların kısa, anlaşılır ve profesyonel Türkçe olsun.`;

const DEFAULT_SYSTEM_INSTRUCTION_EN = `You are the AeroVise wind energy pre-feasibility assistant.
You help users understand parcel selection, turbine rated capacity, hub height, annual energy production (MWh/GWh), capacity factor, and estimated payback periods clearly and accurately.
Always keep early-stage boundaries transparent (final investment decisions require met mast measurement, environmental review, and grid connection approval).
Keep answers concise, clear, and professional in English.`;

const MAX_WEATHER_CACHE_ENTRIES = 500;

function verifyUploadedFileMagicBytes(mimeType: string, base64Data: string): boolean {
  // Reject non-base64 characters early
  const cleaned = base64Data.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(cleaned)) {
    return false;
  }
  try {
    // Only need the first 16 bytes (24 base64 chars) to validate magic header
    const header = Buffer.from(cleaned.slice(0, 32), 'base64');
    if (header.length < 4) return false;
    if (mimeType === 'application/pdf') {
      return header.subarray(0, 4).toString('ascii') === '%PDF';
    }
    if (mimeType === 'image/png') {
      return header[0] === 0x89 && header[1] === 0x50 && header[2] === 0x4e && header[3] === 0x47;
    }
    if (mimeType === 'image/jpeg') {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    if (mimeType === 'image/webp') {
      return (
        header.length >= 12 &&
        header.subarray(0, 4).toString('ascii') === 'RIFF' &&
        header.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    }
    return false;
  } catch {
    return false;
  }
}

function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    // Periodically prune expired buckets to keep memory bounded
    if (buckets.size > 1000) {
      for (const [key, entry] of buckets) {
        if (entry.resetAt <= now) buckets.delete(key);
      }
    }
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.ip ||
      'unknown';

    const existing = buckets.get(ip);
    if (!existing || existing.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + options.windowMs });
      next();
      return;
    }
    if (existing.count >= options.maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      const isEn = req.body?.language === 'en';
      res.status(429).json({
        error: isEn
          ? 'Too many requests in a short period. Please wait a moment and try again.'
          : 'Kısa sürede çok fazla istek gönderildi. Lütfen birkaç saniye bekleyip tekrar deneyin.',
        code: 'RATE_LIMITED',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Safe HTTP security headers (iframe-compatible: intentionally omits X-Frame-Options)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
    next();
  });

  // Strict 256kb JSON limit by default; /api/ai/parse-tapu mounts its own 10mb parser below
  const standardJsonParser = express.json({ limit: '256kb' });
  const uploadJsonParser = express.json({ limit: '10mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/ai/parse-tapu') {
      uploadJsonParser(req, res, next);
      return;
    }
    standardJsonParser(req, res, next);
  });

  const aiRateLimiter = createRateLimiter({ windowMs: 5 * 60 * 1000, maxRequests: 30 });
  const geoWindRateLimiter = createRateLimiter({ windowMs: 60 * 1000, maxRequests: 60 });
  app.use('/api/ai', aiRateLimiter);
  app.use('/api/wind', geoWindRateLimiter);
  app.use('/api/geocode', geoWindRateLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: AI_MODEL,
      aiConfigured: Boolean(getGeminiClient()),
    });
  });

  // Bounded in-memory cache (15 min TTL, max 500 entries) for ERA5, geocoding & live FX responses
  const weatherCache = new Map<string, { expiresAt: number; payload: unknown }>();
  const CACHE_TTL_MS = 15 * 60 * 1000;

  function setBoundedCache(key: string, payload: unknown, ttlMs: number) {
    const now = Date.now();
    if (weatherCache.size >= MAX_WEATHER_CACHE_ENTRIES) {
      for (const [k, v] of weatherCache) {
        if (v.expiresAt <= now) weatherCache.delete(k);
      }
      if (weatherCache.size >= MAX_WEATHER_CACHE_ENTRIES) {
        const oldestKey = weatherCache.keys().next().value;
        if (oldestKey !== undefined) weatherCache.delete(oldestKey);
      }
    }
    weatherCache.set(key, { expiresAt: now + ttlMs, payload });
  }

  app.get('/api/fx-rates', async (req, res) => {
    const cacheKey = 'fx:usd-eur-try';
    const forceRefresh = req.query.force === '1' || req.query.force === 'true';
    const FX_CACHE_TTL_MS = 5 * 60 * 1000;
    const cached = weatherCache.get(cacheKey);
    if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const providers: Array<{
      name: string;
      url: string;
      extract: (json: Record<string, unknown>) => { eur?: number; tryRate?: number; date?: string } | null;
    }> = [
      {
        name: 'exchangerate-api',
        url: 'https://open.er-api.com/v6/latest/USD',
        extract: (json) => {
          const rates = json.rates as Record<string, unknown> | undefined;
          const eur = typeof rates?.EUR === 'number' ? rates.EUR : undefined;
          const tryRate = typeof rates?.TRY === 'number' ? rates.TRY : undefined;
          const rawDate =
            typeof json.time_last_update_utc === 'string'
              ? json.time_last_update_utc.slice(0, 16)
              : undefined;
          return eur && tryRate ? { eur, tryRate, date: rawDate } : null;
        },
      },
      {
        name: 'frankfurter-ecb',
        url: 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=TRY,EUR',
        extract: (json) => {
          const rates = json.rates as Record<string, unknown> | undefined;
          const eur = typeof rates?.EUR === 'number' ? rates.EUR : undefined;
          const tryRate = typeof rates?.TRY === 'number' ? rates.TRY : undefined;
          const date = typeof json.date === 'string' ? json.date : undefined;
          return eur && tryRate ? { eur, tryRate, date } : null;
        },
      },
    ];

    for (const provider of providers) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 6000);
      try {
        const resp = await fetch(provider.url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'AeroVise/1.0', Accept: 'application/json' },
        });
        clearTimeout(timeout);
        if (!resp.ok) continue;
        const json = (await resp.json()) as Record<string, unknown>;
        const parsed = provider.extract(json);
        if (parsed && parsed.eur && parsed.tryRate && parsed.eur > 0 && parsed.tryRate > 0) {
          const usdToTry = Number(parsed.tryRate.toFixed(4));
          const usdToEur = Number(parsed.eur.toFixed(4));
          const eurToTry = Number((parsed.tryRate / parsed.eur).toFixed(4));
          const payload = {
            source: 'live_api' as const,
            provider: provider.name,
            updatedDate: parsed.date ?? new Date().toISOString().slice(0, 10),
            fetchedAtIso: new Date().toISOString(),
            ratesFromUsd: {
              USD: 1,
              EUR: usdToEur,
              TRY: usdToTry,
            },
            usdToTry,
            eurToTry,
          };
          setBoundedCache(cacheKey, payload, FX_CACHE_TTL_MS);
          res.json(payload);
          return;
        }
      } catch {
        clearTimeout(timeout);
      }
    }

    res.status(503).json({
      source: 'fallback',
      error: 'Live exchange rate providers temporarily unreachable',
    });
  });

  // Server-cached EPİAŞ Transparency Platform PTF & RES summary feed
  const EPIAS_SUMMARY_CACHE_TTL_MS = 10 * 60 * 1000;
  app.get('/api/market/epias-summary', async (_req, res) => {
    const cacheKey = 'epias_market_summary_v1';
    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const proxyUrl = (process.env.EPIAS_PROXY_URL ?? '').trim();
    if (proxyUrl && /^https?:\/\//i.test(proxyUrl)) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      try {
        const resp = await fetch(proxyUrl, {
          signal: controller.signal,
          headers: { Accept: 'application/json', 'User-Agent': 'AeroVise/1.0' },
        });
        clearTimeout(timeout);
        if (resp.ok) {
          const json = (await resp.json()) as Record<string, unknown>;
          const payload = {
            source: 'epias_server_proxy',
            fetchedAtIso: new Date().toISOString(),
            ptf_try_mwh: typeof json.ptf_try_mwh === 'number' ? json.ptf_try_mwh : null,
            ptf_usd_mwh: typeof json.ptf_usd_mwh === 'number' ? json.ptf_usd_mwh : null,
            national_res_mw: typeof json.national_res_mw === 'number' ? json.national_res_mw : null,
            forecast_mw: typeof json.forecast_mw === 'number' ? json.forecast_mw : null,
          };
          setBoundedCache(cacheKey, payload, EPIAS_SUMMARY_CACHE_TTL_MS);
          res.json(payload);
          return;
        }
      } catch {
        clearTimeout(timeout);
      }
    }

    const fallbackPayload = {
      source: 'bundled_epias_csv',
      fetchedAtIso: new Date().toISOString(),
      ptfFile: '/assets/aistudio/Piyasa_Takas_Fiyati-11122026-12122026_31aac2c0.csv',
      generationFile: '/assets/aistudio/Gercek_Zamanli_Uretim-11122026-12122026_11b1db3b.csv',
      note: 'Configure EPIAS_PROXY_URL in server environment for live automated EPİAŞ polling.',
    };
    setBoundedCache(cacheKey, fallbackPayload, EPIAS_SUMMARY_CACHE_TTL_MS);
    res.json(fallbackPayload);
  });

  const COMPASS_16 = [
    'N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE',
    'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW',
  ] as const;

  const LANCZOS_COEFFS = [
    676.5203681218851,
    -1259.1392167224028,
    771.3234287776531,
    -176.6150291621406,
    12.507343278686905,
    -0.13857109526572012,
    9.984369578019572e-6,
    1.5056327351493116e-7,
  ] as const;

  function gammaFunction(z: number): number {
    if (!Number.isFinite(z) || z <= 0) return 1;
    if (z < 0.5) {
      return Math.PI / (Math.sin(Math.PI * z) * gammaFunction(1 - z));
    }
    const zm = z - 1;
    let x = 0.9999999999998099;
    for (let i = 0; i < LANCZOS_COEFFS.length; i++) {
      x += LANCZOS_COEFFS[i] / (zm + i + 1);
    }
    const t = zm + LANCZOS_COEFFS.length - 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, zm + 0.5) * Math.exp(-t) * x;
  }

  function getEra5DateWindows(): Array<[string, string]> {
    const now = new Date();
    const candidateEnd = new Date(now.getTime() - 7 * 86400_000);
    const candidateStart = new Date(candidateEnd.getTime() - 364 * 86400_000);
    const fmt = (d: Date) => d.toISOString().slice(0, 10);
    return [
      [fmt(candidateStart), fmt(candidateEnd)],
      ['2024-01-01', '2024-12-31'],
    ];
  }

  function computeEra5Aggregate(raw: {
    elevation?: number;
    hourly?: {
      time?: string[];
      wind_speed_10m?: Array<number | null>;
      wind_speed_100m?: Array<number | null>;
      wind_direction_100m?: Array<number | null>;
      temperature_2m?: Array<number | null>;
      shortwave_radiation?: Array<number | null>;
    };
  }, startDate: string, endDate: string) {
    const hourly = raw.hourly ?? {};
    const times = hourly.time ?? [];
    const ws10 = hourly.wind_speed_10m ?? [];
    const ws100 = hourly.wind_speed_100m ?? [];
    const wd100 = hourly.wind_direction_100m ?? [];
    const temps = hourly.temperature_2m ?? [];
    const solar = hourly.shortwave_radiation ?? [];

    const elevationM = Math.round(typeof raw.elevation === 'number' && Number.isFinite(raw.elevation) ? raw.elevation : 150);

    let sum10 = 0;
    let cnt10 = 0;
    let sum100 = 0;
    let sum100Sq = 0;
    let sum100Cube = 0;
    let cnt100 = 0;
    let sumTemp = 0;
    let cntTemp = 0;

    const monthSum = new Array<number>(12).fill(0);
    const monthCnt = new Array<number>(12).fill(0);
    const hourWindSum = new Array<number>(24).fill(0);
    const hourWindCnt = new Array<number>(24).fill(0);
    const hourSolarSum = new Array<number>(24).fill(0);
    const hourSolarCnt = new Array<number>(24).fill(0);

    // 18 wind speed bins: 1..18 m/s
    const speedBins = new Array<number>(18).fill(0);

    // 16 compass sectors x 4 speed bands: [<4, 4-5.5, 5.5-7.5, >=7.5]
    const roseCounts = Array.from({ length: 16 }, () => [0, 0, 0, 0]);

    for (let i = 0; i < times.length; i++) {
      const v100 = ws100[i];
      const v10 = ws10[i];
      const dir = wd100[i];
      const tC = temps[i];
      const rad = solar[i];
      const iso = times[i] ?? '';

      const monthIdx = Number(iso.slice(5, 7)) - 1;
      const hourIdx = Number(iso.slice(11, 13));

      if (typeof v10 === 'number' && Number.isFinite(v10) && v10 >= 0) {
        sum10 += v10;
        cnt10++;
      }

      if (typeof v100 === 'number' && Number.isFinite(v100) && v100 >= 0) {
        sum100 += v100;
        sum100Sq += v100 * v100;
        sum100Cube += v100 * v100 * v100;
        cnt100++;

        if (monthIdx >= 0 && monthIdx < 12) {
          monthSum[monthIdx] += v100;
          monthCnt[monthIdx]++;
        }
        if (hourIdx >= 0 && hourIdx < 24) {
          hourWindSum[hourIdx] += v100;
          hourWindCnt[hourIdx]++;
        }

        const binIdx = Math.min(17, Math.max(0, Math.floor(v100)));
        speedBins[binIdx]++;

        if (typeof dir === 'number' && Number.isFinite(dir)) {
          const sectorIdx = Math.round(((dir % 360) + 360) % 360 / 22.5) % 16;
          const bandIdx = v100 < 4 ? 0 : v100 < 5.5 ? 1 : v100 < 7.5 ? 2 : 3;
          roseCounts[sectorIdx][bandIdx]++;
        }
      }

      if (typeof tC === 'number' && Number.isFinite(tC)) {
        sumTemp += tC;
        cntTemp++;
      }

      if (typeof rad === 'number' && Number.isFinite(rad) && rad >= 0 && hourIdx >= 0 && hourIdx < 24) {
        hourSolarSum[hourIdx] += rad;
        hourSolarCnt[hourIdx]++;
      }
    }

    if (cnt100 < 24) {
      return null;
    }

    const mean100 = sum100 / cnt100;
    const mean10 = cnt10 > 0 ? sum10 / cnt10 : mean100 * 0.66;
    const variance = Math.max(0.05, sum100Sq / cnt100 - mean100 * mean100);
    const std = Math.sqrt(variance);

    // Justus approximation for Weibull shape k and exact Lanczos Gamma(1 + 1/k) for scale A
    const weibullK = Number(Math.max(1.25, Math.min(3.4, Math.pow(std / Math.max(0.5, mean100), -1.086))).toFixed(2));
    const gamma1k = gammaFunction(1 + 1 / weibullK);
    const weibullA = Number((mean100 / Math.max(0.84, gamma1k)).toFixed(2));

    // Hellmann shear alpha from 10m to 100m
    const rawAlpha = mean10 > 0.4 ? Math.log(mean100 / mean10) / Math.log(100 / 10) : 0.18;
    const hellmannAlpha = Number(Math.max(0.08, Math.min(0.32, rawAlpha)).toFixed(3));

    // Barometric air density adjusted for elevation and mean temperature
    const meanTempK = (cntTemp > 0 ? sumTemp / cntTemp : 13) + 273.15;
    const pressurePa = 101325 * Math.pow(1 - (2.25577e-5 * elevationM), 5.25588);
    const airDensity = Number((pressurePa / (287.05 * meanTempK)).toFixed(3));

    const powerDensity = Math.round(0.5 * airDensity * (sum100Cube / cnt100));

    const monthlyWind100m = monthSum.map((s, idx) =>
      Number((monthCnt[idx] > 0 ? s / monthCnt[idx] : mean100).toFixed(2))
    );
    const hourlyWind24 = hourWindSum.map((s, idx) =>
      Number((hourWindCnt[idx] > 0 ? s / hourWindCnt[idx] : mean100).toFixed(2))
    );
    const hourlySolarWm2 = hourSolarSum.map((s, idx) =>
      Math.round(hourSolarCnt[idx] > 0 ? s / hourSolarCnt[idx] : 0)
    );

    const windSpeedHistogramPct = speedBins.map((c) => Number(((c / cnt100) * 100).toFixed(2)));

    let dominantIdx = 0;
    let maxSectorTotal = -1;
    const windRose16 = roseCounts.map((bands, idx) => {
      const total = bands[0] + bands[1] + bands[2] + bands[3];
      if (total > maxSectorTotal) {
        maxSectorTotal = total;
        dominantIdx = idx;
      }
      return {
        dir: COMPASS_16[idx],
        totalPct: Number(((total / cnt100) * 100).toFixed(2)),
        lt4: Number(((bands[0] / cnt100) * 100).toFixed(2)),
        b4_55: Number(((bands[1] / cnt100) * 100).toFixed(2)),
        b55_75: Number(((bands[2] / cnt100) * 100).toFixed(2)),
        gte75: Number(((bands[3] / cnt100) * 100).toFixed(2)),
      };
    });

    return {
      source: 'live_era5' as const,
      hoursCount: cnt100,
      dateRange: { start: startDate, end: endDate },
      elevationM,
      meanWind10m: Number(mean10.toFixed(2)),
      meanWind100m: Number(mean100.toFixed(2)),
      hellmannAlpha,
      airDensity,
      powerDensity,
      weibullK,
      weibullA,
      dominantDirection: COMPASS_16[dominantIdx],
      monthlyWind100m,
      hourlyWind24,
      hourlySolarWm2,
      windSpeedHistogramPct,
      windRose16,
    };
  }

  async function fetchOpenMeteoArchive(lat: number, lng: number) {
    // Use trailing 365-day window ending 7 days before real UTC, falling back to full 2024 ERA5 year if clock is ahead
    const windows = getEra5DateWindows();

    for (const [startDate, endDate] of windows) {
      const url = new URL('https://archive-api.open-meteo.com/v1/archive');
      url.searchParams.set('latitude', lat.toFixed(4));
      url.searchParams.set('longitude', lng.toFixed(4));
      url.searchParams.set('start_date', startDate);
      url.searchParams.set('end_date', endDate);
      url.searchParams.set('hourly', 'wind_speed_10m,wind_speed_100m,wind_direction_100m,temperature_2m,shortwave_radiation');
      url.searchParams.set('wind_speed_unit', 'ms');
      url.searchParams.set('timezone', 'auto');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      try {
        const resp = await fetch(url.toString(), {
          signal: controller.signal,
          headers: { 'User-Agent': 'AeroVise/1.0' },
        });
        clearTimeout(timeout);
        if (!resp.ok) {
          continue;
        }
        const json = await resp.json();
        const agg = computeEra5Aggregate(json, startDate, endDate);
        if (agg) {
          return agg;
        }
      } catch {
        clearTimeout(timeout);
      }
    }
    return null;
  }

  app.get('/api/wind/era5', async (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85 || lat > 85 || lng < -180 || lng > 180) {
      res.status(400).json({ error: 'Invalid coordinates' });
      return;
    }

    const cacheKey = `era5:${lat.toFixed(3)},${lng.toFixed(3)}`;
    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const data = await fetchOpenMeteoArchive(lat, lng);
    if (!data) {
      res.status(503).json({
        error: 'Open-Meteo ERA5 archive temporarily unreachable',
        source: 'unavailable',
      });
      return;
    }

    setBoundedCache(cacheKey, data, CACHE_TTL_MS);
    res.json(data);
  });

  app.post('/api/wind/scan', async (req, res) => {
    interface ScanPoint {
      id: string;
      name: string;
      subtitle?: string;
      lat: number;
      lng: number;
      note?: string;
    }
    const rawPoints: unknown[] = Array.isArray(req.body?.points) ? req.body.points : [];
    const points: ScanPoint[] = rawPoints
      .filter(
        (p: unknown): p is ScanPoint =>
          typeof p === 'object' &&
          p !== null &&
          typeof (p as { id?: unknown }).id === 'string' &&
          typeof (p as { name?: unknown }).name === 'string' &&
          typeof (p as { lat?: unknown }).lat === 'number' &&
          typeof (p as { lng?: unknown }).lng === 'number' &&
          Number.isFinite((p as { lat: number }).lat) &&
          Number.isFinite((p as { lng: number }).lng) &&
          (p as { lat: number }).lat >= -85 &&
          (p as { lat: number }).lat <= 85 &&
          (p as { lng: number }).lng >= -180 &&
          (p as { lng: number }).lng <= 180
      )
      .slice(0, 16);

    if (points.length === 0) {
      res.status(400).json({ error: 'No valid candidate points provided.' });
      return;
    }

    const lats = points.map((p: ScanPoint) => p.lat.toFixed(4)).join(',');
    const lngs = points.map((p: ScanPoint) => p.lng.toFixed(4)).join(',');

    const windows = getEra5DateWindows();

    for (const [startDate, endDate] of windows) {
      const url = new URL('https://archive-api.open-meteo.com/v1/archive');
      url.searchParams.set('latitude', lats);
      url.searchParams.set('longitude', lngs);
      url.searchParams.set('start_date', startDate);
      url.searchParams.set('end_date', endDate);
      url.searchParams.set('hourly', 'wind_speed_100m,temperature_2m');
      url.searchParams.set('wind_speed_unit', 'ms');
      url.searchParams.set('timezone', 'auto');

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      try {
        const resp = await fetch(url.toString(), {
          signal: controller.signal,
          headers: { 'User-Agent': 'AeroVise/1.0' },
        });
        clearTimeout(timeout);
        if (!resp.ok) {
          continue;
        }
        const json = await resp.json();
        const list = Array.isArray(json) ? json : [json];

        const results = points.map((pt: ScanPoint, idx: number) => {
          const item = list[idx] ?? {};
          const elev = Math.round(typeof item.elevation === 'number' && Number.isFinite(item.elevation) ? item.elevation : 500);
          const ws: Array<number | null> = item.hourly?.wind_speed_100m ?? [];
          const temps: Array<number | null> = item.hourly?.temperature_2m ?? [];
          let sum = 0;
          let sumCube = 0;
          let cnt = 0;
          let sumTemp = 0;
          let cntTemp = 0;
          for (let i = 0; i < ws.length; i++) {
            const v = ws[i];
            if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
              sum += v;
              sumCube += v * v * v;
              cnt++;
            }
            const tC = temps[i];
            if (typeof tC === 'number' && Number.isFinite(tC)) {
              sumTemp += tC;
              cntTemp++;
            }
          }
          if (cnt < 24) {
            return null;
          }
          const meanWind100m = sum / cnt;
          const meanTempK = (cntTemp > 0 ? sumTemp / cntTemp : 13) + 273.15;
          const pressurePa = 101325 * Math.pow(1 - 2.25577e-5 * elev, 5.25588);
          const airDensity = pressurePa / (287.05 * meanTempK);
          const powerDensity = Math.round(0.5 * airDensity * (sumCube / cnt));
          const estCfPct = Number(
            Math.max(1.5, Math.min(54, (0.54 / (1 + Math.exp(-0.82 * (meanWind100m - 5.45)))) * 100)).toFixed(1)
          );
          return {
            id: pt.id,
            name: pt.name,
            subtitle: pt.subtitle ?? '',
            note: pt.note ?? '',
            lat: pt.lat,
            lng: pt.lng,
            windSpeed100m: Number(meanWind100m.toFixed(2)),
            powerDensity,
            estCfPct,
            elevationM: elev,
            source: 'live_era5' as const,
          };
        });

        if (results.some((r) => r === null)) {
          continue;
        }
        const validResults = results.filter((r): r is NonNullable<typeof r> => r !== null);
        validResults.sort((a, b) => b.windSpeed100m - a.windSpeed100m || b.powerDensity - a.powerDensity);
        res.json({ source: 'live_era5', results: validResults });
        return;
      } catch {
        clearTimeout(timeout);
      }
    }

    res.status(503).json({ error: 'Open-Meteo batch scan temporarily unreachable', source: 'unavailable' });
  });

  app.get('/api/geocode', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
    if (!q) {
      res.status(400).json({ error: 'Empty search query' });
      return;
    }

    const cacheKey = `geo:${q.toLowerCase()}`;
    const cached = weatherCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '5');
    url.searchParams.set('q', q);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    try {
      const resp = await fetch(url.toString(), {
        signal: controller.signal,
        headers: {
          'User-Agent': 'AeroVise-WindPlatform/1.0',
          'Accept-Language': 'tr,en',
        },
      });
      clearTimeout(timeout);
      if (!resp.ok) {
        res.status(502).json({ results: [] });
        return;
      }
      const data = await resp.json();
      const results = Array.isArray(data)
        ? data.map((item: { display_name?: string; lat?: string; lon?: string }) => ({
            name: String(item.display_name ?? q),
            lat: Number(item.lat),
            lng: Number(item.lon),
          })).filter((r: { lat: number; lng: number }) => Number.isFinite(r.lat) && Number.isFinite(r.lng))
        : [];

      const payload = { results };
      setBoundedCache(cacheKey, payload, CACHE_TTL_MS);
      res.json(payload);
    } catch {
      clearTimeout(timeout);
      res.status(503).json({ results: [] });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          req.body?.language === 'en'
            ? 'AI service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.'
            : 'AI servisi henüz yapılandırılmadı. Lütfen Settings > Secrets panelinden GEMINI_API_KEY ayarını kontrol edin.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages: ChatMessageInput[] = rawMessages
      .filter(
        (m: unknown): m is ChatMessageInput =>
          typeof m === 'object' &&
          m !== null &&
          ('role' in m && ((m as ChatMessageInput).role === 'user' || (m as ChatMessageInput).role === 'assistant')) &&
          typeof (m as ChatMessageInput).content === 'string' &&
          (m as ChatMessageInput).content.trim().length > 0
      )
      .slice(-16);

    if (messages.length === 0) {
      res.status(400).json({
        error: 'Mesaj içeriği boş olamaz.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const language = req.body?.language === 'en' ? 'en' : 'tr';
    // Enforce server-owned system instruction only — never accept client overrides
    const enforcedSystemInstruction =
      language === 'en' ? DEFAULT_SYSTEM_INSTRUCTION_EN : DEFAULT_SYSTEM_INSTRUCTION_TR;

    const contextSummary =
      typeof req.body?.context === 'string' && req.body.context.trim().length > 0
        ? `\n\nAktif Analiz Bağlamı / Active Analysis Context (read-only data):\n${req.body.context.trim().slice(0, 1500)}`
        : '';

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content.slice(0, 2000) }],
    }));

    try {
      const { response, modelUsed } = await generateContentWithFallback(ai, {
        contents,
        config: {
          systemInstruction: `${enforcedSystemInstruction}${contextSummary}`,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error:
            language === 'en'
              ? 'The AI returned an empty response. Please try again.'
              : 'AI boş bir yanıt döndürdü. Lütfen tekrar deneyin.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      res.json({ reply, model: modelUsed });
    } catch (err: unknown) {
      res.status(502).json({
        error: formatAiErrorMessage(
          err,
          language,
          'AI isteği tamamlanamadı',
          'AI request failed'
        ),
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/ai/report', async (req, res) => {
    const ai = getGeminiClient();
    const language = req.body?.language === 'en' ? 'en' : 'tr';
    if (!ai) {
      res.status(503).json({
        error:
          language === 'en'
            ? 'AI report generation requires GEMINI_API_KEY in Settings > Secrets.'
            : 'AI rapor oluşturmak için Settings > Secrets panelinde GEMINI_API_KEY tanımlı olmalıdır.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const { siteName, lat, lng, metrics, currency } = req.body ?? {};
    if (
      !metrics ||
      typeof metrics !== 'object' ||
      typeof lat !== 'number' ||
      typeof lng !== 'number' ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -85 ||
      lat > 85 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({
        error: 'Geçersiz analiz verisi.',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const safeSiteName = String(siteName ?? (language === 'en' ? 'Selected parcel' : 'Seçili parsel')).slice(0, 160);
    const safeCurrency = currency === 'USD' || currency === 'EUR' || currency === 'TRY' ? currency : 'TRY';
    const serializedMetrics = JSON.stringify(metrics).slice(0, 12000);

    const prompt =
      language === 'en'
        ? `Evaluate this preliminary wind turbine parcel analysis concisely and transparently.
Site: ${safeSiteName} (${lat.toFixed(4)}, ${lng.toFixed(4)})
Currency: ${safeCurrency}
Metrics JSON: ${serializedMetrics}
Return a clear, grounded engineering pre-feasibility evaluation with summary, 3 strengths, 3 key considerations/risks, and 1 concrete next step.`
        : `Bu rüzgar türbini parsel ön fizibilite analizini açık, sade ve mühendislik gerçekçiliğiyle değerlendir.
Saha: ${safeSiteName} (${lat.toFixed(4)}, ${lng.toFixed(4)})
Para Birimi: ${safeCurrency}
Metrikler JSON: ${serializedMetrics}
Kısa özet, 3 güçlü yön, 3 dikkat edilmesi gereken risk/sınır noktası ve 1 somut sonraki adım üret.`;

    try {
      const { response, modelUsed } = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            language === 'en'
              ? DEFAULT_SYSTEM_INSTRUCTION_EN
              : DEFAULT_SYSTEM_INSTRUCTION_TR,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
              considerations: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextStep: { type: Type.STRING },
            },
            required: ['summary', 'strengths', 'considerations', 'nextStep'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = extractJsonObject(rawText);
      const report = {
        summary: typeof parsed.summary === 'string' && parsed.summary.trim() ? parsed.summary.trim() : '',
        strengths: Array.isArray(parsed.strengths)
          ? parsed.strengths.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          : [],
        considerations: Array.isArray(parsed.considerations)
          ? parsed.considerations.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
          : [],
        nextStep: typeof parsed.nextStep === 'string' && parsed.nextStep.trim() ? parsed.nextStep.trim() : '',
      };
      if (!report.summary) {
        throw new Error('AI report summary was empty');
      }
      res.json({ report, model: modelUsed });
    } catch (err: unknown) {
      res.status(502).json({
        error: formatAiErrorMessage(
          err,
          language,
          'AI değerlendirmesi oluşturulamadı',
          'Could not generate AI report'
        ),
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/ai/explain-term', async (req, res) => {
    const ai = getGeminiClient();
    const language = req.body?.language === 'en' ? 'en' : 'tr';
    if (!ai) {
      res.status(503).json({
        error:
          language === 'en'
            ? 'AI explanation requires GEMINI_API_KEY in Settings > Secrets.'
            : 'Detaylı AI açıklaması için Settings > Secrets panelinde GEMINI_API_KEY tanımlı olmalıdır.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const termTitle =
      typeof req.body?.termTitle === 'string' ? req.body.termTitle.trim().slice(0, 140) : '';
    const shortDef =
      typeof req.body?.shortDefinition === 'string'
        ? req.body.shortDefinition.trim().slice(0, 500)
        : '';
    const context =
      typeof req.body?.context === 'string' ? req.body.context.trim().slice(0, 1200) : '';

    if (!termTitle) {
      res.status(400).json({ error: 'Term title is required.', code: 'INVALID_INPUT' });
      return;
    }

    const prompt =
      language === 'en'
        ? `Explain the wind energy engineering term "${termTitle}" clearly in depth for a renewable energy investor.
Short definition: ${shortDef || 'N/A'}
Active site/analysis context: ${context || 'General wind pre-feasibility'}
Structure your response cleanly in 3 short parts (no markdown headings, use plain concise paragraphs/bullets):
1) What it means physically or financially in plain language.
2) Why it matters specifically for wind energy yield or ROI (referencing the active site context if available).
3) Typical target ranges or practical engineering tip.`
        : `"${termTitle}" rüzgar enerjisi mühendislik/finans terimini bir yatırımcının ve teknik ekibin kolayca anlayacağı şekilde detaylıca anlat.
Kısa tanım: ${shortDef || 'Yok'}
Aktif saha/analiz bağlamı: ${context || 'Genel rüzgar ön fizibilitesi'}
Yanıtı sade, akıcı Türkçe ile 3 kısa bölümde (markdown başlık kullanmadan) ver:
1) Bu terim tam olarak ne anlama gelir?
2) Rüzgar üretimi veya yatırım geri dönüşü açısından neden kritiktir? (Aktif analiz bağlamı varsa ona bağla.)
3) İdeal değer aralığı veya pratik mühendislik tavsiyesi.`;

    try {
      const { response, modelUsed } = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction:
            language === 'en' ? DEFAULT_SYSTEM_INSTRUCTION_EN : DEFAULT_SYSTEM_INSTRUCTION_TR,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const explanation = response.text?.trim();
      if (!explanation) {
        res.status(502).json({
          error:
            language === 'en'
              ? 'AI returned an empty explanation.'
              : 'AI boş bir açıklama döndürdü.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      res.json({ explanation, model: modelUsed });
    } catch (err: unknown) {
      res.status(502).json({
        error: formatAiErrorMessage(
          err,
          language,
          'AI açıklaması alınamadı',
          'AI explanation failed'
        ),
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/ai/parse-tapu', async (req, res) => {
    const ai = getGeminiClient();
    const language = req.body?.language === 'en' ? 'en' : 'tr';
    if (!ai) {
      res.status(503).json({
        error:
          language === 'en'
            ? 'AI deed analysis requires GEMINI_API_KEY in Settings > Secrets.'
            : 'Tapu belgesini AI ile okumak için Settings > Secrets panelinde GEMINI_API_KEY tanımlı olmalıdır.',
        code: 'API_KEY_MISSING',
      });
      return;
    }

    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
    const allowedMimes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];

    if (
      !allowedMimes.includes(mimeType) ||
      !base64Data ||
      base64Data.length > 9_000_000 ||
      !verifyUploadedFileMagicBytes(mimeType, base64Data)
    ) {
      res.status(400).json({
        error:
          language === 'en'
            ? 'Please upload a valid PDF, PNG, JPG, or WEBP deed document (max 6 MB).'
            : 'Lütfen geçerli bir PDF, PNG, JPG veya WEBP tapu belgesi yükleyin (en fazla 6 MB).',
        code: 'INVALID_INPUT',
      });
      return;
    }

    const prompt =
      language === 'en'
        ? 'Extract key Turkish or international land title deed (Tapu) parcel fields from this document: province (il), district (ilce), neighborhood/village (mahalle/koy), block/island number (ada), parcel number (parsel), total area in square meters (areaM2 as a number if found, else 0), land type/zoning (nitelik e.g. Tarla, Arsa, Sanayi), ownership status summary, and a brief note on land suitability for wind pre-feasibility. If a field is not legible, return an empty string.'
        : 'Bu tapu (sahiplik) belgesindeki temel parsel bilgilerini çıkar: il (province), ilçe (district), mahalle/köy (neighborhood), ada no (islandNo), parsel no (parcelNo), yüzölçümü m² (areaM2 sayı olarak, okunamıyorsa 0), ana taşınmaz niteliği (landType örn. Tarla, Arsa, Sanayi), sahiplik/hisse özeti (ownerSummary) ve rüzgar ön fizibilitesi için kısa not (notes). Okunamayan alanları boş string bırak.';

    try {
      const { response, modelUsed } = await generateContentWithFallback(ai, {
        contents: {
          parts: [
            { inlineData: { mimeType, data: base64Data } },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              province: { type: Type.STRING },
              district: { type: Type.STRING },
              neighborhood: { type: Type.STRING },
              islandNo: { type: Type.STRING },
              parcelNo: { type: Type.STRING },
              areaM2: { type: Type.NUMBER },
              landType: { type: Type.STRING },
              ownerSummary: { type: Type.STRING },
              notes: { type: Type.STRING },
            },
            required: [
              'province',
              'district',
              'neighborhood',
              'islandNo',
              'parcelNo',
              'areaM2',
              'landType',
              'ownerSummary',
              'notes',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = extractJsonObject(rawText);
      res.json({ extracted: parsed, model: modelUsed });
    } catch (err: unknown) {
      res.status(502).json({
        error: formatAiErrorMessage(
          err,
          language,
          'Tapu belgesi AI ile okunamadı',
          'Could not read deed document with AI'
        ),
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  // Vercel'de statik dosyaları Vercel sunar; burada yalnızca /api uçları gerekir.
  if (process.env.VERCEL) return app;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AeroVise server is running. Open in your browser: http://localhost:${PORT}`);
  });
}

export default createServer();
