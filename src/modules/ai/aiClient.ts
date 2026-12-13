import type { Language } from '../../i18n/translations';
import type { CurrencyCode } from '../analysis/analysisConfig';
import type { WindAnalysisResult } from '../analysis/windPhysics';
import { AI_ENDPOINTS } from './aiConfig';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

export interface ExplainableAiReport {
  summary: string;
  strengths: string[];
  considerations: string[];
  nextStep: string;
}

export async function sendAiChatMessage(params: {
  messages: { role: 'user' | 'assistant'; content: string }[];
  context: string;
  language: Language;
}): Promise<{ reply: string; model?: string }> {
  const res = await fetch(AI_ENDPOINTS.chat, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : params.language === 'en'
          ? 'Could not reach AI assistant.'
          : 'AI asistana ulaşılamadı.'
    );
  }

  return { reply: String(data.reply ?? ''), model: data.model };
}

export async function requestAiSiteReport(params: {
  siteName: string;
  lat: number;
  lng: number;
  metrics: WindAnalysisResult | Record<string, unknown>;
  currency: CurrencyCode;
  language: Language;
}): Promise<ExplainableAiReport> {
  const res = await fetch(AI_ENDPOINTS.report, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : params.language === 'en'
          ? 'Could not generate AI report.'
          : 'AI değerlendirmesi oluşturulamadı.'
    );
  }

  return data.report as ExplainableAiReport;
}

export interface ParsedTapuData {
  province: string;
  district: string;
  neighborhood: string;
  islandNo: string;
  parcelNo: string;
  areaM2: number | null;
  landType: string;
  ownerSummary: string;
  notes: string;
}

export async function requestAiTermExplanation(params: {
  term: string;
  shortDefinition: string;
  context: string;
  language: Language;
}): Promise<{ explanation: string; model?: string }> {
  const res = await fetch(AI_ENDPOINTS.explainTerm, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      termTitle: params.term,
      term: params.term,
      shortDefinition: params.shortDefinition,
      context: params.context,
      language: params.language,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : params.language === 'en'
          ? 'Could not fetch detailed AI explanation.'
          : 'Detaylı AI açıklaması alınamadı.'
    );
  }

  return {
    explanation: String(data.explanation ?? ''),
    model: typeof data.model === 'string' ? data.model : undefined,
  };
}

export async function requestAiTapuParse(params: {
  fileName: string;
  mimeType: string;
  base64Data: string;
  language: Language;
}): Promise<ParsedTapuData> {
  const res = await fetch(AI_ENDPOINTS.parseTapu, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      typeof data?.error === 'string'
        ? data.error
        : params.language === 'en'
          ? 'Could not read the title deed document.'
          : 'Tapu belgesi okunamadı.'
    );
  }

  const raw = (data.extracted ?? data.tapu ?? {}) as Record<string, unknown>;
  const numericArea = Number(raw.areaM2);
  return {
    province: typeof raw.province === 'string' ? raw.province : '',
    district: typeof raw.district === 'string' ? raw.district : '',
    neighborhood: typeof raw.neighborhood === 'string' ? raw.neighborhood : '',
    islandNo: typeof raw.islandNo === 'string' ? raw.islandNo : '',
    parcelNo: typeof raw.parcelNo === 'string' ? raw.parcelNo : '',
    areaM2: Number.isFinite(numericArea) && numericArea > 0 ? Math.round(numericArea) : null,
    landType: typeof raw.landType === 'string' ? raw.landType : '',
    ownerSummary: typeof raw.ownerSummary === 'string' ? raw.ownerSummary : '',
    notes: typeof raw.notes === 'string' ? raw.notes : '',
  };
}

