# Roles & Permission Matrix (RBAC)

> **Status:** Finalized role list; detailed permission keys & RLS matrix will be proposed for approval in Phase 2 (`feat/auth-rbac`).

## Supported Roles
1. `SUPER_ADMIN`
2. `ADMIN`
3. `MANAGER`
4. `CHEF`
5. `WAITER`
6. `CASHIER`
7. `DELIVERY_PARTNER`
8. `CUSTOMER` (default on registration)

## Rules
- Users may hold multiple roles where appropriate.
- **House identity** (e.g., Gryffindor, Slytherin, Ravenclaw, Hufflepuff) is a separate customer gamification attribute and must **never** be treated as a security role.
