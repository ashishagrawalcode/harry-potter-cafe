# Database & Migration Strategy

> **Status:** Modular migration strategy finalized; schemas will be authored and approved module-by-module starting in Phase 2.

- **Docker-Free Workflow**: We connect directly to a dedicated hosted Supabase **development** project (`harry-potter-cafe-dev`) instead of running local Docker containers. Never run destructive operations (`db reset`, `DROP`, etc.) against production.
- All schema changes must be represented as version-controlled SQL migrations in `supabase/migrations/`.
- Generate new migrations via `pnpm exec supabase migration new <name>`.
- Keep `packages/database-types` synchronized with migrations.
- **Planned Migration Order (Phase 2+)**:
  1. `profiles`
  2. `rbac` (`roles`, `permissions`, `user_roles`, `role_permissions`)
  3. `audit_logs`
  4. `menu`, `tables`, `reservations`, `orders`, `payments`, `deliveries`, `inventory`
  5. `houses`, `loyalty`, `potions`, `achievements`
