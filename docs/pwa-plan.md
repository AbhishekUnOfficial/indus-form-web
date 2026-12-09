# PWA port plan

Source of truth: `AbhishekUnOfficial/indus-form` (Flutter). This app is a separate implementation; the Flutter repo stays read-only. Supabase and its RLS remain the authority for accounts, records and shared lists.

Design: keep what is built — 400–720px column, white surface, navy primary action, 13–15px type, sentence-case labels, no decorative chrome. New screens reuse `app/globals.css` tokens; no new CSS framework, no component library.

## Phase 0 — done

Employee ID login (synthetic email), profile gate, session restore, sign out, installable shell, offline fallback.

## Phase 1 — the work app (this phase)

- Route guard: every screen except `/login` requires a session; `must_change_password` blocks everything except `/change-password`.
- App shell: top bar with the mark, section links, and the profile link. Content column 720px.
- Saved entries: server-rendered list from `public.records` (RLS: owner or admin), newest audit date first, stage chips and Today / Yesterday / This month filters in the URL, 100-row page.
- Entry detail: field labels and values from the ported stage definitions, plus core identity and travel fields.
- Profile: name, employee ID, role, home location, sign out.
- Forced password change: calls `change_password(new_password)`, then clears the flag locally.

Not in this phase: creating or editing entries, drafts, sync.

## Phase 2 — recording an audit

- Port `stages.dart` save rules and `readingWarning` into the field definitions (started in Phase 1: field data only).
- New entry: stage → INDUS ID + REF NO + audit date → stage form.
- Draft per INDUS ID + REF NO + stage in IndexedDB/localStorage, restored on reopen, never synced as an audit record.
- Save report: validate, then `push_records` RPC. The database unique key is the final duplicate guard; show its conflict message verbatim.
- Edit and delete follow the same RPC contract.

## Phase 3 — accounts

Done:
- Forgot password: `get_security_question` → `reset_password_with_answer`, with the server's lockout and its own messages.
- Security question setup and change from the profile, using `set_security_question`.
- Admin user management at `/users`: role changes, temporary-password resets, deletion, and new accounts (`admin_create_invite` + a one-off signup client).

Left:
- Admin edit of another user's QE name, home location and Employee ID (`admin_update_user`).
- `/signup` for the first Admin on an empty project (`workspace_has_admin`).

## Phase 4 — output

- Current status and full report layouts per stage (already in the stage definitions).
- PDF and Excel export, photos (compressed client-side), travel allowance and lab checks.

## Phase 5 — evaluate, do not assume

Chat, remote config, dynamic modules, master-name editors. Each is a large surface with no confirmed PWA need; port only when a user asks.

## Rules

- Browser code uses only the publishable key. No service role, ever.
- No full-table reads: scoped, paginated, revision-aware.
- The service worker caches static assets and the offline page only.
- One owner module per rule: field definitions, validation, data access, sync.
- Keep the visual language; extend it, do not restyle per screen.
