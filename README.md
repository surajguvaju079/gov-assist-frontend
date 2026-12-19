# GovAssist Nepal frontend

Next.js App Router, React and TypeScript frontend for the proposal-based document intelligence MVP. See [the workspace README](../README.md) and [proposal alignment](../docs/proposal-alignment.md).

```bash
pnpm dev
```

Run the NestJS API in `../gov-assist-backend` on port 5000, plus the private AI service and processing worker. Open http://localhost:3000. The server-only `BACKEND_API_URL` setting points to NestJS (default `http://127.0.0.1:5000/api`). See [setup and migration](../docs/separate-services.md). The browser never calls FastAPI directly.

- `src/components/knowledge-workspace.tsx`: accounts, document library, admin uploads, evidence-based questions, search, history and feedback.
- `src/app/api/knowledge/[...path]/route.ts`: restricted same-origin proxy, cookie forwarding, request-size bound and error handling.
- `src/components/gov-assist.tsx`: shell, bilingual navigation and supplementary guides/checklists.
- `src/lib/services.ts`: curated service catalog and deterministic helper; separate from uploaded-document Q&A.

```bash
pnpm build
# While the frontend is running:
node scripts/smoke-test.mjs
```

The Noto Sans Devanagari font and SIL license are bundled under `public/fonts/`; no font network call is required at runtime.

`src/components/evidence-viewer.tsx` implements the native-dialog source reviewer. It opens from **Review cited page** or library **Review pages**, fetches page snapshots through the knowledge gateway, highlights the cited passage and page-search matches, and offers original-PDF access and copyable provenance. It handles legacy snapshots, reindexed citations, loading/error/retry states, keyboard close/focus restoration and mobile layouts.

The public home page is `src/components/consumer-chat.tsx`. `/admin` uses `admin-access.tsx` and only mounts the management workspace after a verified ADMIN session. Anonymous visitors can chat and review citations; upload and management controls are confined to administration. Conversations in the public UI currently last for the current tab session.
