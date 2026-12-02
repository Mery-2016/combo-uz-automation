'use client';

import { Bot, Check, RotateCcw, Send, UserCheck, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ClientLanguage } from '@/db/schema';
import type {
  AssistantAction,
  AssistantDraft,
  AssistantQuickOption,
  AssistantResponse,
} from '@/lib/assistant';
import { formatDateDots } from '@/lib/constants';

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
  options?: AssistantQuickOption[];
  expecting?: AssistantResponse['expecting'];
  createdBooking?: AssistantResponse['createdBooking'];
}

interface BookingAssistantProps {
  lang: ClientLanguage;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBookingCreated?: () => void;
}

export function BookingAssistant({
  lang,
  open,
  onOpenChange,
  onBookingCreated,
}: BookingAssistantProps) {
  const [draft, setDraft] = useState<AssistantDraft>({ language: lang });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('+998 ');
  const [contactAddress, setContactAddress] = useState('');

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft((prev) => ({ ...prev, language: lang }));
  }, [lang]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  async function callAssistant(params: {
    nextDraft: AssistantDraft;
    message?: string;
    action?: AssistantAction;
    userEcho?: string;
  }) {
    if (params.userEcho) {
      setMessages((prev) => [
        ...prev,
        { id: `u-${Date.now()}`, sender: 'user', text: params.userEcho! },
      ]);
    }

    setLoading(true);
    try {
      const res = await fetch('/api/public/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: { ...params.nextDraft, language: lang },
          message: params.message,
          action: params.action,
        }),
      });
      if (!res.ok) return;
      const data = (await res.json()) as AssistantResponse;
      setDraft(data.draft);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}-${Math.random()}`,
          sender: 'assistant',
          text: data.reply,
          options: data.options,
          expecting: data.expecting,
          createdBooking: data.createdBooking,
        },
      ]);
      if (data.createdBooking && onBookingCreated) {
        onBookingCreated();
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open && messages.length === 0) {
      callAssistant({ nextDraft: { language: lang } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function handleOptionClick(opt: AssistantQuickOption) {
    if (loading) return;
    if (opt.actionType === 'reset') {
      setContactName('');
      setContactPhone('+998 ');
      setContactAddress('');
    }
    callAssistant({
      nextDraft: draft,
      action: { type: opt.actionType, value: opt.value },
      userEcho: opt.label,
    });
  }

  function handleTextSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    callAssistant({
      nextDraft: draft,
      message: text,
      userEcho: text,
    });
  }

  function handleContactSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading || !contactName.trim() || !contactPhone.trim() || !contactAddress.trim()) return;
    callAssistant({
      nextDraft: draft,
      action: {
        type: 'submit_contact',
        fullName: contactName.trim(),
        phone: contactPhone.trim(),
        address: contactAddress.trim(),
      },
      userEcho: `${contactName.trim()}, ${contactPhone.trim()}, ${contactAddress.trim()}`,
    });
  }

  function handleRestart() {
    setContactName('');
    setContactPhone('+998 ');
    setContactAddress('');
    setMessages([]);
    callAssistant({
      nextDraft: { language: lang },
      action: { type: 'reset' },
    });
  }

  const lastMessage = messages[messages.length - 1];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          className="fixed bottom-5 right-5 z-40 h-12 px-4 bg-[var(--bg-invert)] text-[var(--text-invert)] border border-[var(--border-strong)] rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] hover:border-[var(--accent-brand)] transition-colors flex items-center gap-2.5 cursor-pointer"
        >
          <span className="w-2 h-2 bg-[var(--accent-logo)] inline-block" />
          <Bot className="w-4 h-4" strokeWidth={1.5} />
          <span className="text-[13px] font-medium">
            {lang === 'uz' ? 'Assistent bilan yozilish' : 'Ассистент записи'}
          </span>
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#000000]/45">
          <div className="w-full max-w-[460px] h-full bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] flex flex-col">
            {/* Header */}
            <div className="px-5 py-4 bg-[var(--bg-rail)] text-[#FFFFFF] flex items-center justify-between border-b border-[var(--border-hairline)]">
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-[var(--accent-brand)]" strokeWidth={1.5} />
                <div>
                  <div className="font-mono-tabular text-[11px] text-[#8E929B] uppercase tracking-[0.06em]">
                    COMBO.UZ // ASSISTANT
                  </div>
                  <div className="text-[15px] font-semibold">
                    {lang === 'uz'
                      ? 'Mutaxassis tanlash va yozilish'
                      : 'Подбор специалиста и запись'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleRestart}
                  title={lang === 'uz' ? 'Qaytadan boshlash' : 'Начать заново'}
                  className="w-8 h-8 flex items-center justify-center border border-[#2B2D33] text-[#C8C6BE] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  className="w-8 h-8 flex items-center justify-center border border-[#2B2D33] text-[#C8C6BE] hover:text-[#FFFFFF] rounded-[2px] cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>

            {/* Active Draft Summary Bar */}
            {(draft.specialistName || draft.visitDate || draft.district) && (
              <div className="px-4 py-2 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)] font-mono-tabular text-[11px] text-[var(--text-secondary)] flex flex-wrap gap-x-3 gap-y-1">
                {draft.specialistName && (
                  <span className="text-[var(--text-primary)] font-semibold">
                    {draft.specialistName}
                  </span>
                )}
                {draft.visitDate && (
                  <span>
                    {formatDateDots(draft.visitDate)}
                    {draft.timeSlot ? ` ${draft.timeSlot.replace('-', '–')}` : ''}
                  </span>
                )}
                {draft.district && <span>{draft.district}</span>}
              </div>
            )}

            {/* Chat Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[var(--bg-canvas)]">
              {messages.map((msg, idx) => {
                const isLatest = idx === messages.length - 1;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.sender === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[90%] px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line border rounded-[2px] ${
                        msg.sender === 'user'
                          ? 'bg-[var(--bg-invert)] text-[var(--text-invert)] border-[var(--border-strong)]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)]'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {msg.createdBooking && (
                      <div className="mt-2.5 w-full p-3.5 bg-[var(--bg-surface)] border border-[var(--status-success)] space-y-2.5">
                        <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--status-success)]">
                          <Check className="w-4 h-4" strokeWidth={1.5} />
                          <span className="font-mono-tabular">
                            #{msg.createdBooking.bookingId} ·{' '}
                            {formatDateDots(msg.createdBooking.visitDate)}{' '}
                            {msg.createdBooking.timeSlot.replace('-', '–')}
                          </span>
                        </div>
                        <a
                          href={msg.createdBooking.telegramDeeplink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full h-9 px-3 bg-[var(--accent-brand)] text-[#FFFFFF] text-[12px] font-medium rounded-[2px] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] transition-colors flex items-center justify-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
                          {lang === 'uz'
                            ? 'Telegramda xabarlarni olish'
                            : 'Получать уведомления в Telegram'}
                        </a>
                      </div>
                    )}

                    {isLatest && msg.sender === 'assistant' && msg.options && msg.options.length > 0 && (
                      <div className="mt-2.5 w-full grid grid-cols-1 gap-1.5">
                        {msg.options.map((opt) => (
                          <button
                            key={`${opt.actionType}-${opt.value}`}
                            type="button"
                            disabled={loading}
                            onClick={() => handleOptionClick(opt)}
                            className={`w-full px-3 py-2 text-left border rounded-[2px] transition-colors cursor-pointer ${
                              opt.actionType === 'confirm'
                                ? 'bg-[var(--accent-brand)] text-[#FFFFFF] border-[var(--accent-brand)] hover:bg-[var(--bg-invert)] hover:text-[var(--text-invert)] hover:border-[var(--border-strong)]'
                                : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <div className="text-[13px] font-medium">{opt.label}</div>
                            {opt.sublabel && (
                              <div
                                className={`text-[11px] mt-0.5 ${
                                  opt.actionType === 'confirm'
                                    ? 'text-[#FFFFFF]/80'
                                    : 'text-[var(--text-secondary)]'
                                }`}
                              >
                                {opt.sublabel}
                              </div>
                            )}
                          </button>
                        ))}
                      </div>
                    )}

                    {isLatest && msg.sender === 'assistant' && msg.expecting === 'contact' && (
                      <form
                        onSubmit={handleContactSubmit}
                        className="mt-2.5 w-full p-3.5 bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-2.5"
                      >
                        <input
                          type="text"
                          required
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder={lang === 'uz' ? 'Ismingiz' : 'Ваше имя'}
                          className="w-full h-9 px-2.5 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[13px] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                        <input
                          type="tel"
                          required
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          placeholder="+998 90 123 45 67"
                          className="w-full h-9 px-2.5 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] font-mono-tabular text-[13px] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                        <input
                          type="text"
                          required
                          value={contactAddress}
                          onChange={(e) => setContactAddress(e.target.value)}
                          placeholder={
                            lang === 'uz'
                              ? "Ko'cha, uy, xonadon / mo'ljal"
                              : 'Улица, дом, квартира / ориентир'
                          }
                          className="w-full h-9 px-2.5 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[13px] focus:outline-none focus:border-[var(--border-strong)]"
                        />
                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full h-9 bg-[var(--bg-invert)] text-[var(--text-invert)] text-[13px] font-medium rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                        >
                          {lang === 'uz' ? 'Davom etish' : 'Продолжить'}
                        </button>
                      </form>
                    )}
                  </div>
                );
              })}

              {loading && (
                <div className="px-3 py-2 bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[12px] text-[var(--text-secondary)] inline-block">
                  {lang === 'uz' ? 'Tekshirilmoqda...' : 'Подбираю свободные слоты...'}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Free-text Input Footer */}
            <form
              onSubmit={handleTextSubmit}
              className="p-3 bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading || lastMessage?.expecting === 'contact'}
                placeholder={
                  lang === 'uz'
                    ? 'Masalan: Bahodirga ertaga kombo...'
                    : 'Например: к Баходиру на завтра на комбо...'
                }
                className="flex-1 h-10 px-3 bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-hairline)] rounded-[2px] text-[13px] focus:outline-none focus:border-[var(--border-strong)] disabled:bg-[var(--bg-subtle)]"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="h-10 px-3.5 bg-[var(--bg-invert)] text-[var(--text-invert)] rounded-[2px] hover:bg-[var(--accent-brand)] hover:text-[#FFFFFF] transition-colors disabled:opacity-40 cursor-pointer"
              >
                <Send className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
