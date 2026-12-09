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
