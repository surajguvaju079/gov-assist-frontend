"use client";

import { useEffect, useRef, useState } from "react";
import KnowledgeWorkspace from "./knowledge-workspace";
import {
  searchServices,
  services,
  type AssistantReply,
  type Language,
  type Service,
} from "@/lib/services";

type View = "knowledge" | "services" | "saved" | "assistant" | "about";
type Progress = Record<string, number[]>;
type Message = {
  role: "user" | "assistant";
  text: string;
  sources?: AssistantReply["sources"];
  serviceIds?: string[];
};
type IconName =
  | "grid"
  | "bookmark"
  | "spark"
  | "info"
  | "search"
  | "check"
  | "globe"
  | "file"
  | "card"
  | "tax"
  | "external"
  | "close"
  | "menu"
  | "print"
  | "chevron";
function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    bookmark: <path d="M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4z" />,
    spark: (
      <>
        <path d="m12 3 2.7 6.3L21 12l-6.3 2.7L12 21l-2.7-6.3L3 12l6.3-2.7z" />
        <path d="M21 2v4m-2-2h4" />
      </>
    ),
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6m0-10v1" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),
    file: (
      <>
        <path d="M14 3H6v18h12V7zM14 3v5h4M9 12h6m-6 4h6" />
      </>
    ),
    card: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8" cy="11" r="2" />
        <path d="M5 16c0-3 6-3 6 0m3-6h4m-4 4h4" />
      </>
    ),
    tax: (
      <>
        <path d="M5 3h14v18l-3-2-4 2-4-2-3 2zM8 7h8m-8 4h5m-5 4h8" />
      </>
    ),
    external: (
      <>
        <path d="M14 3h7v7m0-7L11 13M10 4H4v16h16v-6" />
      </>
    ),
    close: <path d="m6 6 12 12M6 18 18 6" />,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
    print: (
      <>
        <path d="M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z" />
      </>
    ),
    chevron: <path d="m9 5 7 7-7 7" />,
  };
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}
function Mountains() {
  return (
    <svg
      className="mountains"
      viewBox="0 0 500 300"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="365" cy="72" r="39" fill="#b8d9ff" opacity=".18" />
      <path
        d="m0 300 139-198 72 86L305 31l195 269"
        fill="#8cb5f3"
        opacity=".12"
      />
      <path
        d="m141 105 24 60-27-13-20 15zm164-74 51 92-34-18-20 11-16-18-30 18z"
        fill="#fff"
        opacity=".55"
      />
      <path
        d="m70 300 153-150 87 91 66-81 124 140"
        fill="#99c4ff"
        opacity=".15"
      />
      <path d="m223 150 28 50-25-12-26 12z" fill="#fff" opacity=".4" />
      <path d="M10 291c110-18 216-17 490-2" stroke="#bfdcff" opacity=".3" />
      <path
        d="M412 222v-69m0 2 26 12-26 2m0 1 33 17-33 1"
        stroke="#cde1ff"
        strokeWidth="2"
      />
    </svg>
  );
}
function NepalFlag() {
  return (
    <svg width="19" height="24" viewBox="0 0 22 28" aria-hidden="true">
      <path
        d="M2 1v26h18L7 15h11L2 1Z"
        fill="#d9314f"
        stroke="#244f9b"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M5 9a3 3 0 0 0 5 2 3 3 0 0 1-5-2Z" fill="white" />
      <circle cx="8" cy="21" r="2.3" fill="white" />
    </svg>
  );
}
const storageKey = "govassist-preparation-v1";

