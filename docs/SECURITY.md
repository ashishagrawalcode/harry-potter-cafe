# Security & Authorization Rules

> **Status:** Finalized core security requirements (implementation begins in Phase 2).

- Use Supabase Auth (`@supabase/ssr`, cookie-based sessions) for authentication and database-backed roles/permissions for authorization.
- Every newly registered user receives the `CUSTOMER` role by default.
- Never infer roles from passwords or untrusted client metadata.
- Only authorized administrators may assign permitted staff roles; only `SUPER_ADMIN` may assign `SUPER_ADMIN` through an explicitly controlled process, and the last `SUPER_ADMIN` must be protected from accidental removal.
- Validate authentication, authorization, resource ownership, and request payloads (via Zod) on the server.
- Enable Row Level Security (RLS) on all exposed tables with least-privilege grants and non-recursive policies.
- If `SECURITY DEFINER` functions are used, explicitly lock `search_path`, execution privileges, and caller authorization.
- Prevent privilege escalation, unauthorized data access, price/discount manipulation, fake table orders, double bookings, and invalid order status transitions.
- Never expose secret/service-role keys (`SUPABASE_SECRET_KEY`) to client components, and never commit `.env` files or credentials.
