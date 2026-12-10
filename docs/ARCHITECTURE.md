# Technical Architecture

> **Status:** Finalized for Phase 1 foundation.

## Monorepo & Stack
- **Package Manager**: `pnpm` workspaces
- **Build Orchestration**: Turborepo (`turbo.json`)
- **Application**: Single Next.js App Router application (`apps/web`) housing both the customer storefront `(storefront)` and staff/admin dashboards `(operations)`, plus `/api/v1/*` Route Handlers.
- **Shared Packages**:
  - `packages/contracts` (`@harry-potter-cafe/contracts`) — Zod schemas & TypeScript types shared between frontend and backend.
  - `packages/database-types` (`@harry-potter-cafe/database-types`) — Generated Supabase PostgreSQL types.
- **Database & Auth**: Hosted Supabase PostgreSQL (dedicated development project, Docker-free local workflow), Supabase Auth with `@supabase/ssr`, Realtime, Storage, and version-controlled SQL migrations (`supabase/migrations/`) via Supabase CLI.

## Architectural Constraints
- **No** separate Express server, Prisma, Redis, Socket.IO, or microservices unless a documented technical requirement makes them necessary and is explicitly approved.
- Keep business logic in `apps/web/src/server/` (services, repositories, auth, RBAC), separate from React components and Route Handlers.
