# AGENTS.md — Mandatory Instructions for AI Coding Agents

Every AI coding agent working in `harry-potter-cafe` must follow these instructions:

1. Read the relevant project documentation in `docs/` before implementing a feature.
2. Follow the existing architecture and naming conventions.
3. Never introduce major dependencies (e.g., Express, Prisma, Redis, Socket.IO, microservices) or change architecture without explicit approval.
4. Use strict TypeScript. Avoid unnecessary `any` types.
5. Keep business logic separate from React components and API route handlers (`src/server/`).
6. Validate all external inputs with Zod using shared contracts from `packages/contracts`.
7. Enforce authentication, RBAC, and resource-level authorization on the server.
8. Never trust client-supplied roles, prices, discounts, totals, or order statuses.
9. Never expose Supabase secret keys (`SUPABASE_SECRET_KEY`) to client code.
10. Preserve database security through Row Level Security (RLS) and least-privilege grants.
11. Represent every schema change using version-controlled SQL migrations in `supabase/migrations/`.
12. Never execute destructive database operations against a remote environment.
13. Keep generated Supabase types in `packages/database-types` synchronized with database migrations.
14. Do not modify another developer's owned module without coordination (see `docs/WORKFLOW.md`).
15. Do not overwrite approved UI designs or cinematic assets.
16. Preserve the continuous immersive 3D storefront experience.
17. Avoid unnecessary dependencies and duplicated components.
18. Write meaningful tests for security-sensitive business logic.
19. Run lint, type checking, tests, and build before completing a feature.
20. Never commit environment secrets, passwords, or access tokens.
21. Never automatically push, merge, deploy, or purchase services without explicit approval.
22. Document important implementation decisions.
23. Work on one clearly defined feature at a time.
24. Report changed files, tests performed, remaining issues, and integration requirements after every task.
