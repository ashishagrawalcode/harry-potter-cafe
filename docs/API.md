# API Contracts & Conventions

> **Status:** Foundation convention finalized (`/api/v1/health` implemented in Phase 1; domain endpoints follow in Phase 2+).

- All backend APIs live under `apps/web/src/app/api/v1/`.
- Request and response schemas are defined in `packages/contracts` using Zod and shared with the frontend.
- Route Handlers validate inputs with Zod, delegate business logic to `apps/web/src/server/`, and return standardized error envelopes (`apiErrorSchema`).
