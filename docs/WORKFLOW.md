# Team Collaboration & Git Workflow

> **Status:** Finalized for two-developer parallel workflow.

## Branching
- `main` is the integration branch. No direct development on `main` after Phase 1 initialization.
- Work in short-lived feature branches (`feat/auth-rbac`, `feat/creative-foundation`, etc.) and merge via Pull Requests.

## Module Ownership
- **Developer 1 (Backend, Architecture, Security, Ops)**: `supabase/`, `packages/contracts/`, `packages/database-types/`, `apps/web/src/server/`, `apps/web/src/app/api/`, `apps/web/src/app/(operations)/`, CI & deployment.
- **Developer 2 (Creative Frontend, 3D, UI/UX)**: `apps/web/src/components/three/`, `apps/web/src/scenes/`, `apps/web/src/shaders/`, `apps/web/src/components/animations/`, `apps/web/src/app/(storefront)/` visuals.

## Hosting Note
- Vercel Hobby has preview-deployment restrictions for collaborators on private GitHub repositories; test the two-person PR workflow before relying on automatic preview URLs.
