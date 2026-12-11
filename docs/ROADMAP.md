# Project Roadmap

> **Status:** Phase 1 (Foundation) and Frontend Storefront Prototype completed on `main`. Phase 2+ backend modules follow sequentially.

- **Phase 1 (Foundation — Completed)**: Monorepo, Next.js App Router, shared packages, Supabase CLI init, documentation, CI.
- **Frontend Creative Foundation & Storefront (Completed — Mock Data)**:
  - Media extraction pipeline (`scripts/media/extract.ps1`, 720p clips & WebP posters from all 6 master videos).
  - Persistent 3D `WorldCanvas` (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`), `CameraRig`, `HeroBeverage`, `FloatingCandles`, `FloatingBroom`, `GoldenSnitch`, `EnchantedRunes`.
  - Storefront pages (`/`, `/menu`, `/potion-lab`, `/houses`, `/reservations`, `/dine-in`, `/cart`, `/profile`) using typed mock data.
- **Phase 2 (Auth & RBAC — Next)**: `feat/auth-rbac` — Supabase SSR auth, `profiles`, `roles`, `permissions`, `user_roles`, `role_permissions`, `audit_logs`, RLS, and security tests.
- **Phase 3+ (Core Backend & Integration)**: Menu, tables/QR sessions, cart & orders, reservations, delivery/takeaway, kitchen/waiter/cashier workflows, payments, inventory, Sorting Hat, houses, loyalty, potion lab, achievements, analytics, realtime, production deployment.
