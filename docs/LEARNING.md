# Learning Log — `harry-potter-cafe`

This log tracks key backend, database, security, and architecture concepts learned while building *The Forbidden Brew*.

## Session 1 — Monorepo Architecture & Hosted Supabase Setup
- **Monorepo (`pnpm` workspaces + Turborepo)**: Why we keep `apps/web` and `packages/*` in one repository so frontend and backend share Zod contracts and TypeScript types.
- **Next.js App Router**: How one Next.js app serves both React pages and `/api/v1/*` backend Route Handlers.
- **CI (GitHub Actions)**: Automated `lint`, `typecheck`, and `build` checks on every PR (`next typegen && tsc --noEmit` before `tsc` so `.next/types/` is generated on clean CI runners).
- **Docker-Free Supabase Workflow**: Connecting `apps/web` and the Supabase CLI directly to a dedicated hosted development project (`harry-potter-cafe-dev`), using `--remote` on Supabase CLI v3.

## Session 2 — Media Pipeline & Interactive 3D Storefront
- **FFmpeg & FFprobe**: Inspecting master footage (`1920×1080`, `24 fps`), generating timestamped contact sheets, and extracting 720p `yuv420p` `+faststart` muted web clips + WebP posters (`scripts/media/extract.ps1`).
- **Performance Optimization**: Eliminating simultaneous offscreen video decoding (`LazySceneVideo` with `IntersectionObserver` + `visibilitychange`), avoiding scroll-driven React re-renders (`scrollProgressRef` read directly in `useFrame`), and removing expensive multi-pass `transmission` materials.
- **Three.js & Postprocessing**: Shared `WorldCanvas` with `EffectComposer` (`Bloom`, `ToneMapping`, `Vignette`), `CameraRig` spline fly-through, `HeroBeverage`, `FloatingCandles`, `FloatingBroom`, `GoldenSnitch`, and `EnchantedRunes`.
- **GSAP & Typography**: `EnchantedHeading` 3D character assembly synced to Gateway completion (`ready={!showGateway}`), `next/font/local` (`harryp.ttf`), and Next.js 16 `cacheComponents` prerender safety (deferring `new Date()` into `useEffect`).
