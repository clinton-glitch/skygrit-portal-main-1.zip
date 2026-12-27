import { useEffect, useRef, useState } from "react";
import type { FormEvent, RefObject } from "react";
import { MessageCircle, SendHorizontal, X } from "lucide-react";
import FaqAnswer from "./FaqAnswer";
import { site } from "../config";
import { answer, openers } from "../lib/answer";
import type { Reply } from "../lib/answer";

type Message = { id: number; from: "you"; text: string } | { id: number; from: "skygrit"; reply: Reply };

const hello: Message = {
  id: 0,
  from: "skygrit",
  reply: { text: "Hello, I'm the Skygrit assistant. I answer from our FAQ. What would you like to know?", suggest: openers },
};

type Props = { open: boolean; setOpen: (v: boolean) => void; launcher: RefObject<HTMLButtonElement | null> };

export default function ChatAssistant({ open, setOpen, launcher }: Props) {
  const [messages, setMessages] = useState<Message[]>([hello]);
  const [text, setText] = useState("");
  const [thinking, setThinking] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef(0);

  /* At the very top the button would cover the flight card, and the page has its own "Ask a question" there. */
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const check = () => setScrolled(scrollY > 160);
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, []);
  /* Focus goes back to whatever opened the chat. */
  const opener = useRef<Element | null>(null);
  useEffect(() => { if (open) { opener.current = document.activeElement; field.current?.focus(); } }, [open]);
  useEffect(() => () => clearTimeout(timer.current), []);
  /* Show the start of a new answer, not its end, so long ones can be read from the top. */
  useEffect(() => {
    const box = log.current;
    const last = box?.querySelector<HTMLElement>("[data-last]");
    if (box && last) box.scrollTo({ top: last.offsetTop - 16 });
  }, [messages, thinking]);

  function ask(question: string) {
    const said = question.trim();
    if (!said || thinking) return;
    setMessages((m) => [...m, { id: m.length, from: "you", text: said }]);
    setText("");
    setThinking(true);
    timer.current = window.setTimeout(() => {
      setMessages((m) => [...m, { id: m.length, from: "skygrit", reply: answer(said) }]);
      setThinking(false);
    }, 550);
    field.current?.focus();
  }
  function submit(e: FormEvent) { e.preventDefault(); ask(text); }
  /* On phones the button is hidden until the chat has closed, so wait for that before moving focus to it. */
  function close() { setOpen(false); requestAnimationFrame(() => (opener.current instanceof HTMLElement ? opener.current : launcher.current)?.focus()); }

  return (
    <>
      <button
        ref={launcher}
        type="button"
        aria-expanded={open}
        aria-controls="skygrit-chat"
        onClick={() => (open ? close() : setOpen(true))}
        className={`fixed bottom-5 right-5 z-40 flex h-14 cursor-pointer items-center gap-2.5 rounded-full bg-teal px-5 text-label text-white shadow-screen transition-[background-color,opacity,visibility] duration-200 hover:bg-[#00766a] lg:bottom-8 lg:right-8 ${open ? "max-sm:hidden" : scrolled ? "" : "invisible opacity-0"}`}
      >
        {open ? <X className="size-5" aria-hidden /> : <MessageCircle className="size-5" aria-hidden />}
        {open ? "Close chat" : "Ask Skygrit"}
      </button>

      {open && (
        <section
          id="skygrit-chat"
          aria-label="Skygrit assistant"
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="chat-open fixed inset-0 z-50 flex flex-col bg-white sm:inset-auto sm:bottom-24 sm:right-5 sm:h-[min(640px,calc(100dvh-8rem))] sm:w-[410px] sm:overflow-hidden sm:rounded-2xl sm:shadow-screen lg:bottom-28 lg:right-8"
        >
          <header className="flex items-center justify-between gap-4 bg-navy py-4 pl-5 pr-3 text-white">
            <div>
              <h2 className="text-h3">Skygrit assistant</h2>
              <p className="text-caption text-blue-20">Answers from the Skygrit FAQ</p>
            </div>
            <button type="button" onClick={close} className="grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-blue-80">
              <span className="sr-only">Close chat</span>
              <X aria-hidden />
            </button>
          </header>

          <div ref={log} role="log" aria-live="polite" tabIndex={0} aria-label="Conversation" className="relative flex-1 space-y-4 overflow-y-auto bg-mist px-4 py-5">
            {messages.map((m, i) => {
              const last = i === messages.length - 1 && !thinking;
              if (m.from === "you")
                return <p key={m.id} data-last={last || undefined} className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-blue px-4 py-3 text-caption break-words text-white"><span className="sr-only">You: </span>{m.text}</p>;
              const { reply } = m;
              return (
                <div key={m.id} data-last={last || undefined}>
                  <div className="w-fit max-w-[92%] rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-caption">
                    {reply.faq ? <><p className="mb-2 font-bold text-navy">{reply.faq.q}</p><FaqAnswer faq={reply.faq} /></> : <p>{reply.text}</p>}
                    {reply.contact && (
                      <p className="mt-3 flex flex-wrap gap-2">
                        <a href={site.whatsappUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-teal px-4 py-2.5 font-bold text-white hover:bg-[#00766a]">WhatsApp</a>
                        <a href={site.demoUrl} className="rounded-lg px-4 py-2.5 font-bold text-blue inset-ring inset-ring-blue-30 hover:bg-mist">Email</a>
                      </p>
                    )}
                  </div>
                  {last && reply.suggest.length > 0 && (
                    <ul className="mt-3 flex flex-col items-start gap-2">
                      {reply.suggest.map((s) => (
                        <li key={s}>
                          <button type="button" onClick={() => ask(s)} className="min-h-11 cursor-pointer rounded-xl bg-white px-4 py-2.5 text-left text-caption font-bold text-blue inset-ring inset-ring-blue-20 hover:bg-blue-10">{s}</button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            {thinking && (
              <p data-last className="flex w-fit gap-1.5 rounded-2xl rounded-bl-sm bg-white px-4 py-4.5">
                <span className="sr-only">Finding an answer</span>
                {[0, 1, 2].map((n) => <span key={n} aria-hidden className="chat-dot size-2 rounded-full bg-blue-40" style={{ animationDelay: `${n * 0.15}s` }} />)}
              </p>
            )}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t border-line bg-white p-3">
            <label htmlFor="chat-question" className="sr-only">Your question</label>
            <input ref={field} id="chat-question" value={text} maxLength={300} autoComplete="off" onChange={(e) => setText(e.target.value)} placeholder="Ask about Skygrit" className="h-12 min-w-0 flex-1 rounded-lg bg-mist px-4 text-base text-ink placeholder:text-muted" />
            <button type="submit" disabled={!text.trim() || thinking} className="grid size-12 cursor-pointer place-items-center rounded-lg bg-blue text-white hover:bg-blue-60 disabled:cursor-default disabled:bg-blue-20">
              <span className="sr-only">Send</span>
              <SendHorizontal className="size-5" aria-hidden />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
