# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Browser Automation Tool — a Windows desktop automation tool built with Electron.js, React, and Playwright.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: In-memory store (no DB needed for desktop app)
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Browser automation**: Playwright (Chromium)
- **Desktop packaging**: Electron + electron-builder (in `electron-desktop/`)

## Structure

```text
artifacts-monorepo/
├── artifacts/              # Deployable applications
│   ├── api-server/         # Express API server (backend)
│   └── browser-automation/ # React + Vite frontend
├── electron-desktop/       # Electron.js desktop app wrapper
│   ├── electron/           # Main process & preload
│   ├── server/             # Bundled standalone Express server
│   └── README.md           # Build & setup instructions
├── lib/                    # Shared libraries
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   └── db/                 # Drizzle ORM schema + DB connection
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## Key Features

- **URL Manager**: Add/edit/delete/import/export URLs
- **Browser Automation**: Playwright Chromium with auto-scroll, random mouse movement, internal link clicking
- **Proxy Support**: ip:port or user:pass@ip:port, with rotation between sessions
- **License System**: Key activation with optional external API verification
- **Task Scheduler**: Run now or schedule for future datetime
- **Live Log Console**: Color-coded (info/warn/error/success) with save to file
- **Dashboard**: Active sessions, completed, total URLs processed

## Demo License Keys

- `DEMO-1234-5678-9012` — Starter tier
- `PRO-ABCD-EFGH-IJKL` — Professional tier
- `ENT-XXXX-YYYY-ZZZZ` — Enterprise tier

## API Routes

All routes under `/api`:

- `GET/POST /license/status|activate`
- `GET/POST/PUT/DELETE /urls`, `/urls/import`, `/urls/export`
- `POST /automation/start|stop|pause|resume`, `GET /automation/status`
- `GET/POST/DELETE /proxies`, `/proxies/import`
- `GET /logs`, `POST /logs/clear|save`
- `GET/POST/DELETE /scheduler`

## Building the Electron Desktop App (.exe)

See `electron-desktop/README.md` for full instructions.

```bash
cd electron-desktop
npm install
npx playwright install chromium
# Build frontend first
pnpm --filter @workspace/browser-automation run build
# Build Windows installer
npm run dist:win
```

## TypeScript & Composite Projects

Every package extends `tsconfig.base.json` which sets `composite: true`.

- **Always typecheck from the root** — run `pnpm run typecheck`
- `emitDeclarationOnly` — only emit `.d.ts` files during typecheck
- **Project references** — when package A depends on package B, A's `tsconfig.json` must list B in its `references` array

## Root Scripts

- `pnpm run build` — runs `typecheck` first, then recursively runs `build` in all packages
- `pnpm run typecheck` — runs `tsc --build --emitDeclarationOnly`
