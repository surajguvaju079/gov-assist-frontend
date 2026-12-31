"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import EvidenceViewer, { type EvidenceSelection } from "./evidence-viewer";
import { Brand, BrandMark, Icon } from "./ui-icons";
import AnswerContent from "./answer-content";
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
  const [highlightComposer, setHighlightComposer] = useState(false);
  const [evidence, setEvidence] = useState<EvidenceSelection | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const navigation = useRef<HTMLElement>(null);
  const helpDialog = useRef<HTMLDialogElement>(null);
  const nextChatId = useRef(2);
  const t = (en: string, ne: string) => (language === "en" ? en : ne);
  const chat = chats.find((c) => c.id === active) ?? chats[0];

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [chat.messages, busy]);

  useEffect(() => {
    if (!composer.current) return;
    composer.current.style.height = "auto";
    composer.current.style.height = `${Math.min(168, Math.max(54, composer.current.scrollHeight))}px`;
  }, [input]);

  useEffect(() => {
    if (!highlightComposer) return;
    const timer = setTimeout(() => setHighlightComposer(false), 700);
    return () => clearTimeout(timer);
  }, [highlightComposer]);

  useEffect(() => {
    if (!menu) return;
    navigation.current
      ?.querySelector<HTMLButtonElement>(".consumer-close")
      ?.focus();
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenu(false);
        requestAnimationFrame(() => menuToggle.current?.focus());
      }
    };
    const desktop = window.matchMedia("(min-width: 821px)");
    const resize = () => {
      if (desktop.matches) setMenu(false);
    };
    document.addEventListener("keydown", close);
    desktop.addEventListener("change", resize);
    return () => {
      document.removeEventListener("keydown", close);
      desktop.removeEventListener("change", resize);
    };
  }, [menu]);

  function choosePrompt(question: string) {
    setInput(question);
    setHighlightComposer(true);
    composer.current?.focus();
  }

  function startChat() {
    const id = nextChatId.current++;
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

  function deleteChat(id: number) {
    if (busy) return;
    if (chats.length <= 1) {
      const nextId = nextChatId.current++;
      setChats([
        { id: nextId, title: t("New conversation", "नयाँ कुराकानी"), messages: [] },
      ]);
      setActive(nextId);
      setError("");
      return;
    }
    const remaining = chats.filter((c) => c.id !== id);
    setChats(remaining);
    if (active === id) {
      setActive(remaining[remaining.length - 1].id);
      setError("");
    }
  }

  async function send(value = input) {
    const question = value.trim();
    if (!question || busy) return;
    const id = chat.id;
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
      setChats((list) =>
        list.map((c) =>
          c.id === id &&
          c.messages.at(-1)?.role === "user" &&
          c.messages.at(-1)?.text === question
            ? { ...c, messages: c.messages.slice(0, -1) }
            : c,
        ),
      );
      setError((e as Error).message);
      setInput(question);
    } finally {
      setBusy(false);
      requestAnimationFrame(() => composer.current?.focus());
    }
  }

  function review(source: Source) {
    setEvidence({
      documentId: source.document_id,
      page: source.page,
      chunkId: source.chunk_id,
      excerpt: source.excerpt,
    });
  }

  const suggestions = [
    {
      icon: "file" as const,
      theme: "sage",
      label: t("Documents & identity", "कागजात र परिचय"),
      question: t(
        "Which documents are mentioned for Nepali citizens?",
        "नेपाली नागरिकका लागि कुन-कुन कागजात उल्लेख छन्?",
      ),
    },
    {
      icon: "globe" as const,
      theme: "clay",
      label: t("Travel & movement", "यात्रा र आवतजावत"),
      question: t(
        "Which identity documents are mentioned for Indian citizens?",
        "भारतीय नागरिकका लागि कुन-कुन परिचय खुल्ने कागजात उल्लेख छन्?",
      ),
    },
    {
      icon: "shield" as const,
      theme: "lavender",
      label: t("Notices & guidance", "सूचना र मार्गदर्शन"),
      question: t(
        "What does the notice say about identity checks?",
        "परिचयपत्र जाँचबारे सूचनामा के भनिएको छ?",
      ),
    },
  ];

  const activeTitle = chat.messages.length
    ? chat.title
    : t("New conversation", "नयाँ कुराकानी");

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
          aria-label="Close navigation overlay"
          onClick={() => setMenu(false)}
        />
      )}
      <aside
        className={`consumer-sidebar ${menu ? "open" : ""}`}
        id="consumer-navigation"
        ref={navigation}
        aria-label={t("Conversation sidebar", "कुराकानी नेभिगेसन")}
      >
        <div className="consumer-sidebar-heading">
          <Brand inverse />
          <button
            className="consumer-close"
            onClick={() => {
              setMenu(false);
              requestAnimationFrame(() => menuToggle.current?.focus());
            }}
            aria-label="Close navigation"
          >
            <Icon name="close" />
          </button>
        </div>
        <button className="consumer-new" onClick={startChat} disabled={busy}>
          <Icon name="plus" />
          <span>{t("New conversation", "नयाँ कुराकानी")}</span>
          <Icon name="arrow-right" />
        </button>
        <div className="consumer-history-header">
          <span className="consumer-history-label">
            {t("Conversations", "कुराकानीहरू")}
          </span>
          <span className="consumer-history-count">{chats.length}</span>
        </div>
        <nav aria-label={t("Conversations", "कुराकानीहरू")}>
          {[...chats].reverse().map((c) => {
            const isCurrent = chat.id === c.id;
            const label = c.messages.length
              ? c.title
              : t("New conversation", "नयाँ कुराकानी");
            const canDelete = chats.length > 1 || c.messages.length > 0;
            return (
              <div
                key={c.id}
                className={`consumer-chat-row ${isCurrent ? "is-active" : ""}`}
              >
                <button
                  className="consumer-chat-item"
                  disabled={busy}
                  title={label}
                  aria-current={isCurrent ? "page" : undefined}
                  onClick={() => {
                    setActive(c.id);
                    setMenu(false);
                    setError("");
                    setInput("");
                  }}
                >
                  <Icon name="chat" />
                  <span>{label}</span>
                </button>
                {canDelete && (
                  <button
                    className="consumer-chat-delete"
                    disabled={busy}
                    onClick={() => deleteChat(c.id)}
                    aria-label={t("Remove conversation", "कुराकानी हटाउनुहोस्")}
                    title={t("Remove conversation", "कुराकानी हटाउनुहोस्")}
                  >
                    <Icon name="trash" />
                  </button>
                )}
              </div>
            );
          })}
        </nav>
        <div className="consumer-sidebar-bottom">
          <div className="consumer-source-note">
            <span className="consumer-source-note-icon" aria-hidden="true">
              <Icon name="book" />
            </span>
            <strong>
              {t("Clarity starts with a source.", "स्पष्टताको आधार, स्रोत।")}
            </strong>
            <p>
              {t(
                "Every cited answer brings you closer to the original document.",
                "उद्धृत उत्तरबाट मूल कागजातसम्म पुग्नुहोस्।",
              )}
            </p>
          </div>
          <p className="consumer-tab-note">
            {t(
              "Conversations stay in this tab and clear on refresh.",
              "कुराकानी यस ट्याबमा रहन्छ र रिफ्रेस गर्दा हट्छ।",
            )}
          </p>
          <Link href="/admin" className="consumer-admin-link">
            <Icon name="shield" />
            <span>{t("Admin console", "प्रशासक कन्सोल")}</span>
            <Icon name="arrow-right" />
          </Link>
        </div>
      </aside>
      <main
        className="consumer-main"
        id="consumer-main"
        inert={menu || undefined}
      >
        <header className="consumer-topbar">
          <div className="consumer-topbar-title">
            <button
              ref={menuToggle}
              className="consumer-menu"
              onClick={() => setMenu(!menu)}
              aria-label="Toggle navigation"
              aria-controls="consumer-navigation"
              aria-expanded={menu}
            >
              <Icon name="menu" />
            </button>
            <span>{t("Public assistant", "सार्वजनिक सहायक")}</span>
            <span className="consumer-breadcrumb">/</span>
            <strong title={activeTitle}>{activeTitle}</strong>
            <span className="consumer-status-pill">
              <span className="consumer-status-dot" aria-hidden="true" />
              {t("Cited documents", "उद्धृत कागजात")}
            </span>
          </div>
          <div className="consumer-topbar-actions">
            <div className="language-switch" role="group" aria-label="Language">
              <button
                aria-pressed={language === "en"}
                onClick={() => setLanguage("en")}
              >
                English
              </button>
              <button
                lang="ne"
                aria-pressed={language === "ne"}
                onClick={() => setLanguage("ne")}
              >
                नेपाली
              </button>
            </div>
            <button
              className="consumer-help"
              title={t("How GovAssist works", "GovAssist कसरी काम गर्छ")}
              aria-label={t("How GovAssist works", "GovAssist कसरी काम गर्छ")}
              onClick={() => helpDialog.current?.showModal()}
            >
              <Icon name="help" />
            </button>
          </div>
        </header>
        <div className="consumer-scroll">
          {chat.messages.length === 0 ? (
            <section className="consumer-welcome">
              <div className="consumer-intro">
                <Icon name="sparkles" />
                <span>
                  {t(
                    "Official document guidance · Nepal",
                    "आधिकारिक कागजात मार्गदर्शन · नेपाल",
                  )}
                </span>
              </div>
              <h1>
                {t("Public services.", "सार्वजनिक सेवा।")}
                <br />
                <em>{t("A little more clarity.", "अलि बढी स्पष्टता।")}</em>
              </h1>
              <p>
                {t(
                  "Make sense of Nepal’s public services, one question at a time. Get clear answers backed directly by official documents and page citations.",
                  "नेपालका सार्वजनिक सेवाबारे एक-एक प्रश्न गर्दै बुझ्नुहोस्। आधिकारिक कागजात र पृष्ठ उद्धरणसहित स्पष्ट उत्तर पाउनुहोस्।",
                )}
              </p>
              <div className="consumer-prompt-heading">
                <span>{t("Suggested questions", "सुझाव गरिएका प्रश्नहरू")}</span>
                <span>
                  {t(
                    "Select a prompt to start, then tailor it to your case",
                    "प्रश्न छान्नुहोस् र आफ्नो अवस्थाअनुसार परिमार्जन गर्नुहोस्",
                  )}
                </span>
              </div>
              <div className="consumer-prompts">
                {suggestions.map((item) => (
                  <button
                    key={item.theme}
                    className={`prompt-card ${item.theme}`}
                    onClick={() => choosePrompt(item.question)}
                    disabled={busy}
                  >
                    <span className="prompt-card-top">
                      <span className="prompt-card-icon" aria-hidden="true">
                        <Icon name={item.icon} />
                      </span>
                      <Icon name="arrow-right" className="prompt-card-arrow" />
                    </span>
                    <span className="prompt-card-label">{item.label}</span>
                    <span className="prompt-card-question">
                      {item.question}
                    </span>
                  </button>
                ))}
              </div>
              <div className="consumer-welcome-foot">
                <span className="consumer-trust-item">
                  <Icon name="book" />
                  <span>
                    {t(
                      "Grounded in official PDFs",
                      "आधिकारिक PDF मा आधारित",
                    )}
                  </span>
                </span>
                <span className="consumer-trust-item">
                  <Icon name="shield" />
                  <span>
                    {t("Page-level verification", "पृष्ठ तहको प्रमाण")}
                  </span>
                </span>
                <span className="consumer-trust-item">
                  <Icon name="globe" />
                  <span>{t("English & नेपाली", "नेपाली र English")}</span>
                </span>
              </div>
            </section>
          ) : (
            <div className="consumer-messages" role="log" aria-live="polite">
              {chat.messages.map((m, i) => (
                <article className={`consumer-message ${m.role}`} key={i}>
                  {m.role === "assistant" && (
                    <BrandMark className="message-mark" />
                  )}
                  <div className="consumer-message-body">
                    <div className="consumer-message-label">
                      {m.role === "user" ? t("You", "तपाईं") : "GovAssist"}
                      {m.role === "assistant" &&
                        m.sources &&
                        m.sources.length > 0 && (
                          <span className="consumer-message-mode">
                            {m.mode === "extractive"
                              ? t("Original source excerpts", "मूल स्रोतका अंश")
                              : t("Document library", "कागजात भण्डार")}
                          </span>
                        )}
                    </div>
                    {m.role === "assistant" ? (
                      <AnswerContent
                        text={m.text}
                        sourceCount={m.sources?.length}
                        onCitation={(n) =>
                          m.sources?.[n] && review(m.sources[n])
                        }
                      />
                    ) : (
                      <div className="consumer-message-text">{m.text}</div>
                    )}
                    {m.sources && m.sources.length > 0 && (
                      <div className="consumer-sources">
                        <span className="consumer-sources-heading">
                          <Icon name="book" />
                          {t("Cited sources", "उद्धृत स्रोतहरू")} (
                          {m.sources.length})
                        </span>
                        {m.sources.map((source, n) => (
                          <button
                            key={`${source.chunk_id}:${n}`}
                            onClick={() => review(source)}
                          >
                            <span className="source-index">{n + 1}</span>
                            <Icon name="file" />
                            <span className="source-title">{source.title}</span>
                            <span className="source-page">
                              {t("p.", "पृ.")} {source.page}
                            </span>
                            <Icon name="arrow-right" />
                          </button>
                        ))}
                      </div>
                    )}
                    {m.role === "assistant" && (
                      <div className="answer-tools">
                        <CopyAnswer text={m.text} language={language} />
                        {m.warning && (
                          <details
                            className="consumer-answer-note"
                            open={m.mode === "extractive"}
                          >
                            <summary>
                              <Icon name="alert" />
                              {t("About this answer", "यस उत्तरबारे")}
                            </summary>
                            <p>{m.warning}</p>
                          </details>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              ))}
              <div ref={bottom} />
            </div>
          )}
          {busy && (
            <div className="consumer-thinking" role="status">
              <BrandMark />
              <div className="consumer-thinking-pill">
                <span className="thinking-dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  {t(
                    "Searching official documents…",
                    "आधिकारिक कागजात खोज्दैछु…",
                  )}
                </span>
              </div>
            </div>
          )}
        </div>
        <div className="consumer-compose-area">
          {error && (
            <p className="consumer-error" role="alert">
              <Icon name="alert" />
              <span>{error}</span>
            </p>
          )}
          <form
            className={`consumer-composer ${highlightComposer ? "is-highlighted" : ""}`}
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
              placeholder={t(
                "Ask a question about Nepal’s public services…",
                "नेपालका सार्वजनिक सेवाबारे प्रश्न सोध्नुहोस्…",
              )}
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
            <div className="consumer-composer-footer">
              <span className="composer-language">
                <Icon name="globe" />
                {t(
                  "Ask in English or नेपाली",
                  "नेपाली वा English मा सोध्नुहोस्",
                )}
              </span>
              <span className="composer-key-hint">
                {input.length >= 800
                  ? `${input.length} / 1000`
                  : t(
                      "Enter to send · Shift + Enter for new line",
                      "पठाउन Enter · नयाँ पङ्क्तिका लागि Shift + Enter",
                    )}
              </span>
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label={
                  busy ? t("Working", "खोज्दैछु") : t("Send", "पठाउनुहोस्")
                }
              >
                <Icon name="arrow-up" />
              </button>
            </div>
          </form>
          <p className="consumer-disclaimer">
            {t(
              "A helpful starting point. Always verify cited sources before making an official decision.",
              "सहयोगी जानकारीको सुरुवात। आधिकारिक निर्णय गर्नुअघि उद्धृत स्रोतसँग रुजु गर्नुहोस्।",
            )}
          </p>
        </div>
      </main>
      <dialog
        ref={helpDialog}
        className="consumer-guide"
        aria-labelledby="consumer-guide-title"
        onClick={(event) => {
          if (event.target === event.currentTarget) helpDialog.current?.close();
        }}
      >
        <div className="consumer-guide-heading">
          <BrandMark />
          <button
            onClick={() => helpDialog.current?.close()}
            aria-label="Close guide"
          >
            <Icon name="close" />
          </button>
        </div>
        <h2 id="consumer-guide-title">
          {t("Every answer has a source.", "हरेक उत्तरको आधार, स्रोत।")}
        </h2>
        <p>
          {t(
            "GovAssist searches indexed official documents to answer your questions with direct, inspectable citations.",
            "GovAssist ले सूचीकृत आधिकारिक कागजात खोजेर प्रत्यक्ष र जाँच्न मिल्ने उद्धरणसहित उत्तर दिन्छ।",
          )}
        </p>
        <ul className="consumer-guide-steps">
          <li>
            <Icon name="chat" />
            <span>
              {t(
                "Ask one clear question at a time in English or Nepali.",
                "एक पटकमा एउटा स्पष्ट प्रश्न नेपाली वा English मा सोध्नुहोस्।",
              )}
            </span>
          </li>
          <li>
            <Icon name="book" />
            <span>
              {t(
                "Select any numbered citation or source card to inspect the exact document page.",
                "मूल कागजातको पृष्ठ हेर्न कुनै पनि नम्बर वा स्रोत कार्डमा क्लिक गर्नुहोस्।",
              )}
            </span>
          </li>
          <li>
            <Icon name="shield" />
            <span>
              {t(
                "Conversations stay private in this browser tab and clear on refresh.",
                "कुराकानी यसै ब्राउजर ट्याबमा रहन्छ र रिफ्रेस गर्दा हट्छ।",
              )}
            </span>
          </li>
        </ul>
        <button
          className="primary-button"
          onClick={() => helpDialog.current?.close()}
        >
          <span>{t("Got it", "बुझेँ")}</span>
          <Icon name="check" />
        </button>
      </dialog>
    </div>
  );
}

function CopyAnswer({ text, language }: { text: string; language: Language }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2200);
    return () => clearTimeout(timer);
  }, [status]);
  return (
    <button
      className={`copy-answer ${status === "copied" ? "is-copied" : ""}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setStatus("copied");
        } catch {
          setStatus("failed");
        }
      }}
      aria-label={
        language === "en" ? "Copy answer" : "उत्तर प्रतिलिपि गर्नुहोस्"
      }
    >
      <Icon name={status === "copied" ? "check" : "copy"} />
      <span role="status">
        {status === "copied"
          ? language === "en"
            ? "Copied"
            : "प्रतिलिपि भयो"
          : status === "failed"
            ? language === "en"
              ? "Copy unavailable"
              : "प्रतिलिपि भएन"
            : language === "en"
              ? "Copy answer"
              : "उत्तर प्रतिलिपि"}
      </span>
    </button>
  );
}
