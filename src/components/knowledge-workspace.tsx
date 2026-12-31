"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Language } from "@/lib/services";
import EvidenceViewer, { type EvidenceSelection } from "./evidence-viewer";
import AnswerContent from "./answer-content";
import { Icon } from "./ui-icons";

type User = { id: string; name: string; email: string; role: "USER" | "ADMIN" };
type Document = {
  id: string;
  title: string;
  source_url: string;
  department: string;
  language: string;
  status: string;
  detail: string;
  page_count: number;
  chunk_count: number;
  created_at: string;
};
type Evidence = {
  citation?: number;
  chunk_id: string;
  document_id: string;
  title: string;
  page: number;
  excerpt: string;
  score: number;
  source_url: string;
  document_url: string;
};
type Answer = {
  answer: string;
  mode: string;
  retrieval_mode: string;
  sources: Evidence[];
  warning: string | null;
  elapsed_ms: number;
  query_id: string | null;
};
type History = {
  id: string;
  question: string;
  response: Answer;
  created_at: string;
  feedback: string | null;
};
type Readiness = {
  ready: boolean;
  runtime_ready: boolean;
  corpus: { reindex_required: number; empty: boolean };
  checks: Record<string, { ready: boolean }>;
};
type Health = {
  document_count: number;
  embedding_backend: string;
  generation_backend: string;
  ocr_backend: string;
  vector_backend: string;
};

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/knowledge/${path}`, {
    ...init,
    signal: AbortSignal.timeout(155000),
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json();
  if (!response.ok)
    throw Object.assign(
      new Error(
        typeof data.detail === "string"
          ? data.detail
          : "Please check your entries and try again.",
      ),
      { status: response.status },
    );
  return data;
}

const json = (data: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(data),
});

async function fetchWorkspaceSnapshot(onUnauthorized?: () => void) {
  const [docs, status, readinessResult] = await Promise.all([
    api<Document[]>("documents").catch((error) => {
      if (error.status === 401) onUnauthorized?.();
      throw error;
    }),
    api<Health>("health"),
    fetch("/api/knowledge/readiness", { signal: AbortSignal.timeout(8000) })
      .then((response) => response.json())
      .catch(() => null),
  ]);
  return {
    docs,
    status,
    readiness:
      readinessResult && typeof readinessResult.ready === "boolean"
        ? (readinessResult as Readiness)
        : null,
  };
}

export default function KnowledgeWorkspace({
  language,
  onSignedOut,
  initialTab = "ask",
}: {
  language: Language;
  onSignedOut?: () => void;
  initialTab?: "ask" | "documents";
}) {
  const t = (en: string, ne: string) => (language === "en" ? en : ne);
  const [evidenceSelection, setEvidenceSelection] =
    useState<EvidenceSelection | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [readiness, setReadiness] = useState<Readiness | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [history, setHistory] = useState<History[]>([]);
  const [tab, setTab] = useState<"ask" | "documents" | "history">(initialTab);
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [asked, setAsked] = useState("");
  const [searchResults, setSearchResults] = useState<Evidence[] | null>(null);
  const [searchMode, setSearchMode] = useState("");
  const [busy, setBusy] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const [initializing, setInitializing] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const snapshot = await fetchWorkspaceSnapshot(onSignedOut);
    setDocuments(snapshot.docs);
    setHealth(snapshot.status);
    setReadiness(snapshot.readiness);
  }, [onSignedOut]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      api<User>("auth/me").catch(() => null),
      fetchWorkspaceSnapshot(onSignedOut),
    ])
      .then(([account, snapshot]) => {
        if (!mounted) return;
        setUser(account);
        setDocuments(snapshot.docs);
        setHealth(snapshot.status);
        setReadiness(snapshot.readiness);
        if (!account) onSignedOut?.();
      })
      .catch((e) => {
        if (mounted) setError((e as Error).message);
      })
      .finally(() => {
        if (mounted) setInitializing(false);
      });
    return () => {
      mounted = false;
    };
  }, [onSignedOut]);

  useEffect(() => {
    if (!documents.some((d) => ["processing", "deleting"].includes(d.status)))
      return;
    const interval = setInterval(() => {
      fetchWorkspaceSnapshot(onSignedOut)
        .then((snapshot) => {
          setDocuments(snapshot.docs);
          setHealth(snapshot.status);
          setReadiness(snapshot.readiness);
        })
        .catch(() => {});
    }, 2500);
    return () => clearInterval(interval);
  }, [documents, onSignedOut]);

  async function loadHistory() {
    try {
      setHistory(await api<History[]>("history"));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function logout() {
    setAuthBusy(true);
    try {
      await api("auth/logout", { method: "POST" });
      setUser(null);
      onSignedOut?.();
      setHistory([]);
      setAnswer(null);
      setTab("ask");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAuthBusy(false);
    }
  }

  async function query(searchOnly = false) {
    if (!question.trim() || busy) return;
    setBusy(true);
    setError("");
    setSearchResults(null);
    setAnswer(null);
    setAsked(question);
    try {
      if (searchOnly) {
        const result = await api<{
          results: Evidence[];
          retrieval_mode: string;
        }>("search", json({ question, language }));
        setSearchResults(result.results);
        setSearchMode(result.retrieval_mode);
      } else {
        setAnswer(await api<Answer>("query", json({ question, language })));
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(form: HTMLFormElement) {
    setUploadBusy(true);
    setError("");
    setMessage("");
    try {
      await api("documents", { method: "POST", body: new FormData(form) });
      form.reset();
      await refresh();
      setMessage(
        t(
          "Document received. Indexing starts automatically.",
          "कागजात प्राप्त भयो। अनुक्रमण स्वचालित रूपमा सुरु हुन्छ।",
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploadBusy(false);
    }
  }

  async function documentAction(id: string, action: "delete" | "reindex") {
    setError("");
    setDeleting(id);
    try {
      await api(`documents/${id}${action === "reindex" ? "/reindex" : ""}`, {
        method: action === "delete" ? "DELETE" : "POST",
      });
      setConfirmDelete(null);
      setAnswer(null);
      setSearchResults(null);
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setDeleting(null);
    }
  }

  async function feedback(value: "helpful" | "unhelpful") {
    if (!answer?.query_id) return;
    try {
      await api(`history/${answer.query_id}/feedback`, json({ value }));
      setMessage(
        t(
          "Thank you. Your feedback was saved.",
          "धन्यवाद। तपाईंको प्रतिक्रिया सुरक्षित भयो।",
        ),
      );
    } catch (e) {
      setError((e as Error).message);
    }
  }

  function evidenceCard(item: Evidence, index: number) {
    return (
      <article className="evidence-card" key={`${item.chunk_id}:${index}`}>
        <div className="evidence-heading">
          <span className="citation-number">
            {item.citation ?? index + 1}
          </span>
          <div>
            <h3>{item.title}</h3>
            <span>
              {t("PDF page", "PDF पृष्ठ")} {item.page} ·{" "}
              {t("Retrieval score", "खोज स्कोर")} {item.score.toFixed(3)}
            </span>
          </div>
        </div>
        <blockquote>{item.excerpt}</blockquote>
        <div className="evidence-links">
          <button
            className="text-button"
            onClick={() =>
              setEvidenceSelection({
                documentId: item.document_id,
                page: item.page,
                chunkId: item.chunk_id,
                excerpt: item.excerpt,
              })
            }
          >
            <Icon name="book" />
            {t("Review cited page", "उद्धृत पृष्ठ जाँच्नुहोस्")}
          </button>
          <a href={item.source_url} target="_blank" rel="noreferrer">
            <span>{t("Official source", "आधिकारिक स्रोत")}</span>
            <Icon name="external" />
          </a>
        </div>
      </article>
    );
  }

  const readyCount = documents.filter((d) =>
    ["ready", "partial_ocr"].includes(d.status),
  ).length;
  const initials = user?.name
    ? user.name
        .split(/\s+/)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "AD";

  return (
    <div className="knowledge-workspace">
      {evidenceSelection && (
        <EvidenceViewer
          selection={evidenceSelection}
          language={language}
          onClose={() => setEvidenceSelection(null)}
        />
      )}
      <div className="knowledge-heading">
        <div>
          <span className="eyebrow">
            {t("Knowledge Workspace", "कागजात कार्यक्षेत्र")}
          </span>
          <h1>
            {t("Trusted documents, clearly managed.", "विश्वसनीय कागजात व्यवस्थापन।")}
          </h1>
          <p>
            {t(
              "Upload official PDFs, verify indexed passages, and test retrieval quality across your document library.",
              "आधिकारिक PDF अपलोड गर्नुहोस्, सूचीकृत अंश जाँच्नुहोस् र कागजात भण्डारको खोज गुणस्तर परीक्षण गर्नुहोस्।",
            )}
          </p>
        </div>
        <div className="account-actions">
          {user ? (
            <>
              <span className="account-avatar" aria-hidden="true">
                {initials}
              </span>
              <span className="account-name">
                {user.name}
                <small>
                  {user.role === "ADMIN"
                    ? t("Administrator", "प्रशासक")
                    : t("Citizen account", "नागरिक खाता")}
                </small>
              </span>
              <button
                className="secondary-button"
                onClick={logout}
                disabled={authBusy}
              >
                {t("Sign out", "साइन आउट")}
              </button>
            </>
          ) : (
            <Link className="secondary-button" href="/admin">
              {t("Admin sign in", "प्रशासक साइन इन")}
            </Link>
          )}
        </div>
      </div>

      {error && (
        <div className="knowledge-error" role="alert">
          <span>{error}</span>
          <button
            className="text-button"
            onClick={() => {
              setError("");
              refresh().catch((e) => setError((e as Error).message));
            }}
          >
            <Icon name="refresh" />
            {t("Retry", "पुनः प्रयास")}
          </button>
        </div>
      )}
      {message && (
        <div className="notice" role="status">
          <span>{message}</span>
          <button className="text-button" onClick={() => setMessage("")}>
            {t("Dismiss", "बन्द गर्नुहोस्")}
          </button>
        </div>
      )}
      {readiness && !readiness.runtime_ready && (
        <div className="notice" role="status">
          {t(
            "Some assistant features are unavailable. Please retry shortly, or browse the document library.",
            "सहायकका केही सुविधा उपलब्ध छैनन्। केही समयपछि प्रयास गर्नुहोस् वा कागजात भण्डार हेर्नुहोस्।",
          )}
        </div>
      )}
      {readiness && readiness.corpus.reindex_required > 0 && (
        <div className="notice" role="status">
          {user?.role === "ADMIN"
            ? t(
                "Some documents need reindexing before semantic search can use them. Reindex them in the document library.",
                "अर्थमा आधारित खोजका लागि केही कागजात पुनः अनुक्रमण गर्नुपर्छ। कागजात भण्डारमा पुनः अनुक्रमण गर्नुहोस्।",
              )
            : t(
                "The document library is being prepared for semantic search. Some documents are not searchable yet.",
                "कागजात भण्डार अर्थमा आधारित खोजका लागि तयार हुँदैछ। केही कागजात अझै खोज्न मिल्दैनन्।",
              )}
        </div>
      )}

      <div className="knowledge-stats-grid">
        <div className="knowledge-stat-card">
          <span className="knowledge-stat-icon" aria-hidden="true">
            <Icon name="database" />
          </span>
          <div>
            <span className="knowledge-stat-label">
              {t("Searchable library", "खोज्न मिल्ने भण्डार")}
            </span>
            <span className="knowledge-stat-value">
              {readyCount}{" "}
              {t(
                readyCount === 1 ? "indexed document" : "indexed documents",
                "सूचीकृत कागजात",
              )}
            </span>
          </div>
        </div>
        <div className="knowledge-stat-card">
          <span className="knowledge-stat-icon" aria-hidden="true">
            <Icon name="layers" />
          </span>
          <div>
            <span className="knowledge-stat-label">
              {t("Retrieval engine", "खोज प्रणाली")}
            </span>
            <span className="knowledge-stat-value">
              {health?.embedding_backend === "ollama"
                ? t("Semantic retrieval", "अर्थमा आधारित खोज")
                : t("Keyword baseline", "शब्दमा आधारित खोज")}
            </span>
          </div>
        </div>
        <div className="knowledge-stat-card">
          <span className="knowledge-stat-icon" aria-hidden="true">
            <Icon name="cpu" />
          </span>
          <div>
            <span className="knowledge-stat-label">
              {t("Answer synthesis", "उत्तर उत्पादन")}
            </span>
            <span className="knowledge-stat-value">
              {health?.generation_backend === "gemini"
                ? t("Gemini generation", "Gemini उत्तर उत्पादन")
                : health?.generation_backend === "ollama"
                  ? t("Local generation", "स्थानीय उत्तर उत्पादन")
                  : t("Evidence excerpts", "मूल प्रमाणका अंश")}
            </span>
          </div>
        </div>
      </div>

      <nav
        className="knowledge-tabs"
        aria-label={t("Document workspace", "कागजात कार्यक्षेत्र")}
      >
        <button aria-pressed={tab === "ask"} onClick={() => setTab("ask")}>
          <Icon name="search" />
          <span>{t("Ask & search", "प्रश्न तथा खोज")}</span>
        </button>
        <button
          aria-pressed={tab === "documents"}
          onClick={() => {
            setTab("documents");
            refresh().catch((e) => setError((e as Error).message));
          }}
        >
          <Icon name="file" />
          <span>{t("Document library", "कागजात भण्डार")}</span>
          <span className="tab-count-pill">{documents.length}</span>
        </button>
        <button
          aria-pressed={tab === "history"}
          onClick={() => {
            setTab("history");
            if (user) loadHistory();
          }}
        >
          <Icon name="clock" />
          <span>{t("My questions", "मेरा प्रश्न")}</span>
        </button>
      </nav>

      {tab === "ask" && (
        <>
          <section className="panel document-question">
            <h2>{t("Test the knowledge base", "कागजात भण्डार परीक्षण गर्नुहोस्")}</h2>
            <p>
              {t(
                "Answers use the documents in this library. Citations refer to PDF page positions.",
                "उत्तर यस भण्डारका कागजातमा आधारित हुन्छन्। उद्धरणले PDF पृष्ठको क्रम जनाउँछ।",
              )}
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                query();
              }}
            >
              <label htmlFor="document-question" className="sr-only">
                {t(
                  "Question about government documents",
                  "सरकारी कागजातबारे प्रश्न",
                )}
              </label>
              <textarea
                id="document-question"
                rows={3}
                value={question}
                maxLength={1000}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={t(
                  "Ask in English or नेपाली…",
                  "नेपाली वा English मा सोध्नुहोस्…",
                )}
                required
              />
              <div className="question-actions">
                <small>{question.length} / 1000</small>
                <button
                  className="secondary-button"
                  type="button"
                  disabled={busy || !question.trim() || !health}
                  onClick={() => query(true)}
                >
                  <Icon name="search" />
                  <span>{t("Search documents", "कागजात खोज्नुहोस्")}</span>
                </button>
                <button
                  className="primary-button"
                  disabled={busy || !question.trim() || !health}
                >
                  <Icon name="sparkles" />
                  <span>
                    {busy
                      ? t("Finding evidence…", "प्रमाण खोज्दै…")
                      : t("Ask a question", "प्रश्न सोध्नुहोस्")}
                  </span>
                </button>
              </div>
            </form>
          </section>
          {busy && (
            <p className="knowledge-loading" role="status">
              {t(
                "Retrieving relevant pages and preparing your answer…",
                "सम्बन्धित पृष्ठ र उत्तर तयार हुँदैछ…",
              )}
            </p>
          )}
          {answer && (
            <section className="answer-section" aria-live="polite">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">
                    {t("Your question", "तपाईंको प्रश्न")}
                  </span>
                  <h2>{asked}</h2>
                </div>
                <span className="badge">
                  {answer.mode === "rag"
                    ? "RAG"
                    : answer.mode === "no-evidence"
                      ? t("No evidence", "प्रमाण भेटिएन")
                      : t("Source excerpts", "स्रोतका अंश")}{" "}
                  · {answer.elapsed_ms} ms
                </span>
              </div>
              <div className="panel answer-panel">
                <AnswerContent
                  text={answer.answer}
                  sourceCount={answer.sources.length}
                  onCitation={(n) => {
                    const source = answer.sources[n];
                    if (source) {
                      setEvidenceSelection({
                        documentId: source.document_id,
                        page: source.page,
                        chunkId: source.chunk_id,
                        excerpt: source.excerpt,
                      });
                    }
                  }}
                />
                {answer.warning && (
                  <p className="answer-warning">{answer.warning}</p>
                )}
                {answer.query_id && (
                  <div className="feedback-actions">
                    <span>{t("Was this useful?", "के यो उपयोगी भयो?")}</span>
                    <button onClick={() => feedback("helpful")}>
                      <Icon name="thumbs-up" />
                      <span>{t("Helpful", "उपयोगी")}</span>
                    </button>
                    <button onClick={() => feedback("unhelpful")}>
                      <Icon name="thumbs-down" />
                      <span>{t("Needs improvement", "सुधार आवश्यक")}</span>
                    </button>
                  </div>
                )}
              </div>
              {answer.sources.length > 0 && (
                <>
                  <h3 className="evidence-title">
                    {t(
                      "Supporting evidence",
                      "समर्थन गर्ने प्रमाण",
                    )}
                  </h3>
                  <p className="fine-print">
                    {t(
                      "Scores rank passages for retrieval; they are not confidence or accuracy percentages.",
                      "स्कोर खोजका लागि अंशको क्रम हो; यो विश्वास वा शुद्धताको प्रतिशत होइन।",
                    )}
                  </p>
                  <div className="evidence-grid">
                    {answer.sources.map(evidenceCard)}
                  </div>
                </>
              )}
            </section>
          )}
          {searchResults && (
            <section className="answer-section">
              <h2>{t("Document search results", "कागजात खोज नतिजा")}</h2>
              <p className="fine-print">
                {searchMode === "semantic"
                  ? t("Semantic search", "अर्थमा आधारित खोज")
                  : t(
                      "Keyword baseline search",
                      "शब्दमा आधारित प्रारम्भिक खोज",
                    )}{" "}
                · {searchResults.length} {t("matching passages", "मिल्दो अंश")}
              </p>
              <div className="evidence-grid">
                {searchResults.map(evidenceCard)}
              </div>
              {searchResults.length === 0 && (
                <div className="empty-state">
                  <span className="empty-state-icon" aria-hidden="true">
                    <Icon name="search" />
                  </span>
                  <h3>
                    {t(
                      "No supporting passages found.",
                      "समर्थन गर्ने अंश भेटिएन।",
                    )}
                  </h3>
                  <p>
                    {t(
                      "Try a more specific question or add a relevant official document.",
                      "थप स्पष्ट प्रश्न वा सम्बन्धित आधिकारिक कागजात थप्नुहोस्।",
                    )}
                  </p>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {tab === "documents" && (
        <>
          <div className="section-heading">
            <div>
              <h2>
                {t("Document library", "कागजात भण्डार")}
              </h2>
              <p>
                {t(
                  "Official documents uploaded and reviewed by an administrator.",
                  "प्रशासकले अपलोड र समीक्षा गरेका सार्वजनिक कागजात।",
                )}
              </p>
            </div>
            <button
              className="secondary-button"
              onClick={() => refresh().catch((e) => setError((e as Error).message))}
            >
              <Icon name="refresh" />
              <span>{t("Refresh", "रिफ्रेस")}</span>
            </button>
          </div>
          {user?.role === "ADMIN" && (
            <section className="panel upload-panel">
              <h2>{t("Add an official PDF", "आधिकारिक PDF थप्नुहोस्")}</h2>
              <p>
                {t(
                  "Confirm the PDF matches its official source before uploading. Source URLs are recorded; their contents are not automatically verified.",
                  "अपलोडअघि PDF आधिकारिक स्रोतसँग मिलेको पुष्टि गर्नुहोस्। स्रोत URL राखिन्छ; सामग्री स्वचालित प्रमाणीकरण हुँदैन।",
                )}
              </p>
              <form
                className="knowledge-form upload-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  upload(e.currentTarget);
                }}
              >
                <label>
                  {t("Document title", "कागजात शीर्षक")}
                  <input
                    name="title"
                    maxLength={200}
                    placeholder={t(
                      "e.g. Passport Application Guidelines",
                      "जस्तै: राहदानी आवेदन निर्देशन",
                    )}
                    required
                  />
                </label>
                <label>
                  {t("Department", "विभाग")}
                  <input
                    name="department"
                    maxLength={150}
                    placeholder={t(
                      "e.g. Department of Passports",
                      "जस्तै: राहदानी विभाग",
                    )}
                    required
                  />
                </label>
                <label className="full-width">
                  {t("Official source URL", "आधिकारिक स्रोत URL")}
                  <input
                    name="source_url"
                    type="url"
                    placeholder="https://…gov.np/…"
                    maxLength={2000}
                    required
                  />
                </label>
                <label>
                  {t("Document language", "कागजातको भाषा")}
                  <select name="language" defaultValue="en">
                    <option value="en">English</option>
                    <option value="ne">नेपाली</option>
                    <option value="mixed">English + नेपाली</option>
                  </select>
                </label>
                <label>
                  {t("PDF file", "PDF फाइल")}
                  <input
                    name="file"
                    type="file"
                    accept="application/pdf,.pdf"
                    required
                  />
                  <small>
                    {t("Up to 10 MB · 250 pages", "१० MB सम्म · २५० पृष्ठ")}
                  </small>
                </label>
                <button className="primary-button" disabled={uploadBusy}>
                  <Icon name="upload" />
                  <span>
                    {uploadBusy
                      ? t("Uploading…", "अपलोड हुँदैछ…")
                      : t("Upload & index", "अपलोड तथा अनुक्रमण")}
                  </span>
                </button>
              </form>
            </section>
          )}
          <div className="document-list">
            {documents.map((doc) => (
              <article className="panel document-row" key={doc.id}>
                <div className="document-row-heading">
                  <div>
                    <h3>{doc.title}</h3>
                    <div className="document-meta">
                      <span className="document-meta-pill">
                        {doc.department}
                      </span>
                      <span className="document-meta-pill">
                        {doc.language.toUpperCase()}
                      </span>
                      <span className="document-meta-pill">
                        {doc.page_count} {t("pages", "पृष्ठ")}
                      </span>
                      <span className="document-meta-pill">
                        {doc.chunk_count} {t("passages", "अंश")}
                      </span>
                    </div>
                  </div>
                  <span className={`document-state state-${doc.status}`}>
                    {(
                      {
                        processing: t("Processing", "प्रशोधन हुँदैछ"),
                        deleting: t("Deleting", "हटाउँदैछ"),
                        delete_failed: t("Deletion failed", "हटाउन असफल"),
                        ready: t("Indexed", "सूचीकृत"),
                        partial_ocr: t(
                          "Partial · OCR needed",
                          "आंशिक · OCR आवश्यक",
                        ),
                        needs_ocr: t("OCR needed", "OCR आवश्यक"),
                        failed: t("Processing failed", "प्रशोधन असफल"),
                      } as Record<string, string>
                    )[doc.status] ?? doc.status}
                  </span>
                </div>
                {doc.detail && <p className="fine-print">{doc.detail}</p>}
                <div className="document-actions">
                  {doc.page_count > 0 && (
                    <button
                      className="text-button"
                      onClick={() =>
                        setEvidenceSelection({ documentId: doc.id, page: 1 })
                      }
                    >
                      <Icon name="book" />
                      {t("Review pages", "पृष्ठ जाँच्नुहोस्")}
                    </button>
                  )}
                  <a href={doc.source_url} target="_blank" rel="noreferrer">
                    <span>{t("Official source", "आधिकारिक स्रोत")}</span>
                    <Icon name="external" />
                  </a>
                  {["ready", "partial_ocr"].includes(doc.status) && (
                    <a
                      href={`/api/knowledge/documents/${doc.id}/file`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Icon name="file" />
                      <span>{t("Read PDF", "PDF पढ्नुहोस्")}</span>
                    </a>
                  )}
                  {user?.role === "ADMIN" &&
                    !["processing", "deleting"].includes(doc.status) && (
                      <>
                        <button
                          className="text-button"
                          disabled={
                            deleting === doc.id ||
                            doc.status === "delete_failed"
                          }
                          onClick={() => documentAction(doc.id, "reindex")}
                        >
                          <Icon name="refresh" />
                          {t("Reindex", "पुनः अनुक्रमण")}
                        </button>
                        {confirmDelete === doc.id ? (
                          <>
                            <span>
                              {t(
                                "Delete document and index?",
                                "कागजात र अनुक्रमण हटाउने?",
                              )}
                            </span>
                            <button
                              className="danger-button"
                              disabled={deleting === doc.id}
                              onClick={() => documentAction(doc.id, "delete")}
                            >
                              <Icon name="trash" />
                              {t("Confirm delete", "हटाउने पुष्टि")}
                            </button>
                            <button
                              className="text-button"
                              onClick={() => setConfirmDelete(null)}
                            >
                              {t("Cancel", "रद्द")}
                            </button>
                          </>
                        ) : (
                          <button
                            className="text-button danger"
                            onClick={() => setConfirmDelete(doc.id)}
                          >
                            <Icon name="trash" />
                            {t("Delete", "हटाउनुहोस्")}
                          </button>
                        )}
                      </>
                    )}
                </div>
              </article>
            ))}
          </div>
          {documents.length === 0 && (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <Icon name="file" />
              </span>
              <h3>
                {initializing
                  ? t("Loading the library…", "भण्डार लोड हुँदैछ…")
                  : t(
                      "A new library, ready to grow.",
                      "नयाँ भण्डार, विस्तारका लागि तयार।",
                    )}
              </h3>
              <p>
                {t(
                  "An administrator can add a public government PDF. It will become searchable after indexing.",
                  "प्रशासकले सार्वजनिक सरकारी PDF थप्न सक्छन्। अनुक्रमणपछि खोज्न मिल्छ।",
                )}
              </p>
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <>
          <div className="section-heading">
            <div>
              <h2>{t("Your recent questions", "तपाईंका हालका प्रश्न")}</h2>
              <p>
                {t(
                  "Only your account can access this history.",
                  "यो इतिहास तपाईंको खाताले मात्र हेर्न सक्छ।",
                )}
              </p>
            </div>
            {user && history.length > 0 && (
              <button
                className="text-button danger"
                onClick={async () => {
                  try {
                    await api("history", { method: "DELETE" });
                    setHistory([]);
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                <Icon name="trash" />
                {t("Clear history", "इतिहास हटाउनुहोस्")}
              </button>
            )}
          </div>
          {!user ? (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <Icon name="lock" />
              </span>
              <h3>
                {t(
                  "Keep your research together.",
                  "आफ्नो खोज एकै ठाउँमा राख्नुहोस्।",
                )}
              </h3>
              <p>
                {t(
                  "Sign in to save questions and revisit their evidence.",
                  "प्रश्न र प्रमाण सुरक्षित राख्न साइन इन गर्नुहोस्।",
                )}
              </p>
              <Link className="primary-button" href="/admin">
                {t("Admin sign in", "प्रशासक साइन इन")}
              </Link>
            </div>
          ) : history.length === 0 ? (
            <div className="empty-state">
              <span className="empty-state-icon" aria-hidden="true">
                <Icon name="clock" />
              </span>
              <h3>{t("No saved questions yet.", "अहिलेसम्म प्रश्न छैन।")}</h3>
              <p>
                {t(
                  "Ask a question while signed in to save it here.",
                  "साइन इन गरेर सोधेको प्रश्न यहाँ सुरक्षित हुन्छ।",
                )}
              </p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((item) => (
                <button
                  className="panel history-item"
                  key={item.id}
                  onClick={() => {
                    setAsked(item.question);
                    setAnswer({ ...item.response, query_id: item.id });
                    setTab("ask");
                  }}
                >
                  <div className="history-item-content">
                    <strong>{item.question}</strong>
                    <small>
                      <span>
                        {new Date(item.created_at).toLocaleString(
                          language === "ne" ? "ne-NP" : "en-US",
                        )}
                      </span>
                      <span className="document-meta-pill">
                        {item.response.sources.length} {t("sources", "स्रोत")}
                      </span>
                      {item.feedback && (
                        <span className="document-meta-pill">
                          {item.feedback}
                        </span>
                      )}
                    </small>
                  </div>
                  <Icon name="arrow-right" />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      <div className="knowledge-footnote">
        {t(
          "Educational research project. Answers depend on the indexed documents. Verify current requirements with the responsible office. This service does not provide legal advice or process government applications.",
          "शैक्षिक अनुसन्धान परियोजना। उत्तर सूचीकृत कागजातमा निर्भर हुन्छ। हालको आवश्यकता सम्बन्धित कार्यालयसँग पुष्टि गर्नुहोस्। यसले कानुनी सल्लाह वा सरकारी आवेदन प्रशोधन गर्दैन।",
        )}
      </div>
    </div>
  );
}
