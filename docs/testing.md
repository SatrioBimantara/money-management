# Testing

Fintrack ships with three automated checks plus a production-bundle check. They run
without a Supabase project or an Android device.

## Commands

```bash
npm run typecheck     # strict TypeScript, no emit
npm test              # 50 unit tests
npm run test:sql      # 21 PostgreSQL / RLS checks
npx expo export --platform web   # production bundle compiles
```

All four pass in this repository. They are also run automatically before an APK is
built, per [apk-build.md](apk-build.md).

## What the unit tests cover

`npm test` runs Vitest against the pure logic layer, with no React Native runtime.

| File | Tests | Coverage |
| --- | --- | --- |
| `lib/finance.test.ts` | 9 | Summary totals, transaction de-duplication, per-person and per-category breakdowns, daily and monthly series, average spend and tie-breaking |
| `lib/date.test.ts` | 11 | ISO date parsing, invalid dates, month clamping, week starts, period and previous-period ranges, recent months, inclusive ranges |
| `lib/format.test.ts` | 12 | Rupiah grouping, compact chart amounts, signed amounts, amount-input round-trips, percentages, initials, avatar colours |
| `lib/validation.test.ts` | 9 | Login, registration, password change, reset, invite emails, transaction and category rules, first-error collection |
| `lib/invite.test.ts` | 9 | 64-character token validation, normalisation, deep and web link parsing, malformed escapes, link builders |

The suite deliberately targets arithmetic and parsing, where silent mistakes are most
expensive. Screens are verified by the type checker, the bundle export, and manual
walkthroughs.

## What the SQL tests cover

`npm run test:sql` boots an in-process PostgreSQL (PGlite) instance, loads the three
migrations exactly as shipped, and exercises them as real roles. It breaks down into:

| Area | Checks |
| --- | --- |
| Bootstrap | Profile created from auth metadata |
| Relationships | Owner/member foreign keys resolve to `public.profiles` for PostgREST embeds |
| Space | RPC creates space and seeds default categories |
| Invitations | Tokens are 64 hex characters; matching email accepts; tokens are single-use |
| Membership | Exactly two members; direct inserts rejected |
| Transactions | `user_id` defaults to the caller; partner reads but cannot update or delete; ownership spoofing rejected; category type must match |
| Privacy | Partner cannot read invitations; non-member sees no space rows |
| Space admin | Partner cannot rename; owner can; owner can remove the partner |
| Removal | Removed member immediately loses read access |

This is a strong guard against policy regressions, but it is not a substitute for a live
Supabase project: it does not test GoTrue, JWT issuance, email delivery, storage, or
realtime sockets.

## Manual acceptance checklist

Run this against a real Supabase project with two accounts.

### Accounts

- [ ] Register the first account; it becomes the owner without an invitation.
- [ ] Register a second account without an invitation; the database rejects it.
- [ ] Create an invitation, then register the partner with the invited email; it works.
- [ ] Try the same invitation again; it is rejected as used or expired.
- [ ] Try accepting with a different signed-in email; it is rejected.

### Ledger

- [ ] Owner adds a transaction with each type and category.
- [ ] Partner sees it on the overview and in the transaction list.
- [ ] Partner sees no edit or delete action on the owner's row.
- [ ] Partner edits their own row; the owner sees the update after refresh.
- [ ] Delete asks for confirmation and then removes the row for both members.
- [ ] Search matches description, notes, category, and owner name.
- [ ] Owner, type, category, and date filters narrow the list correctly.

### Reports

- [ ] Week, month, and year switches change totals and labels.
- [ ] Previous and next period arrows move by one unit of the active period.
- [ ] Combined, Bim, and Via views show consistent totals.
- [ ] Category breakdown only counts expense categories for expenses.
- [ ] An empty period shows an empty state, not a blank screen.

### Settings and shell

- [ ] Rename the profile and confirm it appears in the ledger and member cards.
- [ ] Switch theme to light, dark, then system; restart the app and confirm persistence.
- [ ] Rename the shared space as owner; the partner sees the new name.
- [ ] Attempt renaming as the partner; the control is hidden and the RPC is not offered.
- [ ] Invite with expiry, copy the link, and confirm it opens the invitation screen.
- [ ] Revoke a pending invitation and confirm the link no longer works.
- [ ] Remove the partner; their transactions remain and are read-only.
- [ ] Sign out, sign back in, and confirm the session persists.

### Deep links

- [ ] `fintrack://invite/<token>` opens the invitation screen.
- [ ] `fintrack://auth-callback?flow=recovery&code=<code>` opens the password reset form.
- [ ] An expired or malformed link shows a recoverable error with a way forward.

Custom-scheme links require a development build or an installed APK; Expo Go does not
handle every scheme in every flow.

## Regenerating assets

`npm run assets` redraws the app icon, adaptive icon, splash art, and favicon from the
brand palette with Sharp. Inspect the PNGs in `assets/` after running it.
