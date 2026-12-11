import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2, X } from 'lucide-react';
import { analyze, predict } from '../lib/analysis';
import { useLanguage } from '../lib/i18n';
import { getEntries } from '../lib/storage';
import { addDaysISO, getTodayISO } from '../lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface MessChatbotProps {
  messId?: string;
  messName?: string;
  externalOpen?: boolean;
  onExternalClose?: () => void;
  hideFloatingTrigger?: boolean;
}

export function MessChatbot({
  messId,
  messName,
  externalOpen,
  onExternalClose,
  hideFloatingTrigger = false,
}: MessChatbotProps) {
  const { lang, t } = useLanguage();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = externalOpen !== undefined ? externalOpen : internalOpen;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  const liveContext = useMemo(() => {
    const entries = messId ? getEntries(messId) : [];
    const analysis = analyze(entries);
    const tomorrow = addDaysISO(getTodayISO(), 1);
    const tomorrowPrediction =
      entries.length >= 2
        ? predict(entries, tomorrow, { holiday: false, exam: false })
        : null;

    return {
      messName: messName || 'MessPredict AI',
      lang,
      entriesCount: entries.length,
      avgAttendance: analysis ? Math.round(analysis.baseAvg) : 0,
      tomorrowPrediction: tomorrowPrediction
        ? {
            date: tomorrowPrediction.date,
            day: tomorrowPrediction.day,
            predicted: tomorrowPrediction.predicted,
            range_low: tomorrowPrediction.range_low,
            range_high: tomorrowPrediction.range_high,
            food: tomorrowPrediction.food,
          }
        : null,
      dayAvg: analysis?.dayAvg,
    };
  }, [messId, messName, lang, open]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, streaming, open]);

  function handleClose() {
    if (onExternalClose) {
      onExternalClose();
    } else {
      setInternalOpen(false);
    }
  }

  async function sendMessage(textToSend?: string) {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || streaming) return;

    setError('');
    if (!textToSend) setInput('');

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const modelMsgId = `m_${Date.now() + 1}`;
    const placeholderModelMsg: ChatMessage = {
      id: modelMsgId,
      role: 'model',
      text: '',
    };

    const priorHistory = messages.map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg, placeholderModelMsg]);
    setStreaming(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory,
          context: liveContext,
        }),
      });

      if (!response.ok) {
        let errText = t('Unable to reach AI assistant.', 'AI सहायक से संपर्क नहीं हो पा रहा है।');
        try {
          const json = (await response.json()) as { error?: string };
          if (json?.error) errText = json.error;
        } catch {
          // ignore parse failure
        }
        throw new Error(errText);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error(t('Streaming is not supported.', 'लाइव स्ट्रीमिंग उपलब्ध नहीं है।'));
      }

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const ev of events) {
          const lines = ev.split('\n');
          for (const line of lines) {
            if (!line.startsWith('data: ')) continue;
            const payload = line.slice(6).trim();
            if (!payload || payload === '[DONE]') continue;

            const parsed = JSON.parse(payload) as { text?: string; error?: string };
            if (parsed.error) {
              throw new Error(parsed.error);
            }
            if (parsed.text) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === modelMsgId ? { ...m, text: m.text + parsed.text } : m
                )
              );
            }
          }
        }
      }
    } catch (err: unknown) {
      const errMessage =
        err instanceof Error
          ? err.message
          : t('Something went wrong. Please try again.', 'कुछ गड़बड़ हुई। कृपया फिर से प्रयास करें।');
      setError(errMessage);
      setMessages((prev) => prev.filter((m) => m.id !== modelMsgId || m.text.length > 0));
    } finally {
      setStreaming(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void sendMessage();
  }

  const starterPrompts = messId
    ? [
        t("What is tomorrow's cooking plan?", 'कल क्या और कितना खाना बनाना है?'),
        t('Which day has the highest rush?', 'किस दिन सबसे ज़्यादा लोग आते हैं?'),
        t('Quantities needed for 400 people?', '400 लोगों के लिए कितना राशन लगेगा?'),
      ]
    : [
        t('How much rice & roti for 350 people?', '350 लोगों के लिए कितना चावल और रोटी लगेगी?'),
        t('How does MessPredict AI predict tomorrow?', 'MessPredict AI कल का अनुमान कैसे लगाता है?'),
        t('How to adjust cooking on Sundays?', 'रविवार को खाने की मात्रा कैसे तय करें?'),
      ];

  return (
    <>
      {!hideFloatingTrigger && !open && (
        <button
          type="button"
          onClick={() => setInternalOpen(true)}
          aria-label={t('Ask AI Assistant', 'AI चैटबॉट खोलें')}
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-indigo-700 hover:bg-indigo-800 text-white shadow-lg transition-transform hover:scale-105 cursor-pointer"
        >
          <Bot className="w-5 h-5" />
          <span className="text-xs sm:text-sm font-semibold whitespace-nowrap">
            {t('Ask AI', 'AI से पूछें')}
          </span>
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('MessPredict AI Assistant', 'MessPredict AI सहायक')}
          className="fixed inset-x-3 bottom-16 sm:inset-x-auto sm:bottom-6 sm:right-6 z-50 sm:w-[400px] h-[72vh] max-h-[560px] bg-white border border-slate-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-indigo-700 to-purple-800 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-indigo-100" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-bold truncate">
                  {t('MessPredict AI Assistant', 'MessPredict AI सहायक')}
                </h2>
                <p className="text-[11px] text-indigo-200 truncate">
                  {messName
                    ? `${messName} · ${t('Live Answers', 'रियल-टाइम उत्तर')}`
                    : t('Real-time Kitchen Advisor', 'रियल-टाइम रसोई सलाहकार')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setError('');
                  }}
                  title={t('Clear chat', 'चैट साफ करें')}
                  className="p-1.5 rounded-lg text-indigo-100 hover:bg-white/15 hover:text-white cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleClose}
                aria-label={t('Close chat', 'चैट बंद करें')}
                className="p-1.5 rounded-lg text-indigo-100 hover:bg-white/15 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50"
          >
            {messages.length === 0 ? (
              <div className="space-y-4 py-2">
                <div className="rounded-xl bg-white border border-slate-200 p-3.5 text-sm text-slate-700 leading-relaxed">
                  {t(
                    'Ask anything about tomorrow’s cooking plan, expected crowd, or ingredient quantities in real time.',
                    'कल के खाने का प्लान, आने वाले लोगों की संख्या या राशन की मात्रा के बारे में कुछ भी पूछें।'
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-500">
                    {t('Quick questions', 'त्वरित सवाल')}
                  </p>
                  {starterPrompts.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="w-full text-left px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-xs font-medium text-slate-800 transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-indigo-700 text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {m.text ||
                      (streaming ? (
                        <span className="inline-flex items-center gap-1 text-slate-400 text-xs">
                          {t('Thinking...', 'सोच रहा हूँ...')}
                        </span>
                      ) : null)}
                  </div>
                </div>
              ))
            )}

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-800">
                {error}
              </div>
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={streaming}
              placeholder={t('Ask anything...', 'कुछ भी पूछें...')}
              className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-indigo-600 disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={streaming || !input.trim()}
              aria-label={t('Send message', 'संदेश भेजें')}
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
