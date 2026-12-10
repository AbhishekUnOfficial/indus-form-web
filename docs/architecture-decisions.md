# Architecture decisions

## 1. Separate implementation

This project is a new Next.js PWA. It does not share runtime code with the Flutter app. The Flutter repository is read-only reference material until the PWA is independently accepted.

## 2. Existing backend remains authoritative

The inspected Flutter README and migrations establish Supabase as the authority for profiles, audit records and shared data. The PWA will not create parallel tables or migrate production data without a separately reviewed schema requirement.

## 3. Audit identity

The existing database enforces the live audit identity as normalized INDUS ID + REF NO + STAGE + audit date. The date is read from doc.stage_details.audit_date. The PWA must preserve this exact identity and rely on the database unique index as the final concurrency guard.

## 4. Change-driven synchronization

The existing sync contract is more precise than a conventional offline-first cache: drafts are device-only; a local mutation requests push-only work; Realtime notifications request pull-only work; reconnect first checks revision markers and pending work. The PWA must preserve these rules rather than add page-open or periodic full sync.

## 5. Cache policy

The service worker may cache static app resources and an offline fallback only. It must not cache Supabase responses, authenticated routes, audit data, or photos. Future local draft persistence must be explicit application storage with account scoping and lifecycle rules, not generic HTTP caching.

## 6. Secrets

Only the Supabase URL and publishable/anon key may be browser-visible. Any service-role key is server-only and must never enter client code, logs, static output or source control.

## 7. Duplication control

Business validation, audit-key normalization, data access, form rendering and sync orchestration each get one owner module. UI components call those modules; screens must not reimplement them.

## 8. Typed database schema

P1 asks for generated Supabase types. There are none in this repository: no `Database` type is passed to `createServerClient` or `createBrowserClient`, so row shapes come from local `RecordRow` / `ProfileRow` types plus runtime parsing.

Generating them requires the deployed schema, and this branch has no credentials or linked CLI session for the production project. The migrations in the Flutter repository describe the shape, but they are not proof of the deployed state; later dashboard changes do not appear in them. Until the schema can be read in read-only mode (`supabase gen types typescript --linked` from an authorised machine, or an exported schema dump), the client stays untyped on purpose. Guessed types would claim a safety the code does not have.

When it is available: generate `src/data/database.types.ts`, pass `Database` to both clients, and remove the local row types that duplicate it.
