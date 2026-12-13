import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { requestAiTapuParse } from '../ai/aiClient';
import { TermHelpButton } from './TermHelpButton';

export interface TapuDocumentState {
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  previewUrl: string | null;
  base64Data: string | null;
  province: string;
  district: string;
  neighborhood: string;
  islandNo: string;
  parcelNo: string;
  areaM2: string;
  landType: string;
  ownerSummary: string;
  notes: string;
  aiParsed: boolean;
}

export const EMPTY_TAPU_STATE: TapuDocumentState = {
  fileName: '',
  mimeType: '',
  fileSizeBytes: 0,
  previewUrl: null,
  base64Data: null,
  province: '',
  district: '',
  neighborhood: '',
  islandNo: '',
  parcelNo: '',
  areaM2: '',
  landType: '',
  ownerSummary: '',
  notes: '',
  aiParsed: false,
};

const MAX_FILE_BYTES = 6 * 1024 * 1024; // 6 MB
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('File read error'));
    reader.readAsDataURL(file);
  });
}

interface TapuUploadCardProps {
  language: 'tr' | 'en';
  tapu: TapuDocumentState;
  onChange: (next: TapuDocumentState) => void;
}

export function TapuUploadCard({ language, tapu, onChange }: TapuUploadCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successNote, setSuccessNote] = useState<string | null>(null);

  const hasFile = Boolean(tapu.fileName);

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setSuccessNote(null);

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      setError(
        language === 'tr'
          ? 'Yalnızca PDF, PNG, JPG veya WEBP formatında tapu belgesi yükleyebilirsiniz.'
          : 'Only PDF, PNG, JPG, or WEBP title deed files are supported.'
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError(
        language === 'tr'
          ? 'Dosya boyutu en fazla 6 MB olabilir.'
          : 'File size must be 6 MB or smaller.'
      );
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      const commaIdx = dataUrl.indexOf(',');
      const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      const isImage = file.type.startsWith('image/');

      onChange({
        ...tapu,
        fileName: file.name,
        mimeType: file.type,
        fileSizeBytes: file.size,
        previewUrl: isImage ? dataUrl : null,
        base64Data,
        aiParsed: false,
      });
    } catch {
      setError(
        language === 'tr' ? 'Tapu dosyası okunamadı.' : 'Could not read the selected file.'
      );
    }
  };

  const handleAiParse = async () => {
    if (!tapu.base64Data || !tapu.mimeType || parsing) return;
    setParsing(true);
    setError(null);
    setSuccessNote(null);
    try {
      const parsed = await requestAiTapuParse({
        fileName: tapu.fileName,
        mimeType: tapu.mimeType,
        base64Data: tapu.base64Data,
        language,
      });

      onChange({
        ...tapu,
        province: parsed.province || tapu.province,
        district: parsed.district || tapu.district,
        neighborhood: parsed.neighborhood || tapu.neighborhood,
        islandNo: parsed.islandNo || tapu.islandNo,
        parcelNo: parsed.parcelNo || tapu.parcelNo,
        areaM2: parsed.areaM2 !== null ? String(parsed.areaM2) : tapu.areaM2,
        landType: parsed.landType || tapu.landType,
        ownerSummary: parsed.ownerSummary || tapu.ownerSummary,
        notes: parsed.notes || tapu.notes,
        aiParsed: true,
      });

      setSuccessNote(
        language === 'tr'
          ? 'Tapu bilgileri yapay zeka ile okundu. Aşağıdaki alanları kontrol edip düzenleyebilirsiniz.'
          : 'Title deed details extracted with AI. Review or edit the fields below.'
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : language === 'tr'
            ? 'Tapu belgesi AI ile okunamadı.'
            : 'Could not extract details with AI.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleClear = () => {
    setError(null);
    setSuccessNote(null);
    onChange(EMPTY_TAPU_STATE);
  };

  const updateField = (key: keyof TapuDocumentState, value: string) => {
    onChange({ ...tapu, [key]: value });
  };

  return (
    <section
      className="rounded-2xl bg-white dark:bg-[#0d192b] border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-4"
      data-testid="tapu-upload-card"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-sky-950/60 border border-cyan-200/80 dark:border-sky-800/70 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                {language === 'tr'
                  ? 'Tapu (Sahiplik) Belgesi Yükle'
                  : 'Upload Title Deed (Ownership Document)'}
              </h2>
              <TermHelpButton termId="tapu_deed" />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {language === 'tr'
                ? 'PDF, PNG, JPG veya WEBP (maks. 6 MB) — İsteğe bağlı olarak AI ile otomatik okuyabilirsiniz.'
                : 'PDF, PNG, JPG or WEBP (max 6 MB) — Optionally extract parcel fields with AI.'}
            </p>
          </div>
        </div>

        {hasFile && (
          <button
            type="button"
            onClick={handleClear}
            data-testid="tapu-remove-btn"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900/70 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === 'tr' ? 'Belgeyi Kaldır' : 'Remove File'}</span>
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp,.pdf,.png,.jpg,.jpeg,.webp"
        onChange={(e) => {
          void handleFileSelect(e.target.files?.[0]);
          e.target.value = '';
        }}
        className="sr-only"
        aria-label={language === 'tr' ? 'Tapu belgesi seç' : 'Select title deed file'}
        data-testid="tapu-upload-input"
      />

      {!hasFile ? (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void handleFileSelect(e.dataTransfer.files?.[0]);
          }}
          className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 px-4 py-5 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                {language === 'tr'
                  ? 'Tapu belgesini sürükleyip bırakın veya dosya seçin'
                  : 'Drag & drop your title deed here or browse a file'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {language === 'tr'
                  ? 'Ada, parsel, yüzölçümü ve nitelik bilgileri analiz özetinize işlenir.'
                  : 'Block, parcel, area, and land classification attach to your feasibility summary.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            data-testid="tapu-browse-btn"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{language === 'tr' ? 'Tapu Belgesi Seç' : 'Choose Deed File'}</span>
          </button>
        </div>
      ) : (
        <div
          className="rounded-xl border border-cyan-200/80 dark:border-sky-800/70 bg-cyan-50/40 dark:bg-sky-950/25 p-3.5 flex flex-wrap items-center justify-between gap-3"
          data-testid="tapu-file-summary"
        >
          <div className="flex items-center gap-3 min-w-0">
            {tapu.previewUrl ? (
              <img
                src={tapu.previewUrl}
                alt={tapu.fileName}
                className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                {tapu.mimeType === 'application/pdf' ? (
                  <FileText className="w-5 h-5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                ) : (
                  <ImageIcon className="w-5 h-5 text-[#08829c] dark:text-sky-400" aria-hidden="true" />
                )}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {tapu.fileName}
              </p>
              <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                {formatFileSize(tapu.fileSizeBytes)} · {tapu.mimeType.split('/')[1]?.toUpperCase()}
                {tapu.aiParsed && (
                  <span className="ml-2 inline-flex items-center gap-1 font-sans text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    {language === 'tr' ? 'AI Okundu' : 'AI Parsed'}
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#08829c]/60 cursor-pointer"
            >
              {language === 'tr' ? 'Değiştir' : 'Replace'}
            </button>
            <button
              type="button"
              onClick={handleAiParse}
              disabled={parsing || !tapu.base64Data}
              data-testid="tapu-ai-parse-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#08829c] hover:bg-[#066b80] disabled:opacity-60 dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {parsing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {parsing
                  ? language === 'tr'
                    ? 'Tapu Okunuyor...'
                    : 'Reading Deed...'
                  : language === 'tr'
                    ? 'Tapuyu AI ile Oku'
                    : 'Read Deed with AI'}
              </span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </p>
      )}
      {successNote && (
        <p role="status" className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
          {successNote}
        </p>
      )}

      {/* Editable Parcel / Ownership Metadata Fields */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <div>
          <label
            htmlFor="tapu-province"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            {language === 'tr' ? 'İl' : 'Province'}
          </label>
          <input
            id="tapu-province"
            type="text"
            value={tapu.province}
            onChange={(e) => updateField('province', e.target.value)}
            placeholder={language === 'tr' ? 'Örn: Ankara' : 'e.g. Ankara'}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
          />
        </div>

        <div>
          <label
            htmlFor="tapu-district"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            {language === 'tr' ? 'İlçe' : 'District'}
          </label>
          <input
            id="tapu-district"
            type="text"
            value={tapu.district}
            onChange={(e) => updateField('district', e.target.value)}
            placeholder={language === 'tr' ? 'Örn: Polatlı' : 'e.g. Polatli'}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
          />
        </div>

        <div>
          <label
            htmlFor="tapu-island"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            {language === 'tr' ? 'Ada No' : 'Block No'}
          </label>
          <input
            id="tapu-island"
            type="text"
            value={tapu.islandNo}
            onChange={(e) => updateField('islandNo', e.target.value)}
            placeholder="104"
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
          />
        </div>

        <div>
          <label
            htmlFor="tapu-parcel"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            {language === 'tr' ? 'Parsel No' : 'Parcel No'}
          </label>
          <input
            id="tapu-parcel"
            type="text"
            value={tapu.parcelNo}
            onChange={(e) => updateField('parcelNo', e.target.value)}
            placeholder="12"
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
          />
        </div>

        <div>
          <label
            htmlFor="tapu-area"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            {language === 'tr' ? 'Yüzölçümü (m²)' : 'Area (m²)'}
          </label>
          <input
            id="tapu-area"
            type="number"
            min={0}
            value={tapu.areaM2}
            onChange={(e) => updateField('areaM2', e.target.value)}
            placeholder="45000"
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
          />
        </div>

        <div>
          <label
            htmlFor="tapu-landtype"
            className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1"
          >
            {language === 'tr' ? 'Nitelik' : 'Land Type'}
          </label>
          <input
            id="tapu-landtype"
            type="text"
            value={tapu.landType}
            onChange={(e) => updateField('landType', e.target.value)}
            placeholder={language === 'tr' ? 'Tarla / Sanayi' : 'Field / Ind.'}
            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-[#08829c]"
          />
        </div>
      </div>

      <p className="text-[11px] text-slate-500 dark:text-slate-400 pt-1">
        {language === 'tr'
          ? 'KVKK Bilgilendirmesi: Yüklediğiniz tapu belgesi yalnızca ada/parsel bilgilerinin okunması için anlık işlenir; sunucularımızda kalıcı olarak saklanmaz.'
          : 'Privacy Notice: Uploaded title deed files are processed ephemerally for parcel extraction only and are never permanently stored on our servers.'}
      </p>
    </section>
  );
}
