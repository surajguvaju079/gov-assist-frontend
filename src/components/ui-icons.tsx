import type { SVGProps } from "react";
import Link from "next/link";

export type IconName =
  | "plus"
  | "arrow-up"
  | "arrow-right"
  | "arrow-left"
  | "chevron-left"
  | "chevron-right"
  | "chat"
  | "globe"
  | "shield"
  | "book"
  | "file"
  | "menu"
  | "close"
  | "copy"
  | "check"
  | "help"
  | "lock"
  | "eye"
  | "eye-off"
  | "trash"
  | "refresh"
  | "search"
  | "external"
  | "upload"
  | "sparkles"
  | "clock"
  | "database"
  | "cpu"
  | "alert"
  | "thumbs-up"
  | "thumbs-down"
  | "layers";

const paths: Record<IconName, React.ReactNode> = {
  plus: <path d="M12 5v14M5 12h14" />,
  "arrow-up": <path d="M12 19V5m-6 6 6-6 6 6" />,
  "arrow-right": <path d="M5 12h14m-6-6 6 6-6 6" />,
  "arrow-left": <path d="M19 12H5m6-6-6 6 6 6" />,
  "chevron-left": <path d="m15 18-6-6 6-6" />,
  "chevron-right": <path d="m9 18 6-6-6-6" />,
  chat: (
    <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-5 3V8.5A5.5 5.5 0 0 1 8.5 3h4a7.5 7.5 0 0 1 7.5 8.5ZM8 9.5h8M8 13.5h5" />
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18Z" />
    </>
  ),
  shield: (
    <>
      <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  book: (
    <path d="M12 6.5c-3-2.5-6.5-2.5-9-1.5v14c2.5-1 6-1 9 1.5 3-2.5 6.5-2.5 9-1.5V5c-2.5-1-6-1-9 1.5Zm0 0v14" />
  ),
  file: (
    <>
      <path d="M14 3H6a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-1.5V8.5L14 3Z" />
      <path d="M14 3v5.5h5.5M8.5 13h7M8.5 16.5h4.5" />
    </>
  ),
  menu: <path d="M4 6.5h16M4 12h16M4 17.5h16" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  copy: (
    <>
      <rect x="9" y="9" width="11" height="12" rx="2" />
      <path d="M15 9V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3" />
    </>
  ),
  check: <path d="m5 12.5 4.5 4.5L19 7" />,
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.2a2.5 2.5 0 0 1 4.8.8c0 1.8-2.3 2.1-2.3 3.5M12 17h.01" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10.5" rx="2.5" />
      <path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5" />
    </>
  ),
  eye: (
    <>
      <path d="M2.5 12s3.8-6.5 9.5-6.5S21.5 12 21.5 12s-3.8 6.5-9.5 6.5S2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  "eye-off": (
    <>
      <path d="m3 3 18 18M10.5 5.6A9.5 9.5 0 0 1 12 5.5c5.7 0 9.5 6.5 9.5 6.5a19 19 0 0 1-3.3 4.2M6.3 6.3A19 19 0 0 0 2.5 12s3.8 6.5 9.5 6.5c1.6 0 3.1-.4 4.4-1.1" />
      <path d="M10 10a2.8 2.8 0 0 0 4 4" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 6.5h15M9.5 4h5a1 1 0 0 1 1 1v1.5h-7V5a1 1 0 0 1 1-1Z" />
      <path d="M6.5 6.5 7.4 19a2 2 0 0 0 2 1.8h5.2a2 2 0 0 0 2-1.8l.9-12.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M20 12a8 8 0 1 1-2.3-5.6L20 8.5" />
      <path d="M20 4v4.5h-4.5" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  external: (
    <>
      <path d="M14 4h6v6M10 14 20 4" />
      <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15V4.5m-4.5 4.5L12 4.5l4.5 4.5" />
      <path d="M4 15.5V18a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2.5" />
    </>
  ),
  sparkles: (
    <path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7L12 3ZM5 17l.8 2.2L8 20l-2.2.8L5 23l-.8-2.2L2 20l2.2-.8L5 17ZM19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8-1.8-.7 1.8-.7L19 3Z" />
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  database: (
    <>
      <ellipse cx="12" cy="6" rx="7.5" ry="3" />
      <path d="M4.5 6v12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3V6" />
      <path d="M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" />
    </>
  ),
  cpu: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
      <path d="M10 3v3.5M14 3v3.5M10 17.5V21M14 17.5V21M3 10h3.5M3 14h3.5M17.5 10H21M17.5 14H21" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4.5M12 16h.01" />
    </>
  ),
  "thumbs-up": (
    <path d="M7 11v9H4.5A1.5 1.5 0 0 1 3 18.5v-6A1.5 1.5 0 0 1 4.5 11H7Zm0 0 3.2-6.4A1.7 1.7 0 0 1 13.3 5.5L12.5 10h5.7a2 2 0 0 1 1.9 2.5l-1.4 5.5a2 2 0 0 1-1.9 1.5H7" />
  ),
  "thumbs-down": (
    <path d="M7 13V4H4.5A1.5 1.5 0 0 0 3 5.5v6A1.5 1.5 0 0 0 4.5 13H7Zm0 0 3.2 6.4a1.7 1.7 0 0 0 3.1-.9l-.8-4.5h5.7a2 2 0 0 0 1.9-2.5l-1.4-5.5a2 2 0 0 0-1.9-1.5H7" />
  ),
  layers: (
    <>
      <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
      <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
    </>
  ),
};

export function Icon({
  name,
  ...props
}: SVGProps<SVGSVGElement> & { name: IconName }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-mark ${className}`} aria-hidden="true">
      <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
        <path
          d="M4.5 24.5 13 8.5l5.8 9.8 3.2-5.2 6.5 11.4h-24Z"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinejoin="round"
        />
        <path
          d="m10 14.5 3 1.2 3-1.2m4 5 2 1 2-1"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      href="/"
      className={`gov-brand ${inverse ? "inverse" : ""}`}
      aria-label="GovAssist Nepal home"
    >
      <BrandMark />
      <span className="gov-brand-wordmark">
        GovAssist<small>NEPAL</small>
      </span>
    </Link>
  );
}
