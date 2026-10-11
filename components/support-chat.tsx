'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { MessageCircle, Send, X, Mail } from 'lucide-react';
import { useStore } from './store-provider';
import { SUPPORT_EMAIL } from '@/lib/contact';

type Message = { role: 'user' | 'assistant'; content: string };
export function SupportChat() {
  const { ar } = useStore();
  const [open, setOpen] = useState(false),
    [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState(''),
    [busy, setBusy] = useState(false);
  const [available, setAvailable] = useState<boolean | null>(null),
    [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null),
    launcher = useRef<HTMLButtonElement>(null),
    bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) {
      input.current?.focus();
      fetch('/api/support')
        .then((r) => r.json())
        .then((d) => setAvailable(d.available === true))
        .catch(() => setAvailable(false));
    }
  }, [open]);
  useEffect(() => {
    if (open) bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [messages, busy, open]);
  function close() {
    setOpen(false);
    launcher.current?.focus();
  }
  async function send(text: string) {
    if (busy || !available || !text.trim()) return;
    const next: Message[] = [...messages, { role: 'user', content: text.trim().slice(0, 1500) }];
    setMessages(next);
    setQuestion('');
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language:ar ? 'ar':'en',
          messages: next
            .slice(-11)
            .map((message) => ({ ...message, content: message.content.slice(0, 1500) })),
        }),
        signal: AbortSignal.timeout(25000),
      });
      const d = await r.json();
      if (!r.ok || typeof d.reply !== 'string') throw new Error(d.code || 'AI_UNAVAILABLE');
      setMessages([...next, { role: 'assistant', content: d.reply }]);
    } catch (e) {
      setMessages(messages);
      setQuestion(text);
      setError(
        e instanceof Error && e.message === 'CHAT_LIMIT'
          ? ar
            ? 'وصلنا إلى حد المحادثة الحالي. حاول لاحقًا أو تواصل بالبريد الإلكتروني.'
            : 'The chat limit has been reached. Try later or email customer service.'
          : ar
            ? 'تعذّر الوصول إلى مساعد المتجر. راجع مركز المساعدة أو تواصل معنا.'
            : 'The shop helper is unavailable right now. Visit the Help Center or contact our team.',
      );
    } finally {
      setBusy(false);
      input.current?.focus();
    }
  }
  return (
    <div className="support-widget">
      {open && (
        <section
          className="support-chat"
          role="dialog"
          aria-labelledby="support-title"
          onKeyDown={(e) => {
            if (e.key === 'Escape') close();
          }}
        >
          <header>
            <div>
              <span>{ar ? 'خدمة العملاء' : 'CUSTOMER SERVICE'}</span>
              <h2 id="support-title">{ar ? 'مساعد المتجر — قواعد واضحة' : 'Deals shop helper · rule-based'}</h2>
            </div>
            <button onClick={close} aria-label={ar ? 'إغلاق المحادثة' : 'Close customer service'}>
              <X size={20} />
            </button>
          </header>
          <div className="support-messages" aria-live="polite" aria-busy={busy}>
            <p className="support-welcome">
              {ar
                ? 'أهلًا بك! اسأل عن القطع الفنية، الأسعار، الألوان، التوصيل أو طريقة الاستخدام.'
                : 'Hello! Ask about artworks, prices, colours, delivery or your first backflow ritual.'}
            </p>
            {available === false && (
              <p role="status">
                {ar
                  ? 'المساعد غير متاح حاليًا. مركز المساعدة ونموذج التواصل متاحان أدناه.'
                  : 'The helper is unavailable right now. Use the Help Center or contact form below.'}
              </p>
            )}
            {!messages.length && available && (
              <div className="support-suggestions">
                {(ar
                  ? ['كيف يعمل البخور الانسيابي؟', 'ما تكلفة التوصيل؟', 'كيف ألغي طلبي؟']
                  : [
                      'How does backflow work?',
                      'How much is delivery?',
                      'How can I cancel my order?',
                    ]
                ).map((text) => (
                  <button key={text} onClick={() => send(text)} disabled={busy}>
                    {text}
                  </button>
                ))}
              </div>
            )}
            {messages.map((message, i) => (
              <div key={i} className={`support-message ${message.role}`}>
                <strong>
                  {message.role === 'user'
                    ? ar
                      ? 'أنت'
                      : 'You'
                    : ar
                      ? 'مساعد المتجر'
                      : 'Shop helper'}
                </strong>
                <p>{message.content}</p>
              </div>
            ))}
            {busy && <p role="status">{ar ? 'المساعد يكتب…' : 'The assistant is thinking…'}</p>}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <div ref={bottom} />
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(question);
            }}
          >
            <label className="sr-only" htmlFor="support-question">
              {ar ? 'سؤالك لخدمة العملاء' : 'Your customer service question'}
            </label>
            <input
              id="support-question"
              ref={input}
              value={question}
              maxLength={1500}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={ar ? 'اكتب سؤالك…' : 'Ask us a question…'}
              disabled={busy || available === false}
            />
            <button
              disabled={busy || !available || !question.trim()}
              aria-label={ar ? 'إرسال السؤال' : 'Send question'}
            >
              <Send size={19} />
            </button>
          </form>
          <footer>
            <p>
              {ar
                ? 'مساعد يعتمد على قواعد المتجر، وليس موظفًا أو ذكاءً اصطناعيًا. لا نرسل المحادثة إلى مزود ذكاء اصطناعي. لا تكتب بيانات الدفع أو أكواد التتبع.'
                : 'A rule-based helper, not AI or a human. Chat is not sent to an AI provider. Keep payment details and tracking codes private.'}
            </p>
            <nav>
              <Link href="/help" onClick={close}>{ar ? 'مركز المساعدة':'Help Center'}</Link>
              <Link href="/returns" onClick={close}>{ar ? 'الاسترجاع':'Returns'}</Link>
              <Link href="/support" onClick={close}>
                {ar ? 'تواصل مع الفريق' : 'Contact our team'}
              </Link>
              <Link href="/track" onClick={close}>
                {ar ? 'تتبع أو إلغاء الطلب' : 'Track or cancel an order'}
              </Link>
              <a href={'mailto:' + SUPPORT_EMAIL}>
                <Mail size={14} />
                {ar ? 'تواصل مع شخص' : 'Email a person'}
              </a>
            </nav>
          </footer>
        </section>
      )}
      <button
        ref={launcher}
        className="support-launcher"
        aria-expanded={open}
        aria-label={ar ? 'تحدث مع خدمة العملاء' : 'Talk to customer service'}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <MessageCircle size={21} />
        <span>{ar ? 'مساعدة' : 'Need help?'}</span>
      </button>
    </div>
  );
}
