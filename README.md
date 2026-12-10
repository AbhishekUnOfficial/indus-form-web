# Indus Form PWA

A clean, separate PWA implementation for Indus Form. The existing Flutter repository is the read-only reference for verified business rules; this repository does not modify or replace it. The existing Supabase project remains the intended backend.

## Current status

Phase 0 — foundation and verified Employee ID login:
- Next.js App Router + TypeScript.
- Responsive Employee ID + password login.
- Employee ID to synthetic Supabase email mapping matches the Flutter implementation exactly.
- Loads the signed-in employee's own profile using the authenticated user ID; Admin/Engineer role comes from `profiles.role`.
- Restores and signs out the Supabase browser session.
- Installable PWA manifest and minimal service worker.
- Service worker caches only the offline fallback and static app assets; it does not cache API responses, authenticated pages, audit records or photos.

Phase 1 — the work app:
- Route guard and session refresh in `middleware.ts`; every screen except `/login` needs a profile.
- Saved entries read from `public.records` under RLS (owner or Admin), newest audit date first, with stage and Today / Yesterday / This month filters in the URL.
- Entry detail built from the stage form definitions ported from `app/lib/stages.dart`, so field labels match the Flutter forms.
- Profile screen and sign out.
- Forced password change calls `change_password`; the flag blocks the audit screens until it is done.
- New entry and edit entry for all 12 stages, saved through `push_records` with `base_rev` so a newer copy on another device is never overwritten. Drafts stay on the device, one per INDUS ID + REF NO + stage, and are dropped when the report is saved.
- Lookup fields (TSP, district, ZPM) suggest the shared `master_names` lists while still accepting a name typed for the first time.
- Forms are grouped into site and parties, checks, punch points and notes, and travel and times, instead of one 30-field scroll.
- Saved entries can be searched by INDUS ID or REF NO and paged; an entry can be edited, printed as a report, or deleted by its owner.
- Admin screens for the shared district / TSP / ZPM lists (add, rename, remove) and for another user's name, home location and login ID.
- Travel allowance for the signed-in employee: one row per site per day for the chosen month, 450 for the first site (plus 200 per further 100 km) and 200 for each further site, with extra charges saved through `ta_push_charges`. An Admin can open any employee's month (`ta_charges_for`) and print the statement.
- Password recovery: `get_security_question` on the public screen, `reset_password_with_answer` to set a new password, and the security question is set or changed from the profile with the current password.
- Admin user management: every account, role changes, temporary-password resets, account deletion, and new accounts through `admin_create_invite` plus a one-off signup client that never touches the Admin's session.

Not yet built, in order: an Admin editor for the shared name lists, editing another user's name, Employee ID and home location, reports and exports, travel allowance, lab checks. See `docs/product-spec.md` and `docs/pwa-plan.md`.

## Requirements

- Node.js 22.6 or newer (the test script uses `--experimental-strip-types`).
- npm 10 or newer.

## Local setup

```bash
cp .env.example .env.local
# Fill in the existing Supabase project URL and publishable/anon key.
npm ci            # use npm install when you change dependencies
npm run dev
```

Open http://localhost:3000.

## Environment and secrets

- `.env.local` is local-only and ignored by Git.
- `.env.example` contains variable names only.
- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are browser-visible project configuration; database RLS remains mandatory.
- `SUPABASE_SERVICE_ROLE_KEY` is server-only and must never be prefixed with `NEXT_PUBLIC_` or imported into client modules. The current login does not need it.
- Production and preview values belong in the hosting provider's environment settings.

## Development principles

1. One implementation per business rule; shared services are the only database boundary.
2. Existing Supabase schema is reused only after migration/RLS review. No schema migration is applied by this app.
3. No full-table downloads. Reads must be scoped, paginated and revision-aware.
4. No automatic audit-data pull on route navigation or idle timers.
5. A retry must be idempotent and must not create a second audit.
6. Local drafts and unconfirmed changes are separate from authoritative server records.
7. The service worker must never cache sensitive API or audit data.
8. Do not add admin features that the product owner has explicitly rejected (Submission Review or Dynamic Module Management).

## Authentication contract

See [docs/authentication-contract.md](docs/authentication-contract.md) for the source-verified sign-in, profile, role, password-reset and session boundaries.

## Verification status

- Pure logic tests: 9/9 passed.
- `npm run typecheck`, `npm run lint` and `npm run build`: passing.
- Dependencies are pinned by `package-lock.json`; CI installs with `npm ci`.
- No production Supabase migrations or data were changed.
