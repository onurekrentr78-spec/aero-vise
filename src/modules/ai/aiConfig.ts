/**
 * Client-side AI endpoint configuration module.
 * System instructions are enforced strictly on the server (server.ts)
 * and are intentionally never exposed or configurable in the frontend bundle.
 */
export const AI_ENDPOINTS = {
  chat: '/api/ai/chat',
  report: '/api/ai/report',
  explainTerm: '/api/ai/explain-term',
  parseTapu: '/api/ai/parse-tapu',
} as const;
