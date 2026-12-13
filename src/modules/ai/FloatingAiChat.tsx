import React, { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  MessageSquare,
  Send,
  X,
} from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { sendAiChatMessage, type AiChatMessage } from './aiClient';

/**
 * Fixed-position, minimizable AI Assistant widget.
 * Locked cleanly to the bottom-right corner (never draggable),
 * pressing X minimizes back to the launcher button without dismissing permanently.
 * System instructions are strictly enforced server-side.
 */
export function FloatingAiChat() {
  const { language, t, aiContextSummary } = useAppSettings();

  const [isOpen, setIsOpen] = useState(false);

  const [messages, setMessages] = useState<AiChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: t.aiChat.welcomeMessage,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Keep welcome message synced with language toggle when untouched
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].id === 'welcome'
        ? [{ id: 'welcome', role: 'assistant', content: t.aiChat.welcomeMessage }]
        : prev
    );
  }, [t.aiChat.welcomeMessage]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || loading) return;

    const userMsg: AiChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));
      const data = await sendAiChatMessage({
        messages: apiMessages,
        context: aiContextSummary,
        language,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: data.reply,
        },
      ]);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'AI error');
    } finally {
      setLoading(false);
    }
  };

  // Fixed, non-draggable minimized launcher button
  if (!isOpen) {
    return (
      <div
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50"
        data-testid="ai-chat-launcher-wrapper"
      >
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t.aiChat.launcherLabel}
          title={t.aiChat.launcherLabel}
          data-testid="ai-chat-launcher-btn"
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 shadow-[0_12px_32px_rgba(6,74,92,0.32)] border border-white/25 dark:border-sky-200/40 flex items-center justify-center cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#08829c]"
        >
          <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label={t.aiChat.title}
      data-testid="ai-chat-panel"
      className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[440px] max-w-[460px] h-[min(560px,calc(100dvh-5rem))] sm:h-[600px] max-h-[calc(100dvh-2rem)] flex flex-col rounded-2xl bg-white dark:bg-[#0c1829] border border-slate-200 dark:border-slate-700/90 shadow-[0_24px_64px_rgba(7,20,42,0.28)] overflow-hidden"
    >
      {/* Fixed Header Bar (not draggable) */}
      <div
        data-testid="ai-chat-header"
        className="select-none px-4 py-3 sm:py-3.5 bg-[#08829c] dark:bg-[#102744] text-white flex items-center justify-between gap-2 shrink-0"
      >
        <div className="min-w-0">
          <p className="font-display text-base sm:text-lg font-bold leading-tight truncate">
            {t.aiChat.title}
          </p>
          <p className="text-xs sm:text-sm leading-snug text-sky-100/90 truncate">
            {t.aiChat.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label={t.aiChat.minimize}
            title={t.aiChat.minimize}
            data-testid="ai-chat-close-btn"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center hover:bg-white/15 text-sky-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Messages thread */}
      <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-white dark:bg-[#0c1829]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-[#08829c] text-white dark:bg-sky-400 dark:text-slate-950 rounded-br-sm'
                  : 'bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100 rounded-bl-sm'
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}

        {/* Quick starter prompts when only welcome message exists */}
        {messages.length === 1 && !loading && (
          <div className="pt-1 flex flex-wrap gap-2">
            {t.aiChat.quickPrompts.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="text-left text-xs sm:text-sm leading-snug px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#08829c] dark:hover:border-sky-400 hover:text-[#08829c] dark:hover:text-sky-300 transition-colors cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 px-1">
            <Loader2 className="w-4 h-4 animate-spin text-[#08829c] dark:text-sky-400" />
            <span>{t.aiChat.thinking}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="p-3 sm:p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091322] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.aiChat.placeholder}
          aria-label={t.aiChat.placeholder}
          maxLength={2000}
          className="flex-1 min-w-0 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm sm:text-base text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#08829c] dark:focus:border-sky-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          aria-label={t.aiChat.send}
          className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#08829c] hover:bg-[#066b80] dark:bg-sky-400 dark:hover:bg-sky-300 text-white dark:text-slate-950 inline-flex items-center justify-center disabled:opacity-45 transition-colors shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
        </button>
      </form>
    </section>
  );
}
