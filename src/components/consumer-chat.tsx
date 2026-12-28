"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import EvidenceViewer, { type EvidenceSelection } from "./evidence-viewer";
import type { Language } from "@/lib/services";

type Source = {
  document_id: string;
  chunk_id: string;
  title: string;
  page: number;
  excerpt: string;
};
type Message = {
  role: "user" | "assistant";
  text: string;
  sources?: Source[];
  warning?: string;
  mode?: string;
};
type Chat = { id: number; title: string; messages: Message[] };
export default function ConsumerChat() {
  const [language, setLanguage] = useState<Language>("en");
  const [chats, setChats] = useState<Chat[]>([
    { id: 1, title: "New conversation", messages: [] },
  ]);
  const [active, setActive] = useState(1);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceSelection | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const t = (en: string, ne: string) => (language === "en" ? en : ne);
  const chat = chats.find((c) => c.id === active)!;
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [chat.messages, busy]);
  function startChat() {
    const id = Date.now();
    setChats((c) => [
      ...c,
      { id, title: t("New conversation", "नयाँ कुराकानी"), messages: [] },
    ]);
    setActive(id);
    setInput("");
    setError("");
    setMenu(false);
    composer.current?.focus();
  }
  async function send(value = input) {
    const question = value.trim();
    if (!question || busy) return;
    const id = active;
    setInput("");
    setBusy(true);
    setError("");
    setChats((list) =>
      list.map((c) =>
        c.id === id
          ? {
              ...c,
              title: c.messages.length ? c.title : question.slice(0, 60),
              messages: [...c.messages, { role: "user", text: question }],
            }
          : c,
      ),
    );
    try {
      const response = await fetch("/api/knowledge/query", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question, language }),
        signal: AbortSignal.timeout(155000),
      });
      const data = await response.json();
      if (!response.ok)
        throw new Error(
          typeof data.detail === "string"
            ? data.detail
            : t(
                "Could not get an answer. Please try again.",
                "उत्तर प्राप्त भएन। फेरि प्रयास गर्नुहोस्।",
              ),
        );
      setChats((list) =>
        list.map((c) =>
          c.id === id
            ? {
                ...c,
                messages: [
                  ...c.messages,
                  {
                    role: "assistant",
                    text: data.answer,
                    sources: data.sources,
                    warning: data.warning,
                    mode: data.mode,
                  },
                ],
              }
            : c,
        ),
      );
    } catch (e) {
      setError((e as Error).message);
      setInput(question);
    } finally {
      setBusy(false);
      composer.current?.focus();
    }
  }
  return (
    <div className="consumer-app">
      <a className="skip-link" href="#consumer-main">
        {t("Skip to chat", "कुराकानीमा जानुहोस्")}
      </a>
      {evidence && (
        <EvidenceViewer
          selection={evidence}
          language={language}
          onClose={() => setEvidence(null)}
        />
      )}
      {menu && (
        <button
          className="consumer-scrim"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={`consumer-sidebar ${menu ? "open" : ""}`}>
        <Link className="consumer-brand" href="/">
          ग{" "}
          <span>
            GovAssist<small>NEPAL · नेपाल</small>
          </span>
        </Link>
        <button className="consumer-new" onClick={startChat} disabled={busy}>
          + {t("New conversation", "नयाँ कुराकानी")}
        </button>
        <div className="consumer-history-label">
          {t("CONVERSATIONS", "कुराकानीहरू")}
        </div>
        <nav aria-label={t("Conversations", "कुराकानीहरू")}>
          {[...chats].reverse().map((c) => (
            <button
              key={c.id}
              disabled={busy}
              aria-current={active === c.id ? "page" : undefined}
              onClick={() => {
                setActive(c.id);
                setMenu(false);
                setError("");
                setInput("");
              }}
            >
              {c.title}
            </button>
          ))}
        </nav>
        <div className="consumer-sidebar-bottom">
          <p>
            {t(
              "Your conversations stay in this tab and clear when you refresh.",
              "कुराकानी यस ट्याबमा रहन्छ र रिफ्रेस गर्दा हट्छ।",
            )}
          </p>
          <Link href="/admin">{t("Admin sign in", "प्रशासक साइन इन")}</Link>
        </div>
      </aside>
      <main className="consumer-main" id="consumer-main">
        <header className="consumer-topbar">
          <button
            className="consumer-menu"
            onClick={() => setMenu(!menu)}
            aria-label="Toggle navigation"
            aria-expanded={menu}
          >
            ☰
          </button>
          <strong>
            {t("Your public-service companion", "तपाईंको सार्वजनिक सेवा साथी")}
          </strong>
          <button onClick={() => setLanguage(language === "en" ? "ne" : "en")}>
            {language === "en" ? "नेपाली" : "English"}
          </button>
        </header>
        <div className="consumer-scroll">
          {chat.messages.length === 0 ? (
            <section className="consumer-welcome">
              <span className="consumer-emblem">ग</span>
              <span className="eyebrow">
                {t(
                  "CLEAR INFORMATION. TRUSTED SOURCES.",
                  "स्पष्ट जानकारी। आधिकारिक स्रोत।",
                )}
              </span>
              <h1>
                {t("How can I help you today?", "आज म के सहयोग गर्न सक्छु?")}
              </h1>
              <p>
                {t(
                  "Ask about Nepal’s public services in your own words. Explore answers backed by official documents.",
                  "नेपालका सार्वजनिक सेवाबारे आफ्नै शब्दमा सोध्नुहोस्। आधिकारिक कागजातमा आधारित जानकारी खोज्नुहोस्।",
                )}
              </p>
              <div className="consumer-prompts">
                {[
                  t(
                    "Which documents are mentioned for Nepali citizens?",
                    "नेपाली नागरिकका लागि कुन-कुन कागजात उल्लेख छन्?",
                  ),
                  t(
                    "What does the notice say about identity checks?",
                    "परिचयपत्र जाँचबारे सूचनामा के भनिएको छ?",
                  ),
                ].map((q) => (
                  <button key={q} onClick={() => send(q)} disabled={busy}>
                    {q}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div className="consumer-messages" role="log" aria-live="polite">
              {chat.messages.map((m, i) => (
                <article className={`consumer-message ${m.role}`} key={i}>
                  <div className="consumer-message-label">
                    {m.role === "user" ? t("You", "तपाईं") : "GovAssist"}
                  </div>
                  <div className="consumer-message-text">{m.text}</div>
                  {m.sources && m.sources.length > 0 && (
                    <div className="consumer-sources">
                      <span>{t("Sources", "स्रोत")}</span>
                      {m.sources.map((s, n) => (
                        <button
                          key={`${s.chunk_id}:${n}`}
                          onClick={() =>
                            setEvidence({
                              documentId: s.document_id,
                              page: s.page,
                              chunkId: s.chunk_id,
                              excerpt: s.excerpt,
                            })
                          }
                        >
                          [{n + 1}] {s.title} · {t("Page", "पृष्ठ")} {s.page}
                        </button>
                      ))}
                    </div>
                  )}
                  {m.warning && (
                    <p className="consumer-answer-note">{m.warning}</p>
                  )}
                </article>
              ))}
              <div ref={bottom} />
            </div>
          )}
          {busy && (
            <p className="consumer-thinking" role="status">
              {t(
                "Reading the relevant documents…",
                "सम्बन्धित कागजात पढ्दैछु…",
              )}
            </p>
          )}
        </div>
        <div className="consumer-compose-area">
          {error && (
            <p className="consumer-error" role="alert">
              {error}
            </p>
          )}
          <form
            className="consumer-composer"
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
          >
            <label className="sr-only" htmlFor="consumer-question">
              {t("Message GovAssist", "GovAssist लाई सोध्नुहोस्")}
            </label>
            <textarea
              ref={composer}
              id="consumer-question"
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder={t("Message GovAssist…", "GovAssist लाई सोध्नुहोस्…")}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send();
                }
              }}
              disabled={busy}
            />
            <div>
              <span>{input.length}/1000</span>
              <button type="submit" disabled={busy || !input.trim()}>
                {busy ? t("Working…", "खोज्दै…") : t("Send", "पठाउनुहोस्")}
              </button>
            </div>
          </form>
          <p className="consumer-disclaimer">
            {t(
              "Check cited sources for accuracy. GovAssist provides information, not official decisions or legal advice.",
              "उद्धृत स्रोतसँग जानकारी रुजु गर्नुहोस्। GovAssist ले आधिकारिक निर्णय वा कानुनी सल्लाह दिँदैन।",
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
