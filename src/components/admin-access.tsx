"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import KnowledgeWorkspace from "./knowledge-workspace";
import { Brand, BrandMark, Icon } from "./ui-icons";
import type { Language } from "@/lib/services";

export default function AdminAccess() {
  const [authorized, setAuthorized] = useState(false);
  const signedOut = useCallback(() => setAuthorized(false), []);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    fetch("/api/knowledge/auth/me")
      .then(async (r) => {
        if (r.ok) setAuthorized((await r.json()).role === "ADMIN");
      })
      .catch(() =>
        setError(
          "The admin service is unavailable. Please try signing in again.",
        ),
      )
      .finally(() => setChecking(false));
  }, []);

  async function login(form: HTMLFormElement) {
    const fields = new FormData(form);
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/knowledge/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: fields.get("email"),
          password: fields.get("password"),
        }),
        signal: AbortSignal.timeout(20000),
      });
      const account = await response.json();
      if (!response.ok)
        throw new Error(
          typeof account.detail === "string"
            ? account.detail
            : "Sign-in failed.",
        );
      if (account.role !== "ADMIN")
        throw new Error("Administrator access is required.");
      setAuthorized(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (checking)
    return (
      <main className="admin-checking">
        <BrandMark />
        <p role="status">Checking administrator session…</p>
      </main>
    );

  if (!authorized)
    return (
      <main className="admin-login-page">
        <aside className="admin-story">
          <Brand inverse />
          <div className="admin-story-content">
            <span className="admin-story-eyebrow">THE KNOWLEDGE WORKSPACE</span>
            <h1>
              Good information.
              <br />
              <em>Thoughtfully managed.</em>
            </h1>
            <p>
              Keep the documents behind every answer clear, current, and easy to
              verify.
            </p>
            <ul>
              <li>
                <Icon name="upload" />
                <span>Add and index official source PDFs</span>
              </li>
              <li>
                <Icon name="book" />
                <span>Inspect extracted evidence, page by page</span>
              </li>
              <li>
                <Icon name="shield" />
                <span>Keep public guidance trustworthy and up to date</span>
              </li>
            </ul>
          </div>
          <div className="admin-story-footer">
            <span>GovAssist Nepal</span>
            <span>Built for clear, verifiable public guidance.</span>
          </div>
          <svg
            className="admin-landscape"
            viewBox="0 0 600 320"
            aria-hidden="true"
          >
            <path
              d="m-40 290 170-220 95 135L350 25l290 335M-40 320 185-185 105 115L400 95l190 230M10 350l185-145 90 100 105-140 180 190"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
        </aside>
        <section className="admin-login-main">
          <Link href="/" className="admin-back">
            <Icon name="arrow-left" />
            <span>Back to public chat</span>
          </Link>
          <div className="admin-login-card">
            <span className="admin-login-icon">
              <Icon name="lock" />
            </span>
            <span className="eyebrow">Administrator Access</span>
            <h2>Welcome back</h2>
            <p>
              Sign in to manage the official documents powering GovAssist Nepal.
            </p>
            <form
              className="knowledge-form"
              aria-busy={busy}
              onSubmit={(event) => {
                event.preventDefault();
                login(event.currentTarget);
              }}
            >
              <label>
                Email address
                <input
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@govassist.np"
                  required
                  maxLength={254}
                  disabled={busy}
                />
              </label>
              <label>
                Password
                <div className="admin-password-field">
                  <input
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    required
                    maxLength={128}
                    disabled={busy}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    <Icon name={showPassword ? "eye-off" : "eye"} />
                  </button>
                </div>
              </label>
              {error && (
                <p className="error-message" role="alert">
                  <Icon name="alert" />
                  <span>{error}</span>
                </p>
              )}
              <button className="primary-button" disabled={busy}>
                <span>{busy ? "Signing in…" : "Sign in to workspace"}</span>
                <Icon name="arrow-right" />
              </button>
            </form>
            <p className="admin-login-footnote">
              <Icon name="shield" />
              <span>Access is restricted to authorized administrators.</span>
            </p>
          </div>
          <span className="admin-login-bottom">
            GovAssist Nepal · Knowledge Administration
          </span>
        </section>
      </main>
    );

  return (
    <div className="admin-shell">
      <header>
        <div className="admin-header-brand">
          <Brand />
          <span className="admin-workspace-badge">Administration</span>
        </div>
        <div className="admin-header-actions">
          <Link href="/">
            <Icon name="arrow-left" />
            <span>Public chat</span>
          </Link>
          <button
            className="admin-language-button"
            onClick={() => setLanguage(language === "en" ? "ne" : "en")}
          >
            <Icon name="globe" />
            <span>{language === "en" ? "नेपाली" : "English"}</span>
          </button>
        </div>
      </header>
      <main>
        <KnowledgeWorkspace
          initialTab="documents"
          language={language}
          onSignedOut={signedOut}
        />
      </main>
    </div>
  );
}
