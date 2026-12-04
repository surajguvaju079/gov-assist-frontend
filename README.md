# GovAssist Nepal frontend

The runnable GovAssist MVP uses Next.js App Router, React, TypeScript and CSS. Read the [project README](../README.md) for scope, architecture, limitations and the next milestones.

```bash
pnpm dev
# http://localhost:3000
```

```bash
pnpm build
pnpm start
# In another terminal, while the server is running:
node scripts/smoke-test.mjs
```

No environment variables are needed. The curated bilingual catalog is in `src/lib/services.ts`; the interactive workspace is in `src/components/gov-assist.tsx`. Questions use `/api/assistant`; search is also exposed through `/api/services`. Preparation data stays in browser localStorage.

Nepali rendering uses a bundled Noto Sans Devanagari font with its SIL Open Font License in `public/fonts/OFL.txt`, so no Google Fonts network request is needed at runtime.
