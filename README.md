# MOSS Web App

Frontend for the MOSS automation platform.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript**
- **Tailwind CSS v4** + **shadcn/ui** (Base UI primitives) — components live in `src/components/ui`
- **TanStack Query** (server state), **Zustand** (client state)
- **react-hook-form** + **zod** (forms), **lucide-react** (icons), **next-themes** (dark mode), **sonner** (toasts)

## Getting started

```bash
pnpm install
pnpm dev          # http://localhost:3000 — runs entirely on mock data by default
pnpm lint
pnpm typecheck
pnpm build
pnpm api:lint     # validate docs/api/openapi.yaml
```

With mocks on you're signed in as Maya (owner of "Studio North"). Email sign-in for any fixture user
(`maya@`, `alex@`, `jamie@studionorth.co`) uses the password `origin-demo`. Mock data lives in memory and resets on reload.

Add more shadcn components with `npx shadcn@latest add <component>`.

## API

- Spec: [`docs/api/API_SPEC.md`](docs/api/API_SPEC.md) (human-readable) and [`docs/api/openapi.yaml`](docs/api/openapi.yaml) (OpenAPI 3.1).
- Every screen gets its data through `src/lib/api`: one HTTP client, one service module per backend service, types that mirror the spec, and a mock implementation per service.
- Switch a service from mock to real with its env flag, e.g. `NEXT_PUBLIC_USE_MOCK_CONTENT=false` (see [`.env.example`](.env.example)). Switch **identity** first: real services reject mock tokens.

### Run on the real backend

1. In the End-Services repo: `./setup.sh` once, add the credentials for X, Facebook or Instagram to `.env`, then `./run.sh`.
2. Here: copy the "Real backend" lines from `.env.example` into `.env.local` (uncommented), then `pnpm dev`.
3. Open `/signup`. The first person to sign up owns the workspace.

Login, workspace, media (images), posts, Publish now, AI Assist and search are then real. Analytics, notifications and the inbox keep showing sample data, and scheduling is off.

### Run on the posting gateway only

End-Services' gateway (port 8000, see its `/docs`) can also be used on its own, without login or a database:

1. Start the gateway with the platform credentials in its environment. AI captions also need Ollama with the `gemma4` model.
2. Here: set `NEXT_PUBLIC_USE_GATEWAY=true` in `.env.local`, leave the mock flags on, then `pnpm dev`.

Publish now and retry (Instagram, Facebook, X), AI Assist and account status are then real. Posts are saved in your browser, and media is added by public link because the gateway has no uploads. Sign-in, workspace, analytics and the inbox keep showing sample data, and scheduling is off.

**Publishing posts to the real accounts.** The gateway has no login, so anyone who can open the app can publish. Keep it local.

## Structure

```
src/
  app/
    layout.tsx            # root layout, fonts, providers
    (app)/                # authenticated app shell (sidebar + header + AuthGuard)
      page.tsx            # Home (dashboard-view.tsx)
      inbox/              # comments, DMs and mentions
      compose/ calendar/ posts/ posts/[postId]/ media/ analytics/ accounts/ settings/
    (auth)/               # signed-out pages
      login/ signup/ forgot-password/ reset-password/ auth/callback/ invite/[token]/
  components/
    ui/                   # shadcn components (owned code)
    layout/               # sidebar, header, user menu, notifications, search
    shared/               # panels, pills, callouts, loading/error states, export menu
    auth/ posts/          # auth guard + sign-in UI, post actions
    compose/ inbox/       # parts of the Create and Inbox screens
    providers.tsx         # Query, theme, tooltip, toaster
  config/                 # nav, brand, platform catalog
  hooks/
  lib/
    api/
      config.ts           # env: base URL, per-service mock flags
      http.ts             # HTTP client (auth header, refresh on 401, timeout, errors)
      types.ts            # request/response types (match openapi.yaml)
      services/           # one module per backend service
      mocks/              # fixtures + in-memory mock services
      gateway.ts          # client for the posting gateway
      gateway-mode/       # content and accounts services on top of it
      hooks/              # TanStack Query hooks
    auth/ format.ts clock.ts navigation.ts utils.ts
docs/api/                 # API_SPEC.md, openapi.yaml, redocly.yaml
```

The inbox is mock-only for now: its types are a proposal in `src/lib/api/inbox-types.ts` and aren't part of the API spec yet.

Design tokens (colors, radius, shadow) are CSS variables in `src/app/globals.css`.
