"use client";

import { useEffect, useRef, useState } from "react";
import type { Language } from "@/lib/services";
import { Icon } from "./ui-icons";

export type EvidenceSelection = {
  documentId: string;
  page: number;
  chunkId?: string;
  excerpt?: string;
};
type PageSummary = {
  page: number;
  state: "indexed" | "needs_ocr" | "not_recorded";
  passage_count: number;
  indexed_at: string | null;
};
type Detail = {
  id: string;
  title: string;
  department: string;
  source_url: string;
  sha256: string;
  status: string;
  detail: string;
  page_count: number;
  pages: PageSummary[];
  snapshot_available: boolean;
};
type PageContent = {
  page: number;
  text: string | null;
  state: PageSummary["state"];
  indexed_at: string | null;
  passages: { id: string; position: number; content: string }[];
};

async function read<T>(path: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(`/api/knowledge/${path}`, {
    signal,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok)
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : "The evidence could not be loaded.",
    );
  return data;
}

function highlight(text: string, query: string) {
  const needle = query.trim().normalize("NFC");
  if (!needle) return text;
  const pattern = new RegExp(
    `(${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`,
    "giu",
  );
  return text
    .split(pattern)
    .map((part, index) => (index % 2 ? <mark key={index}>{part}</mark> : part));
}

