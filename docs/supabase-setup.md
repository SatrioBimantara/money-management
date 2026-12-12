# Supabase setup

Fintrack uses Supabase Auth, PostgreSQL, Row Level Security, and optionally one Edge
Function for invitation email. This guide produces a working backend from an empty
project.

## 1. Create the project

1. Create a project at <https://supabase.com/dashboard>.
2. Choose a region close to Indonesia (for example Singapore).
3. Save the project URL and the **anon/publishable** key from **Project Settings → API**.
4. Never copy the `service_role` key into the mobile app.

## 2. Apply the migrations

### Option A — SQL editor

Open the SQL editor and run these files in order, pasting the full contents each time:

1. [`supabase/migrations/20261212000100_schema.sql`](../supabase/migrations/20261212000100_schema.sql)
2. [`supabase/migrations/20261212000200_functions.sql`](../supabase/migrations/20261212000200_functions.sql)
3. [`supabase/migrations/20261212000300_rls.sql`](../supabase/migrations/20261212000300_rls.sql)

The migrations are idempotent enough to re-run during development, but for an existing
database use `supabase db push` rather than hand-editing policies.

### Option B — Supabase CLI

```bash
supabase init      # creates supabase/config.toml beside the migrations
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

What the migrations create:

- `profiles`, `shared_spaces`, `shared_members`, `invitations`, `categories`,
  `transactions`
- Constraints, indexes, UUID defaults, and `numeric` money columns
- Ownership, membership-limit, category-consistency, and updated-at triggers
- `create_shared_space`, `create_invitation`, `accept_invitation`, `revoke_invitation`
- RLS policies, least-privilege grants, and realtime publication membership
- The invitation-only sign-up trigger on `auth.users`

## 3. Configure Auth URLs

In **Authentication → URL Configuration**:

- **Site URL**: your app's web URL for development, for example
  `http://localhost:8081`
- **Redirect URLs**: add every callback used by the project:

```text
fintrack://auth-callback
fintrack://auth-callback?flow=recovery
fintrack://auth-callback?flow=confirm
http://localhost:8081/auth-callback
http://localhost:8081/auth-callback?flow=recovery
```

The custom scheme is `fintrack` (configured in `app.json`). Supabase may strip query
parameters when matching redirect allow-list entries; adding the bare
`fintrack://auth-callback` entry is usually sufficient. Add the `?flow=` entries if your
project rejects the redirect.

In **Authentication → Providers → Email**:

- Email provider: enabled.
- **Confirm email**: optional. When enabled, new users must confirm before signing in.
  When disabled, sign-up returns a session immediately.
- Password minimum length: 8 or more (the app validates 8–72 characters).

Supabase's default email sender has strict rate limits and is intended for testing. For
production, configure custom SMTP or use the optional invitation email function.

## 4. Environment variables

Create `.env` in the project root:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
EXPO_PUBLIC_INVITE_EMAIL_ENABLED=false
EXPO_PUBLIC_SUPPORT_EMAIL=your-support@example.com
```

Restart Expo after changing any `EXPO_PUBLIC_*` value. These values are embedded in the
JavaScript bundle at build time, not read at runtime from the device.

## 5. First account and shared space

1. Start the app and register the owner account (for example Bim).
2. Create the shared space. The `create_shared_space` RPC creates the owner membership
   and seeds 14 default categories.
3. Open **Settings → Shared Space**, enter your partner's email, choose an expiry, and
   create the invitation.
4. Copy or share the one-time link.
5. Your partner opens the link, signs in or registers with that exact email, and accepts.

The first `auth.users` row bootstraps the project. Every later registration requires a
live pending invitation whose email matches. Register the owner immediately after setup
so nobody else can claim the bootstrap account.

## 6. Optional invitation email delivery

The app works without email: copy or share the invitation link manually.

To send email through Resend:

1. Create a Resend account and verify a sending domain.
2. Create an API key.
3. Set the function secrets:

```bash
supabase secrets set RESEND_API_KEY=re_your_key
supabase secrets set INVITE_FROM="Fintrack <invites@your-domain.com>"
```

4. Deploy the function:

```bash
supabase functions deploy send-invitation
```

5. Set `EXPO_PUBLIC_INVITE_EMAIL_ENABLED=true` in `.env` (and in the EAS environment for
   cloud builds), then restart or rebuild.

How the function protects itself:

- It requires the caller's Supabase access token.
- It queries `invitations` with that token, so only a space owner can read the row.
- It recomputes the SHA-256 hash of the token in the link and requires it to match
  `token_hash`.
- It rejects accepted, revoked, expired, or mismatched invitations.
- `RESEND_API_KEY` stays in Supabase secrets and is never sent to the app.

If the function is not deployed, leave `EXPO_PUBLIC_INVITE_EMAIL_ENABLED=false`. The app
will still create links and show the copy/share actions.

## 7. Verify the backend

Run these checks in the SQL editor after applying the migrations.

```sql
-- Six tables with RLS enabled.
select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- Policies should include owner-only transaction writes.
select tablename, policyname, cmd
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Required functions.
select proname
from pg_proc
join pg_namespace on pg_namespace.oid = pg_proc.pronamespace
where nspname = 'public'
order by proname;

-- Realtime publication.
select tablename
from pg_publication_tables
where pubname = 'supabase_realtime';
```

Expected realtime tables: `transactions`, `shared_members`, `categories`.

### Manual acceptance test

Use two accounts and two devices (or one device and one browser session):

1. Bim creates a transaction.
2. Via sees it after pull-to-refresh or realtime update.
3. Via cannot edit or delete it; no edit controls appear, and a direct API call affects
   zero rows.
4. Via creates her own transaction. Both members see it, but only Via can change it.
5. A third account cannot read the space, transactions, members, or categories.

The automated `npm run test:sql` suite covers the same rules locally against the shipped
migrations.

## 8. Common problems

**"Registration is invitation-only"**
The email has no live invitation, the invitation expired, or the space already has two
members. Ask the owner to create a fresh invitation.

**"This invitation belongs to a different email address"**
The signed-in account email does not match `invitations.invited_email`. Sign out and use
the invited address.

**"This invitation is invalid, expired, or already used"**
Create a new invitation. Tokens are single use and hashes cannot be recovered.

**Deep link does not open the app**
Verify `app.json` still has `"scheme": "fintrack"`, rebuild the development client or APK,
and add `fintrack://auth-callback` to Supabase redirect URLs. Custom schemes are not
available in Expo Go for every flow; use a development build for full deep-link testing.

**Realtime does not update**
Confirm the three tables are in the `supabase_realtime` publication and that the
migration that adds them ran successfully. Pull-to-refresh always queries the database
directly.

**"permission denied for table ..."**
The client is using a key or role without the grants in the RLS migration. Re-run
`20261212000300_rls.sql` and confirm you are using the anon key, not a restricted custom
role.

## 9. Reset a development project

Never reset a project that contains real data. For a disposable development project:

```sql
drop schema public cascade;
create schema public;
```

Then re-run the three migrations. This also drops the policies and functions, so all
three files are required again.
