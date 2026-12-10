# harry-potter-cafe (The Forbidden Brew)

Immersive 3D wizarding café website and full-stack restaurant management and ordering platform.

## Tech Stack

- **Monorepo**: pnpm workspaces + Turborepo
- **Frontend & API**: Next.js App Router, TypeScript (strict), Tailwind CSS, Route Handlers
- **Database & Auth**: Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Realtime, Storage, RLS
- **Validation & State**: Zod (`packages/contracts`), Zustand, React Hook Form, TanStack Query
- **3D & Motion**: React Three Fiber, Three.js, Drei, GSAP + ScrollTrigger, Lenis, GLSL shaders
- **CI / Hosting**: GitHub Actions, Vercel

## Workspace Layout

- `apps/web` — Next.js App Router storefront, operations dashboards, and `/api/v1/*`
- `packages/contracts` — Shared Zod schemas and TypeScript API contracts
- `packages/database-types` — Generated Supabase PostgreSQL TypeScript types
- `supabase/` — Local Supabase config, SQL migrations, and seed data
- `docs/` — Product, architecture, security, RBAC, database, API, design, and workflow docs

## Local Commands

```bash
pnpm install
pnpm dev
pnpm lint
pnpm typecheck
pnpm build
```

See [AGENTS.md](./AGENTS.md) and [docs/WORKFLOW.md](./docs/WORKFLOW.md) before starting work.