export default function EvidenceViewer({
  selection,
  language,
  onClose,
}: {
  selection: EvidenceSelection;
  language: Language;
  onClose: () => void;
}) {
  const t = (en: string, ne: string) => (language === "en" ? en : ne);
  const dialog = useRef<HTMLDialogElement>(null);
  const [retry, setRetry] = useState(0);
  const [selectedPage, setSelectedPage] = useState<number | null>(null);
  const [mode, setMode] = useState<"text" | "pdf">("text");
  const [query, setQuery] = useState("");
  const [copyStatus, setCopyStatus] = useState("");

  const detailKey = `${selection.documentId}:${selection.page}:${retry}`;
  const [detailState, setDetailState] = useState<{
    key: string;
    detail: Detail | null;
    error: string;
  }>({ key: "", detail: null, error: "" });

  const detail = detailState.key === detailKey ? detailState.detail : null;
  const detailError = detailState.key === detailKey ? detailState.error : "";
  const detailLoading = detailState.key !== detailKey;

  const clampedInitialPage = detail
    ? Math.min(Math.max(1, selection.page), Math.max(1, detail.page_count))
    : selection.page;
  const page = selectedPage ?? clampedInitialPage;
  const missingPage = Boolean(
    detail && detail.page_count > 0 && clampedInitialPage !== selection.page,
  );

  const pageKey = detail?.page_count ? `${detail.id}:${page}:${retry}` : "";
  const [pageState, setPageState] = useState<{
    key: string;
    content: PageContent | null;
    error: string;
  }>({ key: "", content: null, error: "" });

  const content =
    pageKey && pageState.key === pageKey ? pageState.content : null;
  const pageError = pageKey && pageState.key === pageKey ? pageState.error : "";
  const pageLoading = Boolean(pageKey) && pageState.key !== pageKey;

  const loading = detailLoading || pageLoading;
  const error = detailError || pageError;

  useEffect(() => {
    const current = dialog.current;
    const previousOverflow = document.body.style.overflow;
    current?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    read<Detail>(`documents/${selection.documentId}`, controller.signal)
      .then((data) => {
        setDetailState({ key: detailKey, detail: data, error: "" });
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setDetailState({
            key: detailKey,
            detail: null,
            error: (e as Error).message,
          });
        }
      });
    return () => controller.abort();
  }, [selection.documentId, detailKey]);

  useEffect(() => {
    if (!detail?.page_count || !pageKey) return;
    const controller = new AbortController();
    read<PageContent>(`documents/${detail.id}/pages/${page}`, controller.signal)
      .then((data) => {
        setPageState({ key: pageKey, content: data, error: "" });
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setPageState({
            key: pageKey,
            content: null,
            error: (e as Error).message,
          });
        }
      });
    return () => controller.abort();
  }, [detail, page, pageKey]);

  useEffect(() => {
    if (content && selection.chunkId && page === selection.page) {
      dialog.current
        ?.querySelector('[data-highlighted="true"]')
        ?.scrollIntoView({ block: "nearest" });
    }
  }, [content, selection.chunkId, selection.page, page]);

  function changePage(next: number) {
    setSelectedPage(next);
    setQuery("");
    setCopyStatus("");
  }

  const fileUrl = `/api/knowledge/documents/${selection.documentId}/file#page=${page}&zoom=page-width`;
  const reference = detail
    ? `${detail.title} · PDF ${t("page", "पृष्ठ")} ${page}\n${detail.source_url}\nSHA-256: ${detail.sha256}`
    : "";
  const stalePassage =
    content &&
    selection.chunkId &&
    page === selection.page &&
    !content.passages.some((p) => p.id === selection.chunkId);

  async function copyReference() {
    try {
      await navigator.clipboard.writeText(reference);
      setCopyStatus(t("Reference copied.", "सन्दर्भ प्रतिलिपि भयो।"));
    } catch {
      setCopyStatus(
        t(
          "Copy is unavailable. Select the reference below to copy it.",
          "प्रतिलिपि सुविधा उपलब्ध छैन। तलको सन्दर्भ छानेर प्रतिलिपि गर्नुहोस्।",
        ),
      );
    }
  }

  return (
    <dialog
      ref={dialog}
      className="evidence-dialog"
      aria-labelledby="evidence-dialog-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialog.current) dialog.current.close();
      }}
    >
      <div className="evidence-dialog-header">
        <div>
          <span className="eyebrow">
            {t("Verify the evidence", "प्रमाण रुजु गर्नुहोस्")}
          </span>
          <h2 id="evidence-dialog-title">
            {detail?.title ?? t("Document evidence", "कागजातको प्रमाण")}
          </h2>
          {detail && <p>{detail.department}</p>}
        </div>
        <button
          autoFocus
          className="secondary-button evidence-close-btn"
          onClick={() => dialog.current?.close()}
        >
          <Icon name="close" />
          <span>{t("Close", "बन्द गर्नुहोस्")}</span>
        </button>
      </div>
      {detail && detail.page_count > 0 && (
        <div className="evidence-toolbar">
          <div className="evidence-page-controls">
            <button
              className="secondary-button"
              disabled={page <= 1}
              onClick={() => changePage(page - 1)}
            >
              <Icon name="chevron-left" />
              <span>{t("Previous", "अघिल्लो")}</span>
            </button>
            <label>
              <span>{t("PDF page", "PDF पृष्ठ")}</span>
              <select
                aria-label={t("Select PDF page", "PDF पृष्ठ छान्नुहोस्")}
                value={page}
                onChange={(e) => changePage(Number(e.target.value))}
              >
                {detail.pages.map((p) => (
                  <option key={p.page} value={p.page}>
                    {p.page} / {detail.page_count}
                    {p.state === "needs_ocr"
                      ? t(" · OCR needed", " · OCR आवश्यक")
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            <button
              className="secondary-button"
              disabled={page >= detail.page_count}
              onClick={() => changePage(page + 1)}
            >
              <span>{t("Next", "अर्को")}</span>
              <Icon name="chevron-right" />
            </button>
          </div>
          <div className="evidence-view-controls" role="group">
            <button
              aria-pressed={mode === "text"}
              onClick={() => setMode("text")}
            >
              {t("Indexed text", "सूचीकृत पाठ")}
            </button>
            <button
              aria-pressed={mode === "pdf"}
              onClick={() => setMode("pdf")}
            >
              {t("Original PDF", "मूल PDF")}
            </button>
          </div>
        </div>
      )}
      <div className="evidence-dialog-body">
        {error && (
          <div className="knowledge-error" role="alert">
            <span>{error}</span>
            <button
              className="text-button"
              onClick={() => setRetry((r) => r + 1)}
            >
              <Icon name="refresh" />
              {t("Retry", "पुनः प्रयास")}
            </button>
          </div>
        )}
        {loading && (
          <p className="knowledge-loading" role="status">
            {t("Loading the source page…", "स्रोत पृष्ठ लोड हुँदैछ…")}
          </p>
        )}
        {detail && !detail.page_count && (
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              <Icon name="file" />
            </span>
            <h3>
              {t(
                "Page evidence is not available yet.",
                "पृष्ठको प्रमाण अझै उपलब्ध छैन।",
              )}
            </h3>
            <p>
              {detail.detail ||
                t(
                  "Wait for document processing to finish, then reopen this view.",
                  "कागजात प्रशोधन पूरा भएपछि फेरि खोल्नुहोस्।",
                )}
            </p>
          </div>
        )}
        {detail &&
          detail.page_count > 0 &&
          !["ready", "partial_ocr"].includes(detail.status) && (
            <div className="notice" role="status">
              {t(
                "This document is currently unavailable for search. The page snapshots below come from its last successful indexing run.",
                "यो कागजात अहिले खोजमा उपलब्ध छैन। तलको पृष्ठ पाठ पछिल्लो सफल अनुक्रमणको हो।",
              )}
            </div>
          )}
        {missingPage && (
          <div className="notice" role="status">
            {t(
              "The cited page is no longer available. Showing an available page from the current document.",
              "उद्धृत पृष्ठ अब उपलब्ध छैन। हालको कागजातको उपलब्ध पृष्ठ देखाइएको छ।",
            )}
          </div>
        )}
        {stalePassage && (
          <div className="notice" role="status">
            {t(
              "This document has been reindexed since the answer was saved. The passages below are from the current index; compare them with the saved citation.",
              "उत्तर सुरक्षित भएपछि यो कागजात पुनः अनुक्रमण भएको छ। तल हालको अंश छ; सुरक्षित उद्धरणसँग तुलना गर्नुहोस्।",
            )}
          </div>
        )}
        {stalePassage && selection.excerpt && (
          <section className="evidence-full-text saved-citation">
            <h3>
              {t(
                "Passage saved with the answer",
                "उत्तरमा सुरक्षित गरिएको अंश",
              )}
            </h3>
            <p>{selection.excerpt}</p>
          </section>
        )}
        {content && !loading && !error && (
          <>
            <div className="evidence-page-summary">
              <span
                className={`document-state ${
                  content.state === "indexed"
                    ? "state-ready"
                    : content.state === "needs_ocr"
                      ? "state-needs_ocr"
                      : ""
                }`}
              >
                {content.state === "indexed"
                  ? t("Text indexed", "पाठ सूचीकृत")
                  : content.state === "needs_ocr"
                    ? t("OCR needed", "OCR आवश्यक")
                    : t("Earlier index", "पहिलेको अनुक्रमण")}
              </span>
              <span className="badge">
                {content.passages.length}{" "}
                {t("searchable passages", "खोज्न मिल्ने अंश")}
              </span>
              {content.indexed_at && (
                <span>
                  {t("Indexed", "अनुक्रमण मिति")}{" "}
                  {new Date(content.indexed_at).toLocaleString(
                    language === "ne" ? "ne-NP" : "en-US",
                  )}
                </span>
              )}
            </div>
            {mode === "pdf" ? (
              <div className="evidence-pdf">
                <iframe
                  key={page}
                  title={`${detail?.title} · ${t("page", "पृष्ठ")} ${page}`}
                  src={fileUrl}
                />
                <p>
                  {t(
                    "If the PDF does not display on your device, use Open original page below.",
                    "PDF नदेखिए तलको मूल पृष्ठ खोल्नुहोस् प्रयोग गर्नुहोस्।",
                  )}
                </p>
              </div>
            ) : (
              <>
                {content.state === "needs_ocr" && (
                  <div className="notice">
                    {t(
                      "This page has too little readable text to search. An administrator can enable OCR and reindex the document. You can still inspect the original PDF.",
                      "यो पृष्ठमा खोज्न पर्याप्त पाठ छैन। प्रशासकले OCR सहित पुनः अनुक्रमण गर्न सक्छन्। मूल PDF हेर्न मिल्छ।",
                    )}
                  </div>
                )}
                {content.state === "not_recorded" && (
                  <div className="notice">
                    {t(
                      "This document was indexed before full page snapshots were stored. Existing passages are shown below. Reindex to capture complete page text.",
                      "पूर्ण पृष्ठ पाठ राख्नुअघि यो कागजात अनुक्रमण भएको थियो। उपलब्ध अंश तल छन्। पूर्ण पाठका लागि पुनः अनुक्रमण गर्नुहोस्।",
                    )}
                  </div>
                )}
                <label className="evidence-find">
                  <span>{t("Find on this page", "यस पृष्ठमा खोज्नुहोस्")}</span>
                  <span className="evidence-find-input">
                    <Icon name="search" />
                    <input
                      type="search"
                      value={query}
                      maxLength={120}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t(
                        "Highlight a word or phrase…",
                        "शब्द वा वाक्यांश हाइलाइट गर्नुहोस्…",
                      )}
                    />
                  </span>
                </label>
                {content.text && content.state !== "needs_ocr" && (
                  <section className="evidence-full-text">
                    <h3>{t("Extracted page text", "निकालिएको पृष्ठ पाठ")}</h3>
                    <p>{highlight(content.text, query)}</p>
                  </section>
                )}
                <section
                  className="evidence-passages"
                  aria-labelledby="page-passages-title"
                >
                  <h3 id="page-passages-title">
                    {t("Passages used for retrieval", "खोजमा प्रयोग हुने अंश")}
                  </h3>
                  {content.passages.map((p) => (
                    <article
                      key={p.id}
                      className={`evidence-passage ${p.id === selection.chunkId ? "cited-passage" : ""}`}
                      data-highlighted={
                        p.id === selection.chunkId ? "true" : undefined
                      }
                    >
                      <div>
                        <strong>
                          {t("Passage", "अंश")} {p.position + 1}
                        </strong>
                        {p.id === selection.chunkId && (
                          <span>
                            {t("Cited in this answer", "यस उत्तरमा उद्धृत")}
                          </span>
                        )}
                      </div>
                      <p>{highlight(p.content, query)}</p>
                    </article>
                  ))}
                  {content.passages.length === 0 && (
                    <p className="fine-print">
                      {t(
                        "This page contributes no passages to search.",
                        "यस पृष्ठबाट खोजका लागि अंश उपलब्ध छैन।",
                      )}
                    </p>
                  )}
                </section>
              </>
            )}
            {detail && (
              <section className="evidence-reference">
                <div>
                  <h3>{t("Reference", "सन्दर्भ")}</h3>
                  <button className="text-button" onClick={copyReference}>
                    <Icon name={copyStatus ? "check" : "copy"} />
                    {t("Copy reference", "सन्दर्भ प्रतिलिपि")}
                  </button>
                </div>
                <label className="sr-only" htmlFor="source-reference">
                  {t("Source reference", "स्रोत सन्दर्भ")}
                </label>
                <textarea
                  id="source-reference"
                  readOnly
                  value={reference}
                  rows={3}
                />
                {copyStatus && <p role="status">{copyStatus}</p>}
              </section>
            )}
          </>
        )}
      </div>
      {detail && detail.page_count > 0 && (
        <div className="evidence-dialog-footer">
          <p>
            {t(
              "PDF page positions may differ from the page numbers printed on the document.",
              "PDF पृष्ठको क्रम र कागजातमा छापिएको पृष्ठ नम्बर फरक हुन सक्छ।",
            )}
          </p>
          <a
            className="secondary-button"
            href={detail.source_url}
            target="_blank"
            rel="noreferrer"
          >
            <span>{t("Official source", "आधिकारिक स्रोत")}</span>
            <Icon name="external" />
          </a>
          <a
            className="primary-button"
            href={fileUrl}
            target="_blank"
            rel="noreferrer"
          >
            <span>{t("Open original page", "मूल पृष्ठ खोल्नुहोस्")}</span>
            <Icon name="external" />
          </a>
        </div>
      )}
    </dialog>
  );
}