export default function GovAssist() {
  const [language, setLanguage] = useState<Language>("en");
  const [view, setView] = useState<View>("knowledge");
  const [selected, setSelected] = useState<Service | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [saved, setSaved] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress>({});
  const [storageReady, setStorageReady] = useState(false);
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const chatEnd = useRef<HTMLDivElement>(null);
  const t = (en: string, ne: string) => (language === "en" ? en : ne);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.saved))
          setSaved(
            data.saved.filter((id: unknown) =>
              services.some((s) => s.id === id),
            ),
          );
        if (data.progress && typeof data.progress === "object") {
          const clean: Progress = {};
          services.forEach((s) => {
            if (Array.isArray(data.progress[s.id]))
              clean[s.id] = [
                ...new Set<number>(
                  data.progress[s.id].filter(
                    (n: unknown) =>
                      Number.isInteger(n) &&
                      Number(n) >= 0 &&
                      Number(n) < s.checklist.length,
                  ),
                ),
              ];
          });
          setProgress(clean);
        }
        if (data.language === "ne") setLanguage("ne");
      }
    } catch {
      setNotice(
        "Browser storage is unavailable or contains invalid data. Changes may not persist.",
      );
    }
    setStorageReady(true);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [messages, sending]);
  function persist(
    nextSaved = saved,
    nextProgress = progress,
    nextLanguage = language,
  ) {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          saved: nextSaved,
          progress: nextProgress,
          language: nextLanguage,
        }),
      );
    } catch {
      setNotice(
        t(
          "Your changes could not be saved on this browser.",
          "यस ब्राउजरमा परिवर्तन सुरक्षित गर्न सकिएन।",
        ),
      );
    }
  }
  function navigate(next: View) {
    setView(next);
    setSelected(null);
    setMobileNav(false);
    setNotice("");
  }
  function openGuide(service: Service) {
    setSelected(service);
    setMobileNav(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function toggleSave(id: string) {
    const next = saved.includes(id)
      ? saved.filter((s) => s !== id)
      : [...saved, id];
    setSaved(next);
    persist(next);
  }
  function toggleCheck(service: Service, index: number) {
    const checked = progress[service.id] ?? [];
    const next = {
      ...progress,
      [service.id]: checked.includes(index)
        ? checked.filter((i) => i !== index)
        : [...checked, index],
    };
    const nextSaved = saved.includes(service.id)
      ? saved
      : [...saved, service.id];
    setProgress(next);
    setSaved(nextSaved);
    persist(nextSaved, next);
  }
  async function ask(input: string) {
    const value = input.trim();
    if (!value || sending) return;
    setMessages((m) => [...m, { role: "user", text: value }]);
    setQuestion("");
    setSending(true);
    setChatError("");
    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: value, language }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error("Assistant unavailable");
      const data: AssistantReply = await response.json();
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text: data.answer,
          sources: data.sources,
          serviceIds: data.serviceIds,
        },
      ]);
    } catch {
      setChatError(
        t(
          "Could not get an answer. Please try again.",
          "उत्तर प्राप्त भएन। फेरि प्रयास गर्नुहोस्।",
        ),
      );
      setQuestion(value);
    } finally {
      setSending(false);
    }
  }
  const results = searchServices(query, category).filter(
    (s) => view !== "saved" || saved.includes(s.id),
  );
  const navItems: { id: View; icon: IconName; label: string }[] = [
    {
      id: "knowledge",
      icon: "file",
      label: t("Document intelligence", "कागजात जानकारी"),
    },
    {
      id: "services",
      icon: "grid",
      label: t("Explore services", "सेवाहरू खोज्नुहोस्"),
    },
    { id: "saved", icon: "bookmark", label: t("My preparation", "मेरो तयारी") },
    {
      id: "assistant",
      icon: "spark",
      label: t("Service guide helper", "सेवा गाइड सहायक"),
    },
    {
      id: "about",
      icon: "info",
      label: t("About this project", "परियोजनाको बारेमा"),
    },
  ];
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        {t("Skip to content", "मुख्य सामग्रीमा जानुहोस्")}
      </a>
      {mobileNav && (
        <button
          className="nav-scrim"
          aria-label={t("Close navigation", "नेभिगेसन बन्द गर्नुहोस्")}
          onClick={() => setMobileNav(false)}
        />
      )}
      <aside className={`sidebar ${mobileNav ? "is-open" : ""}`}>
        <button
          className="brand"
          onClick={() => navigate("knowledge")}
          aria-label="GovAssist home"
        >
          <span className="brand-symbol">ग</span>
          <span>
            GovAssist<span className="brand-country">NEPAL · नेपाल</span>
          </span>
        </button>
        <div className="sidebar-label">
          {t("YOUR SERVICE COMPANION", "तपाईंको सेवा साथी")}
        </div>
        <nav aria-label={t("Main navigation", "मुख्य नेभिगेसन")}>
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                navigate(item.id);
                setQuery("");
                setCategory("all");
              }}
              className={`nav-item ${view === item.id ? "active" : ""}`}
              aria-current={view === item.id ? "page" : undefined}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.id === "saved" && saved.length > 0 && (
                <span className="nav-count">{saved.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-help">
          <span className="small-icon">
            <Icon name="spark" />
          </span>
          <h3>
            {t("A little help goes a long way.", "सानो सहयोग, सजिलो यात्रा।")}
          </h3>
          <p>
            {t(
              "Find your next step, in your own language.",
              "आफ्नै भाषामा अर्को कदम खोज्नुहोस्।",
            )}
          </p>
          <button onClick={() => navigate("knowledge")}>
            {t("Talk to GovAssist", "GovAssist सँग कुरा गर्नुहोस्")}
            <Icon name="chevron" size={16} />
          </button>
        </div>
        <div className="sidebar-footer">
          <span className="nepal-flag" aria-hidden="true">
            <NepalFlag />
          </span>
          <span>
            {t("Made for people in Nepal", "नेपालका नागरिकका लागि")}
            <small>
              {t(
                "Independent student project",
                "स्वतन्त्र विद्यार्थी परियोजना",
              )}
            </small>
          </span>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="icon-button mobile-menu"
              onClick={() => setMobileNav(!mobileNav)}
              aria-expanded={mobileNav}
              aria-label="Toggle navigation"
            >
              <Icon name="menu" />
            </button>
            <span>{t("Citizen workspace", "नागरिक कार्यक्षेत्र")}</span>
            <span className="topbar-divider">/</span>
            <strong>
              {selected
                ? selected.title[language]
                : navItems.find((n) => n.id === view)?.label}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="mvp-label">MVP</span>
            <button
              className="language-switch"
              onClick={() => {
                const next = language === "en" ? "ne" : "en";
                setLanguage(next);
                persist(saved, progress, next);
              }}
            >
              <Icon name="globe" size={17} />
              {language === "en" ? "नेपाली" : "English"}
            </button>
            <span
              className="guest-avatar"
              aria-label={t("GovAssist workspace", "GovAssist कार्यक्षेत्र")}
            >
              G
            </span>
          </div>
        </header>
        <main id="main" className="main-content">
          {notice && (
            <div className="notice" role="status">
              {notice}
              <button
                className="icon-button"
                onClick={() => setNotice("")}
                aria-label="Dismiss"
              >
                <Icon name="close" size={16} />
              </button>
            </div>
          )}
          {selected ? (
            <>
              <button className="back-button" onClick={() => setSelected(null)}>
                {t("Back to workspace", "कार्यस्थानमा फर्कनुहोस्")}
              </button>
              <div className="detail-heading">
                <div>
                  <span className={`service-icon ${selected.category}`}>
                    <Icon
                      name={
                        selected.category === "travel"
                          ? "file"
                          : selected.category === "identity"
                            ? "card"
                            : "tax"
                      }
                      size={27}
                    />
                  </span>
                  <h1>{selected.title[language]}</h1>
                  <p>{selected.description[language]}</p>
                </div>
                <button
                  disabled={!storageReady}
                  className="secondary-button"
                  onClick={() => toggleSave(selected.id)}
                >
                  <Icon
                    name={saved.includes(selected.id) ? "check" : "bookmark"}
                  />
                  {saved.includes(selected.id)
                    ? t("Saved", "सुरक्षित")
                    : t("Save guide", "गाइड सुरक्षित गर्नुहोस्")}
                </button>
              </div>
              <div className="detail-layout">
                <section className="panel">
                  <div className="panel-heading">
                    <h2>
                      {t(
                        "Your path, step by step",
                        "तपाईंको यात्रा, चरणबद्ध रूपमा",
                      )}
                    </h2>
                    <span className="badge">
                      {t("Preparation guide", "तयारी गाइड")}
                    </span>
                  </div>
                  <ol className="steps">
                    {selected.steps.map((step, i) => (
                      <li key={i}>
                        <span className="step-number">{i + 1}</span>
                        <div>
                          <h3>{step[language]}</h3>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="source-box">
                    <Icon name="globe" />
                    <div>
                      <strong>
                        {t("Go to the source", "आधिकारिक स्रोत हेर्नुहोस्")}
                      </strong>
                      <a
                        href={selected.source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {selected.source.title}
                        <Icon name="external" size={14} />
                      </a>
                      <small>
                        {t("Source reviewed", "स्रोत हेरिएको मिति")}:{" "}
                        {selected.reviewedAt}
                      </small>
                    </div>
                  </div>
                  <a
                    className="primary-button portal-link"
                    href={selected.portal}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {t("Open official portal", "आधिकारिक पोर्टल खोल्नुहोस्")}
                    <Icon name="external" size={17} />
                  </a>
                  <p className="fine-print">
                    {t(
                      "Applications are completed on the government’s website. Requirements can vary; confirm them with the relevant office.",
                      "आवेदन सरकारी वेबसाइटमा पूरा गरिन्छ। आवश्यकता फरक हुन सक्छ; सम्बन्धित कार्यालयसँग पुष्टि गर्नुहोस्।",
                    )}
                  </p>
                </section>
                <section className="panel checklist-panel">
                  <div className="panel-heading">
                    <h2>{t("My preparation checklist", "मेरो तयारी सूची")}</h2>
                    <button
                      className="icon-button"
                      onClick={() => window.print()}
                      aria-label={t(
                        "Print checklist",
                        "सूची प्रिन्ट गर्नुहोस्",
                      )}
                    >
                      <Icon name="print" />
                    </button>
                  </div>
                  <p>
                    {t(
                      "Check things off as you get ready.",
                      "तयारी भएपछि सूचीमा चिन्ह लगाउनुहोस्।",
                    )}
                  </p>
                  <div className="progress-label">
                    <span>{t("Preparation progress", "तयारी प्रगति")}</span>
                    <strong>
                      {progress[selected.id]?.length ?? 0}/
                      {selected.checklist.length}
                    </strong>
                  </div>
                  <progress
                    value={progress[selected.id]?.length ?? 0}
                    max={selected.checklist.length}
                  />
                  <div className="checklist">
                    {selected.checklist.map((item, i) => (
                      <label key={i}>
                        <input
                          type="checkbox"
                          disabled={!storageReady}
                          checked={progress[selected.id]?.includes(i) ?? false}
                          onChange={() => toggleCheck(selected, i)}
                        />
                        <span>{item[language]}</span>
                      </label>
                    ))}
                  </div>
                  {progress[selected.id]?.length ===
                    selected.checklist.length && (
                    <div className="complete-message">
                      <Icon name="check" />
                      {t(
                        "Preparation checklist complete. Confirm your next step on the official portal.",
                        "तयारी सूची पूरा भयो। आधिकारिक पोर्टलमा अर्को चरण पुष्टि गर्नुहोस्।",
                      )}
                    </div>
                  )}
                  <div className="local-note">
                    <Icon name="info" size={16} />
                    {t(
                      "Saved on this browser. This is your preparation progress, not an application status.",
                      "यस ब्राउजरमा सुरक्षित। यो तयारी प्रगति हो, आवेदनको स्थिति होइन।",
                    )}
                  </div>
                </section>
              </div>
            </>
          ) : view === "knowledge" ? (
            <KnowledgeWorkspace language={language} />
          ) : view === "assistant" ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">
                    {t("A CLEARER NEXT STEP", "अर्को कदम सजिलो")}
                  </span>
                  <h1>
                    {t(
                      "Let’s work it out together.",
                      "सँगै बुझौँ, सजिलो बनाऔँ।",
                    )}
                  </h1>
                  <p>
                    {t(
                      "Ask about the services in our guides, in English or Nepali.",
                      "हाम्रा गाइडका सेवाबारे अंग्रेजी वा नेपालीमा सोध्नुहोस्।",
                    )}
                  </p>
                </div>
                <span className="badge">
                  <Icon name="spark" size={15} />
                  {t("Guide-based assistant", "गाइडमा आधारित सहायक")}
                </span>
              </div>
              <section className="chat-panel panel">
                <div className="chat-header">
                  <span className="assistant-avatar">
                    <Icon name="spark" size={24} />
                  </span>
                  <div>
                    <strong>GovAssist</strong>
                    <small>
                      {t(
                        "Answers from our service guides · No live status access",
                        "सेवा गाइडमा आधारित उत्तर · प्रत्यक्ष स्थिति जाँच हुँदैन",
                      )}
                    </small>
                  </div>
                  {messages.length > 0 && (
                    <button
                      className="text-button"
                      disabled={sending}
                      onClick={() => {
                        setMessages([]);
                        setChatError("");
                      }}
                    >
                      {t("Clear chat", "कुराकानी हटाउनुहोस्")}
                    </button>
                  )}
                </div>
                <div className="chat-messages" role="log" aria-live="polite">
                  {messages.length === 0 && (
                    <div className="chat-welcome">
                      <span className="welcome-spark">
                        <Icon name="spark" size={32} />
                      </span>
                      <h2>
                        {t(
                          "What would you like to prepare for?",
                          "कुन सेवाको तयारी गर्न चाहनुहुन्छ?",
                        )}
                      </h2>
                      <p>
                        {t(
                          "Choose a question to get started.",
                          "सुरु गर्न प्रश्न छान्नुहोस्।",
                        )}
                      </p>
                      <div className="suggestions">
                        {[
                          t(
                            "How do I apply for a passport?",
                            "राहदानीको आवेदन कसरी दिने?",
                          ),
                          t(
                            "Where do I start my National ID?",
                            "राष्ट्रिय परिचयपत्र कहाँबाट सुरु गर्ने?",
                          ),
                          t(
                            "Help me find PAN services",
                            "प्यान सेवा खोज्न सहयोग गर्नुहोस्",
                          ),
                        ].map((q) => (
                          <button key={q} onClick={() => ask(q)}>
                            {q}
                            <Icon name="chevron" size={16} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {messages.map((m, i) => (
                    <div key={i} className={`message ${m.role}`}>
                      <span className="message-author">
                        {m.role === "user" ? t("You", "तपाईं") : "GovAssist"}
                      </span>
                      <div className="message-text">{m.text}</div>
                      {m.sources?.map((s) => (
                        <a
                          className="chat-source"
                          key={s.url}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <Icon name="globe" size={14} />
                          {s.title}
                          <Icon name="external" size={13} />
                        </a>
                      ))}
                      {m.serviceIds?.map((id) => (
                        <button
                          key={id}
                          className="text-button"
                          onClick={() =>
                            openGuide(services.find((s) => s.id === id)!)
                          }
                        >
                          {t("Open preparation guide", "तयारी गाइड खोल्नुहोस्")}{" "}
                          · {services.find((s) => s.id === id)?.title[language]}
                        </button>
                      ))}
                    </div>
                  ))}
                  {sending && (
                    <p className="thinking" role="status">
                      {t(
                        "Finding the relevant guide…",
                        "सम्बन्धित गाइड खोज्दै…",
                      )}
                    </p>
                  )}
                  <div ref={chatEnd} />
                </div>
                {chatError && (
                  <p className="error-message" role="alert">
                    {chatError}
                  </p>
                )}
                <form
                  className="chat-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    ask(question);
                  }}
                >
                  <label className="sr-only" htmlFor="question">
                    {t("Your question", "तपाईंको प्रश्न")}
                  </label>
                  <input
                    id="question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    maxLength={1000}
                    placeholder={t(
                      "Ask about a public service…",
                      "सार्वजनिक सेवाबारे सोध्नुहोस्…",
                    )}
                    disabled={sending}
                  />
                  <button
                    className="primary-button"
                    disabled={sending || !question.trim()}
                  >
                    {t("Send", "पठाउनुहोस्")}
                  </button>
                </form>
                <p className="chat-disclaimer">
                  {t(
                    "Uses keyword retrieval, not a generative AI model. Please don’t share personal document numbers.",
                    "शब्दमा आधारित खोज प्रयोग हुन्छ, जेनेरेटिभ AI होइन। व्यक्तिगत कागजात नम्बर साझा नगर्नुहोस्।",
                  )}
                </p>
              </section>
            </>
          ) : view === "about" ? (
            <>
              <div className="page-heading">
                <div>
                  <span className="eyebrow">GOVASSIST NEPAL</span>
                  <h1>
                    {t(
                      "Less confusion. More confidence.",
                      "कम अन्योल। बढी आत्मविश्वास।",
                    )}
                  </h1>
                  <p>
                    {t(
                      "A student-built foundation for accessible public-service information.",
                      "सहज सार्वजनिक सेवा जानकारीका लागि विद्यार्थीले बनाएको आधार।",
                    )}
                  </p>
                </div>
              </div>
              <div className="about-grid">
                <section className="panel">
                  <h2>
                    {t("What you can do today", "अहिले के गर्न सक्नुहुन्छ")}
                  </h2>
                  <p>
                    {t(
                      "Search indexed public PDFs, inspect page-level evidence, and save questions to your account. You can also explore service guides and keep preparation checklists.",
                      "सार्वजनिक PDF खोज्नुहोस्, पृष्ठसहित प्रमाण हेर्नुहोस् र खातामा प्रश्न सुरक्षित राख्नुहोस्। सेवा गाइड र तयारी सूची पनि उपलब्ध छन्।",
                    )}
                  </p>
                  <h2>{t("Your information", "तपाईंको जानकारी")}</h2>
                  <p>
                    {t(
                      "Guide bookmarks, checklist progress, and language stay in this browser. Document questions are sent to the document service; questions asked while signed in and their feedback are stored in your account. You can clear them under My questions.",
                      "गाइड, तयारी प्रगति र भाषा यस ब्राउजरमा रहन्छन्। कागजातबारे प्रश्न कागजात सेवामा पठाइन्छन्। साइन इन गरेर सोधेका प्रश्न र प्रतिक्रिया खातामा सुरक्षित हुन्छन्; मेरा प्रश्नबाट हटाउन सकिन्छ।",
                    )}
                  </p>
                  <button
                    className="secondary-button"
                    disabled={!storageReady}
                    onClick={() => {
                      setSaved([]);
                      setProgress({});
                      setLanguage("en");
                      persist([], {}, "en");
                      setNotice(
                        "Saved guides, checklist progress, and language preference cleared.",
                      );
                    }}
                  >
                    {t("Clear saved preparation", "सुरक्षित तयारी हटाउनुहोस्")}
                  </button>
                </section>
                <section className="panel">
                  <h2>{t("Independent by design", "स्वतन्त्र परियोजना")}</h2>
                  <p>
                    {t(
                      "GovAssist is not affiliated with the Government of Nepal. It does not accept applications, store identity documents, determine eligibility, or provide live government application tracking.",
                      "GovAssist नेपाल सरकारसँग आबद्ध छैन। यसले आवेदन लिँदैन, परिचयपत्र भण्डारण गर्दैन, योग्यता निर्धारण वा प्रत्यक्ष आवेदन स्थिति जाँच गर्दैन।",
                    )}
                  </p>
                  <h2>{t("Our official sources", "हाम्रा आधिकारिक स्रोत")}</h2>
                  <div className="source-list">
                    {services.map((s) => (
                      <a
                        key={s.id}
                        href={s.source.url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {s.source.title}
                        <Icon name="external" size={16} />
                      </a>
                    ))}
                  </div>
                </section>
              </div>
            </>
          ) : (
            <>
              {view === "services" ? (
                <>
                  <div className="greeting">
                    <span>
                      {t(
                        "NAMASTE, WELCOME TO GOVASSIST",
                        "नमस्ते, GOVASSIST मा स्वागत छ",
                      )}
                    </span>
                    <span className="country-tag">
                      <span aria-hidden="true">
                        <NepalFlag />
                      </span>
                      {t("Built for Nepal", "नेपालका लागि")}
                    </span>
                  </div>
                  <section className="hero">
                    <div className="hero-content">
                      <span className="hero-kicker">
                        <span />
                        {t(
                          "PUBLIC SERVICES, MADE CLEARER",
                          "सार्वजनिक सेवा, अब अझ सहज",
                        )}
                      </span>
                      <h1>
                        {t("Your next step,", "तपाईंको अर्को कदम,")}
                        <br />
                        <span>{t("a little simpler.", "अझ सरल।")}</span>
                      </h1>
                      <p>
                        {t(
                          "Understand the process. Prepare with confidence. Find the government services you need, all in one place.",
                          "प्रक्रिया बुझ्नुहोस्। ढुक्कसँग तयारी गर्नुहोस्। आवश्यक सरकारी सेवाहरू एकै ठाउँमा खोज्नुहोस्।",
                        )}
                      </p>
                      <button
                        className="hero-button"
                        onClick={() =>
                          document.getElementById("service-search")?.focus()
                        }
                      >
                        <Icon name="search" size={18} />
                        {t("Find a service", "सेवा खोज्नुहोस्")}
                      </button>
                    </div>
                    <Mountains />
                    <span className="hero-caption">
                      {t(
                        "A clearer path starts here.",
                        "सहज यात्रा यहीँबाट सुरु हुन्छ।",
                      )}
                    </span>
                  </section>
                  <div className="benefit-strip">
                    <span>
                      <Icon name="globe" size={18} />
                      {t("English & नेपाली", "नेपाली र English")}
                    </span>
                    <span>
                      <Icon name="check" size={18} />
                      {t("Links to official sources", "आधिकारिक स्रोतका लिंक")}
                    </span>
                    <span>
                      <Icon name="bookmark" size={18} />
                      {t("Preparation at your pace", "आफ्नै गतिमा तयारी")}
                    </span>
                  </div>
                </>
              ) : (
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">
                      {t("ONE STEP AT A TIME", "एक पटकमा एक कदम")}
                    </span>
                    <h1>
                      {t(
                        "Your preparation, in one place.",
                        "तपाईंको तयारी, एकै ठाउँमा।",
                      )}
                    </h1>
                    <p>
                      {t(
                        "Pick up where you left off. Saved on this browser.",
                        "छोडेको ठाउँबाट अघि बढ्नुहोस्। यस ब्राउजरमा सुरक्षित।",
                      )}
                    </p>
                  </div>
                </div>
              )}
              <section
                className="service-section"
                aria-labelledby="services-title"
              >
                <div className="section-heading">
                  <div>
                    <h2 id="services-title">
                      {view === "saved"
                        ? t("Saved guides", "सुरक्षित गाइड")
                        : t(
                            "What can we help you with?",
                            "हामी के सहयोग गर्न सक्छौँ?",
                          )}
                    </h2>
                    <p>
                      {t(
                        "Practical guides to help you get started.",
                        "सुरु गर्न सहयोग गर्ने उपयोगी गाइडहरू।",
                      )}
                    </p>
                  </div>
                  <span className="result-count">
                    {results.length} {t("guides", "गाइड")}
                  </span>
                </div>
                <div className="search-row">
                  <div className="search-field">
                    <Icon name="search" />
                    <label htmlFor="service-search" className="sr-only">
                      {t("Search services", "सेवा खोज्नुहोस्")}
                    </label>
                    <input
                      id="service-search"
                      type="search"
                      placeholder={t(
                        "Search for passport, National ID, PAN…",
                        "राहदानी, परिचयपत्र, प्यान खोज्नुहोस्…",
                      )}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div
                  className="filters"
                  aria-label={t("Service categories", "सेवा वर्गहरू")}
                >
                  {[
                    ["all", t("All services", "सबै सेवा")],
                    [
                      "identity",
                      t("Identity & citizenship", "पहिचान तथा नागरिकता"),
                    ],
                    ["travel", t("Travel & passport", "यात्रा तथा राहदानी")],
                    ["tax", t("Tax & finance", "कर तथा वित्त")],
                  ].map(([id, label]) => (
                    <button
                      key={id}
                      className={category === id ? "selected" : ""}
                      aria-pressed={category === id}
                      onClick={() => setCategory(id)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="service-grid">
                  {results.map((service) => (
                    <article className="service-card" key={service.id}>
                      <div className="card-top">
                        <span className={`service-icon ${service.category}`}>
                          <Icon
                            name={
                              service.category === "travel"
                                ? "file"
                                : service.category === "identity"
                                  ? "card"
                                  : "tax"
                            }
                            size={25}
                          />
                        </span>
                        <button
                          className={`icon-button save-button ${saved.includes(service.id) ? "is-saved" : ""}`}
                          disabled={!storageReady}
                          onClick={() => toggleSave(service.id)}
                          aria-pressed={saved.includes(service.id)}
                          aria-label={`${saved.includes(service.id) ? t("Unsave", "हटाउनुहोस्") : t("Save", "सुरक्षित गर्नुहोस्")} ${service.title[language]}`}
                        >
                          <Icon
                            name={
                              saved.includes(service.id) ? "check" : "bookmark"
                            }
                          />
                        </button>
                      </div>
                      <span className="card-category">
                        {service.category === "travel"
                          ? t("TRAVEL & PASSPORT", "यात्रा तथा राहदानी")
                          : service.category === "identity"
                            ? t("IDENTITY", "पहिचान")
                            : t("TAX & FINANCE", "कर तथा वित्त")}
                      </span>
                      <h3>
                        <button onClick={() => openGuide(service)}>
                          {service.title[language]}
                        </button>
                      </h3>
                      <p>{service.description[language]}</p>
                      <div className="card-office">
                        <Icon name="globe" size={14} />
                        {service.office[language]}
                      </div>
                      {view === "saved" && (
                        <div className="card-progress">
                          <progress
                            value={progress[service.id]?.length ?? 0}
                            max={service.checklist.length}
                          />
                          <span>
                            {progress[service.id]?.length ?? 0}/
                            {service.checklist.length} {t("prepared", "पूरा")}
                          </span>
                        </div>
                      )}
                      <button
                        className="card-action"
                        onClick={() => openGuide(service)}
                      >
                        {t("View service guide", "सेवा गाइड हेर्नुहोस्")}
                        <Icon name="chevron" size={17} />
                      </button>
                    </article>
                  ))}
                </div>
                {results.length === 0 && (
                  <div className="empty-state">
                    <Icon
                      name={view === "saved" ? "bookmark" : "search"}
                      size={32}
                    />
                    <h3>
                      {view === "saved" && saved.length === 0
                        ? t(
                            "Your next steps belong here.",
                            "तपाईंको अर्को कदम यहाँ रहन्छ।",
                          )
                        : t("No matching guides yet.", "मिल्दो गाइड भेटिएन।")}
                    </h3>
                    <p>
                      {view === "saved" && saved.length === 0
                        ? t(
                            "Save a service guide to keep your preparation close.",
                            "तयारीका लागि सेवा गाइड सुरक्षित गर्नुहोस्।",
                          )
                        : t(
                            "Try passport, National ID, or PAN, or clear your filters.",
                            "राहदानी, परिचयपत्र वा प्यान खोज्नुहोस्।",
                          )}
                    </p>
                    <button
                      className="secondary-button"
                      onClick={() => {
                        navigate("services");
                        setQuery("");
                        setCategory("all");
                      }}
                    >
                      {t("Explore all services", "सबै सेवा हेर्नुहोस्")}
                    </button>
                  </div>
                )}
              </section>
              <section className="assistant-banner">
                <span className="banner-icon">
                  <Icon name="spark" size={28} />
                </span>
                <div>
                  <span className="eyebrow">
                    {t("A HELPING HAND", "सहयोगी हात")}
                  </span>
                  <h2>
                    {t(
                      "Not sure where to start? Just ask.",
                      "कहाँबाट सुरु गर्ने? सोध्नुहोस्।",
                    )}
                  </h2>
                  <p>
                    {t(
                      "Our guide-based assistant can help you find your next step.",
                      "हाम्रो सहायकले तपाईंलाई अर्को कदम खोज्न मद्दत गर्छ।",
                    )}
                  </p>
                </div>
                <button
                  className="secondary-button"
                  onClick={() => navigate("assistant")}
                >
                  {t("Ask GovAssist", "GovAssist लाई सोध्नुहोस्")}
                  <Icon name="spark" size={17} />
                </button>
              </section>
            </>
          )}
          <footer className="main-footer">
            <span>© {new Date().getFullYear()} GovAssist Nepal</span>
            <span>
              {t(
                "An independent project. Always confirm details with the official office.",
                "स्वतन्त्र परियोजना। विवरण सम्बन्धित कार्यालयसँग पुष्टि गर्नुहोस्।",
              )}
            </span>
            <button onClick={() => navigate("about")}>
              {t("About & privacy", "बारेमा तथा गोपनीयता")}
            </button>
          </footer>
        </main>
      </div>
    </div>
  );
}
