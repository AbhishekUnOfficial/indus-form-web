# Product spec

Indus Form records telecom site audits. Field engineers audit a site at a stage, an Admin keeps the accounts and the shared name lists, and the office reads the records. This app is a fresh implementation of that job; the Flutter app is a reference for business rules, not a template to copy.

## Who uses it

- **Engineer.** On a phone, at a site, often outdoors. Creates an entry, fills the stage checks, saves, and later fixes a mistake.
- **Admin.** At a desk. Creates accounts, resets passwords, keeps district / TSP / ZPM names clean, and can see and correct any entry.

## The one object

An audit entry is identified by **INDUS ID + REF NO (LOT NO for TM) + STAGE + audit date**. Two live entries may not share those four. The database enforces it; the app must never work around it.

Everything else — the checks, punch points, observations, travel — belongs to that entry and is stored as one document so a record stays readable years later, even if the form definition changes.

## What business grade means here

1. **Controlled vocabulary.** District, TSP and ZPM come from shared lists, not free typing. The form suggests them; the lists stay Admin-owned.
2. **No silent data loss.** Drafts are kept on the device; every save carries the revision it started from, so a second device cannot overwrite a report that changed. A conflict is shown, never resolved by guessing.
3. **Readable records.** A saved entry shows every field with its label, in a fixed order, and marks fields the current form no longer defines instead of hiding them.
4. **Findable.** Any entry can be found by INDUS ID or REF NO, filtered by stage and date, with paging. No screen downloads the whole table.
5. **Fixes are possible.** An entry can be edited and deleted by its owner; an Admin can do both for anyone.
6. **Accounts stay closed.** No public sign-up. An Admin invites an Employee ID; the invite is single-use and short-lived.
7. **Plain, dense screens.** The record is the content: white surface, one navy action, 13–15px type, no marketing chrome, no decoration that carries no meaning.

## Workflow

1. Sign in with Employee ID and password. A forced password change blocks the audit screens.
2. **Saved entries** lists what you can see, newest audit date first.
3. **New entry**: pick the stage, enter INDUS ID, REF NO and date, then fill the form in four groups — site and parties, checks, punch points and notes, travel and times.
4. **Save report**. The app writes through `push_records`; a duplicate identity or a newer revision comes back as a message the engineer can act on.
5. Reopen from the list to read, edit or delete.

## Deliberately not built yet

Reports and export, photos, travel allowance, lab checks, chat, the remote form designer. Each is judged on whether the field team needs it in this app; none is copied in because the Flutter app has it.
