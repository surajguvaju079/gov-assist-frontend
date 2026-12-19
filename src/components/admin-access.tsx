"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import KnowledgeWorkspace from "./knowledge-workspace";
import type { Language } from "@/lib/services";
export default function AdminAccess() {
  const [authorized, setAuthorized] = useState(false);
  const signedOut = useCallback(() => setAuthorized(false), []);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [language, setLanguage] = useState<Language>("en");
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
      <main className="admin-login-page">
        <p role="status">Checking administrator session…</p>
      </main>
    );
  if (!authorized)
    return (
      <main className="admin-login-page">
        <section className="admin-login-card">
          <Link href="/" className="admin-back">
            GovAssist Nepal
          </Link>
          <span className="eyebrow">ADMINISTRATION</span>
          <h1>Admin sign in</h1>
          <p>
            Sign in with an administrator account to manage official documents
            and the knowledge base.
          </p>
          <form
            className="knowledge-form"
            onSubmit={(e) => {
              e.preventDefault();
              login(e.currentTarget);
            }}
          >
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
                maxLength={254}
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                maxLength={128}
              />
            </label>
            {error && (
              <p className="error-message" role="alert">
                {error}
              </p>
            )}
            <button className="primary-button" disabled={busy}>
              {busy ? "Signing in…" : "Sign in as admin"}
            </button>
          </form>
          <Link href="/" className="admin-back">
            Return to public chat
          </Link>
        </section>
      </main>
    );
  return (
    <div className="admin-shell">
      <header>
        <Link href="/">GovAssist · Public chat</Link>
        <strong>Admin workspace</strong>
        <button onClick={() => setLanguage(language === "en" ? "ne" : "en")}>
          {language === "en" ? "नेपाली" : "English"}
        </button>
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
