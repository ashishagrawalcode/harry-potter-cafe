# Learning Log — `harry-potter-cafe`

This log tracks key backend, database, security, and architecture concepts learned while building *The Forbidden Brew*.

## Session 1 — Monorepo Architecture & Hosted Supabase Setup
- **Monorepo (`pnpm` workspaces + Turborepo)**: Why we keep `apps/web` and `packages/*` in one repository so frontend and backend share Zod contracts and TypeScript types.
- **Next.js App Router**: How one Next.js app serves both React pages and `/api/v1/*` backend Route Handlers.
- **CI (GitHub Actions)**: Automated `lint`, `typecheck`, and `build` checks on every PR.
- **Docker-Free Supabase Workflow**: Connecting `apps/web` and the Supabase CLI directly to a dedicated hosted development project (`harry-potter-cafe-dev`).
