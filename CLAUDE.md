# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

UNS (Unified Namespace) automated modeling platform for industrial enterprises (petrochemical). Converts unstructured documents (process routes, process cards, equipment lists) into ISA-95 hierarchical factory models, with human review and export to UNS platforms.

Signed customer: confidential Fortune Global 500 petrochemical enterprise. 6-month delivery, ~1M RMB fixed-price contract.

## Architecture

### Dual-Backend Pattern

The platform uses two backends with clear separation:

- **Next.js API Routes** (`apps/web/src/app/api/`) — Business logic, CRUD, auth, database access. Runs on Node.js.
- **FastAI Service** (`apps/ai-service/`) — Document parsing, LLM extraction pipeline. Runs on Python. Stateless; called by Next.js.

Next.js rewrites `/api/ai/*` to the FastAPI service (`AI_SERVICE_URL`, default `http://localhost:8000`). All other API routes are handled by Next.js directly.

### Document Parser Fallback Chain

`DocumentParser` in `apps/ai-service/src/pipelines/document_parser.py` tries parsers in order:

1. `UnstructuredParser` — Best quality, requires `unstructured[all-docs]` (not installed in local dev yet)
2. `PDFPlumberParser` — PDF tables + text
3. `PyPDFParser` — Text-only PDF fallback
4. `ExcelParser` — `.xlsx`/`.xls` via openpyxl

The parser is selected per file extension. All parsers return a unified `ParseResult` (`text`, `tables[]`, `pages[]`).

### Next.js App Router Boundaries

- **Server Components** (default) fetch data directly via Prisma. Used for list pages (`projects/page.tsx`, `review/page.tsx`).
- **Client Components** (`'use client'`) are used for interactivity: `DocumentUploader`, `ModelEditor`, `GraphViewer`.
- **Critical rule**: Server Components cannot pass event handlers or non-serializable props to Client Components. If a callback is needed, move it inside the Client Component (e.g., `useRouter().refresh()` after upload).
- `typedRoutes` is enabled in `next.config.js`. Use `as const` for dynamic `href` values in arrays to satisfy TypeScript.

### Database Model (Prisma)

Schema is in `packages/prisma/schema.prisma`. Key relations:

```
Project → Document[] → ExtractionResult[]
Project → FactoryModel[] → ISA95Entity[] (self-referential parent/children)
Correction (audit log of human changes)
```

`ISA95Entity.attributes` is a `Json` field for dynamic equipment properties. `ISA95Entity.provenance` stores source document/page/snippet for traceability.

Prisma Client is generated to `node_modules/.pnpm/@prisma+client...`. Import from `@prisma/client` in both web and prisma packages.

## Common Commands

```bash
# Start all infrastructure (Postgres + pgvector, Redis, MinIO)
docker-compose -f infra/docker-compose.yml up -d

# Install JS dependencies
pnpm install

# Generate Prisma Client
pnpm db:generate

# Run database migrations
pnpm db:migrate        # or: pnpm --filter @uns/prisma exec prisma migrate dev

# Start dev servers (both Next.js and AI service via turbo)
pnpm dev

# Start AI service manually (if not using turbo)
cd apps/ai-service
source .venv/bin/activate
uvicorn main:app --reload --port 8000

# Type check
pnpm type-check          # all packages
cd apps/web && npx tsc --noEmit

# Lint
pnpm lint

# Python syntax check
cd apps/ai-service
python3 -m py_compile main.py src/**/*.py
```

## Environment Variables

Copy `.env.example` → `.env` at project root. Next.js needs `DATABASE_URL` available; symlink it:

```bash
ln -sf $(pwd)/.env apps/web/.env.local
```

Required for AI extraction to work:
- `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`
- `DATABASE_URL` (default in .env.example points to local Docker Postgres)

## Workspace Structure

```
├── apps/
│   ├── web/                    # Next.js 14, App Router, Tailwind
│   │   ├── src/app/(dashboard)/   # Sidebar layout: projects, models, review, templates
│   │   ├── src/app/api/           # Next.js API routes
│   │   ├── src/components/        # Client Components
│   │   └── src/lib/prisma.ts      # Singleton PrismaClient
│   └── ai-service/             # FastAPI
│       ├── main.py                # Entry point, lifespan init
│       ├── src/pipelines/         # document_parser.py, extraction.py
│       ├── src/services/          # llm_client.py (OpenAI + Anthropic)
│       └── src/models/            # isa95_schema.py (Pydantic models)
├── packages/
│   ├── prisma/                 # schema.prisma + migrations
│   ├── shared-types/           # TypeScript types for ISA-95 entities
│   ├── isa95-schema/           # JSON Schema definitions
│   └── uns-adapters/           # MockUNS adapter with validation
└── infra/docker-compose.yml    # Dev infrastructure
```

## Key Files

- `packages/prisma/schema.prisma` — Single source of truth for DB schema
- `apps/ai-service/src/pipelines/extraction.py` — LLM prompt template and extraction pipeline. Prompt is tuned for Chinese petrochemical terminology.
- `apps/ai-service/src/services/llm_client.py` — Dual-provider LLM client (OpenAI/Anthropic) with tenacity retry.
- `apps/web/src/lib/prisma.ts` — PrismaClient singleton with global caching for dev.
- `packages/uns-adapters/src/mock-adapter.ts` — Validates duplicate equipment IDs and parent-child cycles before export.

## Deployment

Both services have Dockerfiles. Next.js uses `output: 'standalone'` for minimal Docker image. Production target is Kubernetes (Helm charts in `infra/helm/`, currently minimal).
