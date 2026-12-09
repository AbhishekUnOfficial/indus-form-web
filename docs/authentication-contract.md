# Authentication contract

This document records the existing Flutter/Supabase behavior inspected before implementing the PWA login. It is a compatibility boundary, not a request to reproduce every old local-storage behavior.

## Employee ID login

The existing Flutter helper `emailForEmployeeId()`:
1. Trims the Employee ID.
2. Converts it to lowercase.
3. UTF-8 encodes the normalized value.
4. Hex-encodes every byte.
5. Prefixes the result with `e` and appends `@indusform.com`.

The PWA implements the same mapping in one pure helper. The synthetic email is an internal Supabase Auth identifier; the employee only enters their Employee ID and password.

Login uses Supabase Auth `signInWithPassword`. A successful Auth response is not enough by itself: the app then loads the `profiles` row whose `id` equals the authenticated Supabase user ID. If no row can be loaded, the client signs out and does not treat the user as authenticated in the app.

## Profile and authorization

- `profiles.role` is authoritative. User metadata or browser state must never grant Admin access.
- The existing `profiles_select` RLS policy allows a user to read their own row, or an Admin to read profiles.
- The PWA login reads only the current user's profile by Auth user ID.
- Profile fields currently loaded: employee ID, QE name, home location, role, security question and forced-password-change flag.
- The browser uses the Supabase publishable/anon key. RLS is mandatory. The service-role key is not needed for login and must never enter client code.

## Session behavior

The browser Supabase client restores the persisted Auth session and observes Auth state changes. Sign out calls Supabase Auth and clears the local session.

**One-device login is not currently enforced by the existing backend.** The existing Flutter beta review explicitly identifies why deleting old rows from `auth.sessions` alone is insufficient: an already-issued access JWT can remain valid until expiry.

A safe one-device policy requires a server-owned active-session record, validation of the JWT `session_id`, and coverage across every protected RLS policy and SECURITY DEFINER RPC. The existing review requires a full inventory of tables, policies and RPCs before that change. The PWA therefore does not claim to enforce one-device login and does not add a partial client-only workaround.

## Password flows already present in Supabase

The existing migrations define:
- `get_security_question(employee_id)` for the recovery question, returning a decoy question for unknown IDs.
- `reset_password_with_answer(employee_id, answer, new_password)` with server-side attempt limits and session revocation.
- `change_password(new_password)` for the signed-in employee.
- `admin_reset_password(target_employee_id, temp_password)`, which revokes the target's sessions and sets `must_change_password = true`.
- `set_security_question(question, answer, current_password)` for authenticated security-question setup/change.

The PWA login displays the forced-change flag but does not yet implement any of these password screens. Audit functionality must remain inaccessible until the forced password change is completed.

## Account creation boundary

The existing backend requires an Admin-created invite for new employee accounts. The Admin obtains a short-lived invite token through `admin_create_invite`; the signup trigger validates and consumes it. The first Admin is seeded through the Supabase dashboard; public first-signup Admin bootstrap was removed by a later security migration.

The PWA has no public self-signup screen. Admin account creation will be implemented only as part of the verified Admin workflow, preserving invite-token behavior.

## Environment configuration

Use the existing Supabase project URL and publishable/anon key as deployment environment variables:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Never place a service-role key in browser code. No Supabase secret is committed to this repository.
