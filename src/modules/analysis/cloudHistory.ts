import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../firebase';
import type { SubscriberProfileId } from './analysisConfig';
import type { SavedAnalysisRecord } from './analysisHistory';
import type { CustomTurbineConfig } from './customTurbine';

export interface SharedReportPayload {
  v: 1;
  siteTitle: string;
  lat: number;
  lng: number;
  turbineId: string;
  turbineCount: number;
  hubHeightM: number;
  subscriberProfileId: SubscriberProfileId;
  annualConsumptionMWh: number;
  zeroExportBessMode: boolean;
  manualIncentivePct: number;
  viewMode: 'lite' | 'pro';
  customTurbine?: CustomTurbineConfig;
}

function sanitizeDocId(id: string): string {
  const cleaned = id.replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 100);
  return cleaned.length >= 6 ? cleaned : `av-${Date.now()}`;
}

function generateShareId(): string {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function fetchCloudAnalyses(userId: string): Promise<SavedAnalysisRecord[]> {
  const colPath = `users/${userId}/analyses`;
  try {
    const q = query(
      collection(db, 'users', userId, 'analyses'),
      orderBy('updatedAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    const records: SavedAnalysisRecord[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data();
      if (typeof data.payloadJson === 'string') {
        try {
          const parsed = JSON.parse(data.payloadJson) as SavedAnalysisRecord;
          if (parsed && typeof parsed.id === 'string' && parsed.result) {
            records.push(parsed);
          }
        } catch {
          // Ignore malformed cloud payload
        }
      }
    });
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertCloudAnalysis(
  userId: string,
  record: SavedAnalysisRecord
): Promise<void> {
  const safeId = sanitizeDocId(record.id);
  const docPath = `users/${userId}/analyses/${safeId}`;
  try {
    const payloadJson = JSON.stringify({ ...record, id: safeId });
    if (payloadJson.length > 245000) return;

    const ref = doc(db, 'users', userId, 'analyses', safeId);
    const existing = await getDoc(ref);
    const title = `${record.siteTitle} · ${record.turbineCount}× ${record.turbineName}`.slice(0, 180);

    await setDoc(ref, {
      id: safeId,
      ownerId: userId,
      title,
      siteTitle: record.siteTitle.slice(0, 140),
      lat: Number(record.lat),
      lng: Number(record.lng),
      turbineId: record.turbineId.slice(0, 80),
      turbineName: record.turbineName.slice(0, 120),
      turbineCount: Math.max(1, Math.min(100, Math.round(record.turbineCount))),
      hubHeightM: Math.max(10, Math.min(260, Number(record.hubHeightM))),
      netAepMWh: Math.max(0, Number(record.result.netAepMWh) || 0),
      capacityFactorPct: Math.max(0, Math.min(100, Number(record.result.capacityFactorPct) || 0)),
      paybackYears: Math.max(
        0,
        Math.min(100, Number(record.result.paybackAfterIncentiveYears ?? record.result.paybackYears ?? 0))
      ),
      payloadJson,
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function deleteCloudAnalysis(userId: string, analysisId: string): Promise<void> {
  const safeId = sanitizeDocId(analysisId);
  const docPath = `users/${userId}/analyses/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'analyses', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

export function encodeSharePayloadToUrlParam(payload: SharedReportPayload): string {
  const json = JSON.stringify(payload);
  const utf8Bytes = new TextEncoder().encode(json);
  let binary = '';
  utf8Bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeSharePayloadFromUrlParam(encoded: string): SharedReportPayload | null {
  try {
    const normalized = encoded.replace(/-/g, '+').replace(/_/g, '/');
    const padLen = (4 - (normalized.length % 4)) % 4;
    const binary = atob(normalized + '='.repeat(padLen));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Partial<SharedReportPayload>;
    if (
      parsed &&
      parsed.v === 1 &&
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      typeof parsed.turbineId === 'string' &&
      typeof parsed.hubHeightM === 'number'
    ) {
      return {
        v: 1,
        siteTitle: typeof parsed.siteTitle === 'string' ? parsed.siteTitle.slice(0, 140) : 'Shared Site',
        lat: parsed.lat,
        lng: parsed.lng,
        turbineId: parsed.turbineId,
        turbineCount: typeof parsed.turbineCount === 'number' ? parsed.turbineCount : 1,
        hubHeightM: parsed.hubHeightM,
        subscriberProfileId: (parsed.subscriberProfileId as SubscriberProfileId) || 'industry_3shift',
        annualConsumptionMWh:
          typeof parsed.annualConsumptionMWh === 'number' ? parsed.annualConsumptionMWh : 3200,
        zeroExportBessMode: Boolean(parsed.zeroExportBessMode),
        manualIncentivePct:
          typeof parsed.manualIncentivePct === 'number' ? parsed.manualIncentivePct : 0,
        viewMode: parsed.viewMode === 'pro' ? 'pro' : 'lite',
        ...(parsed.customTurbine && typeof parsed.customTurbine === 'object'
          ? { customTurbine: parsed.customTurbine }
          : {}),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export async function createCloudSharedReport(
  userId: string,
  turbineName: string,
  payload: SharedReportPayload
): Promise<string> {
  const shareId = generateShareId();
  const docPath = `sharedReports/${shareId}`;
  try {
    const payloadJson = JSON.stringify(payload);
    await setDoc(doc(db, 'sharedReports', shareId), {
      shareId,
      ownerId: userId,
      siteTitle: payload.siteTitle.slice(0, 140),
      turbineName: turbineName.slice(0, 120),
      payloadJson,
      createdAt: serverTimestamp(),
    });
    return shareId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

export async function fetchCloudSharedReport(
  shareId: string
): Promise<SharedReportPayload | null> {
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(shareId)) return null;
  try {
    const snap = await getDoc(doc(db, 'sharedReports', shareId));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.payloadJson !== 'string') return null;
    const parsed = JSON.parse(data.payloadJson) as SharedReportPayload;
    return parsed?.v === 1 ? parsed : null;
  } catch {
    return null;
  }
}
